import { Injectable } from '@nestjs/common';
import { readPath, writePath } from '../translation.util';
import { FindTranslationsService } from './find-translations.service';

export interface TranslationTarget {
  key: string;
  target: object;
  paths: readonly string[];
}

@Injectable()
export class ApplyTranslationsService {
  constructor(private readonly findTranslationsService: FindTranslationsService) {}

  async execute(platformId: string, locale: string | null | undefined, targets: TranslationTarget[]): Promise<void> {
    if (!locale || !targets.length) return;
    const index = await this.findTranslationsService.execute(platformId, locale, targets.map((item) => item.key));
    if (!index.size) return;

    for (const { key, target, paths } of targets) {
      const fields = index.get(key);
      if (!fields) continue;
      for (const path of paths) {
        const field = fields.get(path);
        if (field?.value && typeof readPath(target, path) === 'string') writePath(target, path, field.value);
      }
    }
  }
}
