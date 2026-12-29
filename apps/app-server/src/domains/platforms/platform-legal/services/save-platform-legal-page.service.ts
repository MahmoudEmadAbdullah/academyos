import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ulid } from 'ulid';
import { PLATFORM_LEGAL_LIMITS } from 'src/shared/constants';
import { PlatformLegalPage, PlatformLegalPageDocument, PlatformLegalSection } from '../schemas/platform-legal-page.schema';
import { PlatformLegalKey } from '@academyos/constants';

export interface SavePlatformLegalPageInput {
  key: PlatformLegalKey;
  title: string;
  headline: string;
  lead: string;
  sections: { id?: string | null; title: string; body: string }[];
}

const SECTION_ID = /^sec_[0-9A-Z]{26}$/;

const clean = (value: string) => (value ?? '').replace(/\r\n/g, '\n').trim().replace(/\n{3,}/g, '\n\n');
const snapshot = (page: Pick<PlatformLegalPage, 'title' | 'headline' | 'lead' | 'sections'>) =>
  JSON.stringify([page.title, page.headline, page.lead ?? '', page.sections.map((section) => [section.id, section.title, section.body])]);

@Injectable()
export class SavePlatformLegalPageService {
  constructor(@InjectModel(PlatformLegalPage.name) private readonly model: Model<PlatformLegalPageDocument>) {}

  async execute(platformId: string, userId: string, input: SavePlatformLegalPageInput): Promise<PlatformLegalPageDocument> {
    const limits = PLATFORM_LEGAL_LIMITS;
    const title = clean(input.title);
    const headline = clean(input.headline);
    const lead = clean(input.lead);

    const seen = new Set<string>();
    const sections: PlatformLegalSection[] = input.sections.map((section) => {
      const keep = section.id && SECTION_ID.test(section.id) && !seen.has(section.id);
      const id = keep ? section.id! : `sec_${ulid()}`;
      seen.add(id);
      return { id, title: clean(section.title), body: clean(section.body) };
    });

    if (!title || !headline) throw new BadRequestException('يُرجى كتابة اسم الصفحة وعنوانها');
    if (!sections.length) throw new BadRequestException('يجب أن تحتوي الصفحة على قسم واحد على الأقل');
    if (sections.length > limits.sections) throw new BadRequestException(`الحدّ الأقصى ${limits.sections} قسمًا`);
    if (sections.some((section) => !section.title || !section.body)) throw new BadRequestException('يُرجى كتابة عنوان كل قسم ونصّه');
    if (
      title.length > limits.title ||
      headline.length > limits.title ||
      lead.length > limits.lead ||
      sections.some((section) => section.title.length > limits.title || section.body.length > limits.body)
    ) {
      throw new BadRequestException('بعض النصوص أطول من المسموح');
    }
    if (JSON.stringify(sections).length > limits.total) throw new BadRequestException('نص الصفحة أطول من المسموح. يُرجى اختصار بعض الأقسام.');

    const platform = new Types.ObjectId(platformId);
    const page = (await this.model.findOne({ platform, key: input.key })) ?? new this.model({ platform, key: input.key, published: false });
    const changed = page.isNew || snapshot(page) !== snapshot({ title, headline, lead, sections });

    page.set({ title, headline, lead, sections, updatedBy: new Types.ObjectId(userId) });
    if (changed) page.contentUpdatedAt = new Date();
    await page.save();
    return page.populate('updatedBy', 'name');
  }

  async setPublished(platformId: string, key: PlatformLegalKey, published: boolean): Promise<PlatformLegalPageDocument> {
    const page = await this.model
      .findOneAndUpdate({ platform: new Types.ObjectId(platformId), key }, { $set: { published } }, { new: true })
      .populate('updatedBy', 'name');
    if (!page) throw new NotFoundException('يُرجى حفظ نص الصفحة قبل نشرها');
    return page;
  }
}
