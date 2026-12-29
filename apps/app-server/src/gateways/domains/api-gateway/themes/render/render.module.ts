import { Module } from '@nestjs/common';
import { RenderModule } from 'src/domains/themes/render/render.module';
import { RenderPageQuery } from './queries/render-page.query';

@Module({
  imports: [RenderModule],
  providers: [RenderPageQuery],
})
export class ApiRenderModule {}
