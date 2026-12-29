import { Injectable, NotFoundException } from '@nestjs/common';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';

const PLAYLIST = /^(?:master|\d{2,4}p\/index)\.m3u8$/;

@Injectable()
export class BuildStreamPlaylistService {
  constructor(private readonly awsS3Service: AwsS3Service) {}

  async execute(input: { folder: string; file: string; keyUri: string; ttlSec: number }): Promise<string> {
    if (!PLAYLIST.test(input.file)) throw new NotFoundException();

    const raw = (await this.awsS3Service.getFile({ key: `${input.folder}/${input.file}` }).catch(() => null))?.toString('utf8');
    if (!raw) throw new NotFoundException();

    if (input.file === 'master.m3u8') return raw;

    const dir = input.file.slice(0, input.file.lastIndexOf('/'));
    const lines = await Promise.all(
      raw.split(/\r?\n/).map(async (line) => {
        if (line.startsWith('#EXT-X-KEY')) return line.replace(/URI="[^"]*"/, `URI="${input.keyUri}"`);
        if (!line || line.startsWith('#')) return line;
        return this.awsS3Service.getPresignedGetUrl({ key: `${input.folder}/${dir}/${line}`, expiresInSec: input.ttlSec });
      }),
    );
    return lines.join('\n');
  }
}
