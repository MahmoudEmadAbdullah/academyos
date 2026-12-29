import { Injectable, Logger } from '@nestjs/common';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';

@Injectable()
export class DeleteStoredFilesService {
  private readonly logger = new Logger(DeleteStoredFilesService.name);

  constructor(private readonly awsS3Service: AwsS3Service) {}

  async execute(keys: string[], folders: string[] = []): Promise<void> {
    const nested = await Promise.all(
      folders.map((folder) =>
        this.awsS3Service.listKeys(`${folder.replace(/\/+$/, '')}/`).catch((error: Error) => {
          this.logger.warn(`تعذّر سرد ${folder}: ${error.message}`);
          return [] as string[];
        }),
      ),
    );
    const all = [...keys, ...nested.flat()];

    const results = await Promise.allSettled(all.map((key) => this.awsS3Service.deleteFile({ key })));

    results.forEach((result, index) => {
      if (result.status === 'rejected') {
        this.logger.warn(`تعذّر حذف ${all[index]}: ${(result.reason as Error)?.message ?? result.reason}`);
      }
    });
  }
}
