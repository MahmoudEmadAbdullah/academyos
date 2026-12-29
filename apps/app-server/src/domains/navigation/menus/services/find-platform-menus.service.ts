import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Menu, MenuDocument } from '../schemas/menu.schema';

@Injectable()
export class FindPlatformMenusService {
  constructor(@InjectModel(Menu.name) private readonly model: Model<MenuDocument>) {}

  execute(platformId: string): Promise<MenuDocument[]> {
    return this.model
      .find({ platform: new Types.ObjectId(platformId), deleted: false })
      .sort({ createdAt: 1 })
      .exec();
  }
}
