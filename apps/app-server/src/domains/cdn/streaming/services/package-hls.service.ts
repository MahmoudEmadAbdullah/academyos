import { Injectable, Logger } from '@nestjs/common';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { setPriority, tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { HLS_RENDITIONS, HLS_SEGMENT_SEC } from 'src/shared/constants';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';

export interface HlsRendition {
  width: number;
  height: number;
  playlist: string;
}

export interface PackagedStream {
  folder: string;
  key: Buffer;
  durationSec: number;
  renditions: HlsRendition[];
}

@Injectable()
export class PackageHlsService {
  private readonly logger = new Logger(PackageHlsService.name);

  constructor(private readonly awsS3Service: AwsS3Service) {}

  async execute(input: { key: string; folder: string }): Promise<PackagedStream> {
    const ffmpeg = await this.ffmpegPath();
    const work = await mkdtemp(join(tmpdir(), 'academyos-hls-'));

    try {
      const source = join(work, `source${extname(input.key) || '.mp4'}`);
      await this.awsS3Service.downloadToFile({ key: input.key, path: source });

      const probe = await this.probe(ffmpeg, source);
      const out = join(work, 'hls');
      await mkdir(out);

      const key = randomBytes(16);
      await writeFile(join(work, 'enc.key'), key);
      await writeFile(join(work, 'enc.keyinfo'), `key\n${join(work, 'enc.key')}\n${randomBytes(16).toString('hex')}\n`);

      const renditions: HlsRendition[] = [];
      for (const target of this.targets(probe.height)) {
        const height = target.height;
        const width = Math.round((probe.width * height) / probe.height / 2) * 2;
        const dir = join(out, `${height}p`);
        await mkdir(dir);

        await this.run(ffmpeg, [
          '-hide_banner', '-loglevel', 'error', '-y',
          '-i', source,
          '-map', '0:v:0', '-map', '0:a:0?',
          '-vf', `scale=${width}:${height}`,
          '-c:v', 'libx264', '-preset', 'veryfast', '-profile:v', 'main', '-pix_fmt', 'yuv420p',
          ...this.threadArgs(),
          '-b:v', `${target.videoKbps}k`, '-maxrate', `${Math.round(target.videoKbps * 1.2)}k`,
          '-bufsize', `${target.videoKbps * 2}k`,
          '-force_key_frames', `expr:gte(t,n_forced*${HLS_SEGMENT_SEC})`, '-sc_threshold', '0',
          '-c:a', 'aac', '-b:a', `${target.audioKbps}k`, '-ac', '2',
          '-f', 'hls', '-hls_time', String(HLS_SEGMENT_SEC), '-hls_playlist_type', 'vod',
          '-hls_key_info_file', join(work, 'enc.keyinfo'),
          '-hls_segment_filename', join(dir, 'seg_%04d.ts'),
          join(dir, 'index.m3u8'),
        ]);

        renditions.push({ width, height, playlist: `${height}p/index.m3u8` });
      }

      await writeFile(join(out, 'master.m3u8'), this.master(renditions));
      await this.uploadFolder(out, input.folder);

      return { folder: input.folder, key, durationSec: probe.durationSec, renditions };
    } finally {
      await rm(work, { recursive: true, force: true }).catch(() => undefined);
    }
  }

  private targets(sourceHeight: number) {
    const fitting = HLS_RENDITIONS.filter((rendition) => rendition.height <= sourceHeight);
    if (fitting.length) return fitting;
    const lowest = HLS_RENDITIONS[HLS_RENDITIONS.length - 1];
    return [{ ...lowest, height: Math.max(2, sourceHeight - (sourceHeight % 2)) }];
  }

  private master(renditions: HlsRendition[]): string {
    const lines = ['#EXTM3U', '#EXT-X-VERSION:3'];
    for (const rendition of renditions) {
      const spec = HLS_RENDITIONS.find((item) => item.height === rendition.height) ?? HLS_RENDITIONS[HLS_RENDITIONS.length - 1];
      const bandwidth = (spec.videoKbps + spec.audioKbps) * 1000;
      lines.push(`#EXT-X-STREAM-INF:BANDWIDTH=${bandwidth},RESOLUTION=${rendition.width}x${rendition.height}`, rendition.playlist);
    }
    return `${lines.join('\n')}\n`;
  }

  private async uploadFolder(local: string, remote: string, relative = ''): Promise<void> {
    for (const entry of await readdir(join(local, relative), { withFileTypes: true })) {
      const path = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        await this.uploadFolder(local, remote, path);
        continue;
      }
      await this.awsS3Service.uploadFile({
        key: `${remote}/${path}`,
        file: await readFile(join(local, path)),
        contentType: entry.name.endsWith('.m3u8') ? 'application/vnd.apple.mpegurl' : 'video/mp2t',
      });
    }
  }

  private async probe(ffmpeg: string, source: string) {
    const output = await this.run(ffmpeg, ['-hide_banner', '-i', source], { allowFailure: true });

    const duration = /Duration: (\d+):(\d+):(\d+(?:\.\d+)?)/.exec(output);
    const size = /Stream #[^\n]*Video:[^\n]*?(\d{2,5})x(\d{2,5})/.exec(output);
    const rotated = /rotate\s*:\s*-?(90|270)|displaymatrix: rotation of -?(90|270)/.test(output);
    if (!size) throw new Error('الملف مافيهوش فيديو يتقري');

    const [w, h] = [Number(size[1]), Number(size[2])];
    return {
      width: rotated ? h : w,
      height: rotated ? w : h,
      durationSec: duration ? Math.round(Number(duration[1]) * 3600 + Number(duration[2]) * 60 + Number(duration[3])) : 0,
    };
  }

  private threadArgs(): string[] {
    const threads = Number(process.env.FFMPEG_THREADS);
    return Number.isInteger(threads) && threads > 0 ? ['-threads', String(threads)] : [];
  }

  private run(binary: string, args: string[], options: { allowFailure?: boolean } = {}): Promise<string> {
    return new Promise((resolve, reject) => {
      const child = spawn(binary, args, { windowsHide: true });
      if (child.pid) {
        try {
          setPriority(child.pid, 19);
        } catch {
        }
      }
      let output = '';
      child.stderr.on('data', (chunk: Buffer) => {
        output = (output + chunk.toString()).slice(-20_000);
      });
      child.on('error', reject);
      child.on('close', (code) => {
        if (code === 0 || options.allowFailure) resolve(output);
        else reject(new Error(`ffmpeg خرج بـ${code}: ${output.trim().split('\n').slice(-3).join(' · ')}`));
      });
    });
  }

  private async ffmpegPath(): Promise<string> {
    const configured = process.env.FFMPEG_PATH?.trim();
    if (configured) return configured;

    try {
      const module = (await import('ffmpeg-static')) as unknown as { default?: string } | string;
      const path = typeof module === 'string' ? module : module.default;
      if (path) return path;
    } catch (error) {
      this.logger.warn(`ffmpeg-static مش متاح: ${(error as Error).message}`);
    }
    throw new Error('ffmpeg مش متاح على النظام ده — حط FFMPEG_PATH أو نزّل ffmpeg-static');
  }
}
