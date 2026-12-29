import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { resolveIdQuery } from 'src/shared/utils/scid.util';
import { Menu, MenuDocument } from '../schemas/menu.schema';

@Injectable()
export class FindPlatformMenuService {
  constructor(@InjectModel(Menu.name) private readonly model: Model<MenuDocument>) {}

  async execute(platformId: string, id: string): Promise<MenuDocument> {
    const query = resolveIdQuery(id);
    const menu = query
      ? await this.model.findOne({ ...query, platform: new Types.ObjectId(platformId), deleted: false })
      : null;
    if (!menu) throw new NotFoundException('القائمة غير موجودة');
    return menu;
  }
}
