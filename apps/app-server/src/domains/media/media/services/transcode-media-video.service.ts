import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PackageHlsService } from 'src/domains/cdn/streaming/services';
import { Media, MediaDocument } from '../schemas/media.schema';
import { sealStreamKey } from '../utils/stream-key.util';
import { MediaKind, MediaStatus, StreamStatus } from '@academyos/enums';

export const streamFolderOf = (path: string): string => `${path.replace(/\.[^./]+$/, '')}/hls`;

@Injectable()
export class TranscodeMediaVideoService {
  private readonly logger = new Logger(TranscodeMediaVideoService.name);

  constructor(
    @InjectModel(Media.name) private readonly mediaModel: Model<MediaDocument>,
    private readonly packageHlsService: PackageHlsService,
  ) {}

  async execute(mediaId: string): Promise<void> {
    const media = await this.mediaModel.findOne({
      _id: new Types.ObjectId(mediaId),
      kind: MediaKind.VIDEO,
      status: MediaStatus.READY,
      deleted: false,
    });
    if (!media || media.stream?.status === StreamStatus.READY) return;

    const started = Date.now();
    try {
      const packaged = await this.packageHlsService.execute({ key: media.path, folder: streamFolderOf(media.path) });

      media.stream = {
        status: StreamStatus.READY,
        path: packaged.folder,
        key: sealStreamKey(packaged.key),
        durationSec: packaged.durationSec,
        heights: packaged.renditions.map((rendition) => rendition.height),
        error: null,
        readyAt: new Date(),
      };
      media.durationSec = packaged.durationSec;
      const top = packaged.renditions[0];
      media.width = top?.width ?? media.width;
      media.height = top?.height ?? media.height;
      this.logger.log(`🎬 ${media.path} جاهز في ${Math.round((Date.now() - started) / 1000)}s`);
    } catch (error) {
      const message = (error as Error).message ?? String(error);
      this.logger.error(`❌ تغليف ${media.path} فشل: ${message}`);
      media.stream = {
        status: StreamStatus.FAILED,
        path: null,
        key: null,
        durationSec: null,
        heights: [],
        error: message.slice(0, 300),
        readyAt: null,
      };
    }

    await this.mediaModel.updateOne(
      { _id: media._id, deleted: false },
      { $set: { stream: media.stream, durationSec: media.durationSec, width: media.width, height: media.height } },
    );
  }
}
