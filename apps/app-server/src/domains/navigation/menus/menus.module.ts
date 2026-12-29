import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { BlogModule } from 'src/domains/blog/blog/blog.module';
import { PlatformLanguagesModule } from 'src/domains/platforms/platform-languages/platform-languages.module';
import { Menu, MenuSchema } from './schemas/menu.schema';
import {
  AddMenuLinkService,
  DeleteMenuService,
  EnsureBlogMenuLinkService,
  EnsureDefaultMenusService,
  FindPlatformMenuService,
  FindPlatformMenusService,
  ResolveMenusService,
  SaveMenuService,
} from './services';

const services = [
  AddMenuLinkService,
  DeleteMenuService,
  EnsureBlogMenuLinkService,
  EnsureDefaultMenusService,
  FindPlatformMenuService,
  FindPlatformMenusService,
  ResolveMenusService,
  SaveMenuService,
];

@Module({
  imports: [MongooseModule.forFeature([{ name: Menu.name, schema: MenuSchema }]), CoursesModule, BlogModule, PlatformLanguagesModule],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class MenusModule {}
