import { Injectable } from '@nestjs/common';
import { MenuDocument } from '../schemas/menu.schema';
import { FindPlatformMenuService } from './find-platform-menu.service';

@Injectable()
export class DeleteMenuService {
  constructor(private readonly findPlatformMenuService: FindPlatformMenuService) {}

  async execute(platformId: string, id: string): Promise<MenuDocument> {
    const menu = await this.findPlatformMenuService.execute(platformId, id);
    menu.deleted = true;
    return menu.save();
  }
}
