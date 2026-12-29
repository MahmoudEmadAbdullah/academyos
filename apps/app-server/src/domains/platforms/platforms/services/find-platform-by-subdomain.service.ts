import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Platform, PlatformDocument } from '../schemas/platform.schema';

@Injectable()
export class FindPlatformBySubdomainService {
  constructor(
    @InjectModel(Platform.name) private readonly platformModel: Model<PlatformDocument>,
  ) {}

  execute(subdomain: string): Promise<PlatformDocument | null> {
    return this.platformModel.findOne({ subdomain: subdomain.toLowerCase(), deleted: false }).exec();
  }
}
