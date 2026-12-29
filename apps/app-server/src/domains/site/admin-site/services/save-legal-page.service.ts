import { BadRequestException, Injectable } from '@nestjs/common';
import { Types } from 'mongoose';
import { LEGAL_BODY_MAX, LEGAL_LEAD_MAX, LEGAL_SECTIONS_MAX, LEGAL_TITLE_MAX, LEGAL_TOTAL_MAX } from 'src/shared/constants';
import { LegalPageDocument } from '../../legal-pages/schemas/legal-page.schema';
import { FindLegalPageService } from '../../legal-pages/services/find-legal-page.service';
import { LegalPageKey } from '@academyos/constants';

type Text = { ar: string; en: string };

export interface SaveLegalPageInput {
  key: LegalPageKey;
  title: Text;
  headline: Text;
  lead: Text;
  sections: { title: Text; body: Text }[];
}

const clean = (value: string) => value.replace(/\r\n/g, '\n').trim().replace(/\n{3,}/g, '\n\n');
const cleanText = (text: Text): Text => ({ ar: clean(text.ar), en: clean(text.en) });
const textOf = (text: Partial<Text> | null | undefined): Text => ({ ar: text?.ar ?? '', en: text?.en ?? '' });
const snapshot = (page: Pick<SaveLegalPageInput, 'title' | 'headline' | 'lead' | 'sections'>) =>
  JSON.stringify([textOf(page.title), textOf(page.headline), textOf(page.lead), page.sections.map((section) => [textOf(section.title), textOf(section.body)])]);

@Injectable()
export class SaveLegalPageService {
  constructor(private readonly findLegalPageService: FindLegalPageService) {}

  async execute(input: SaveLegalPageInput, adminId: string): Promise<LegalPageDocument> {
    const page = await this.findLegalPageService.execute(input.key);

    const title = cleanText(input.title);
    const headline = cleanText(input.headline);
    const lead = cleanText(input.lead);
    const sections = input.sections.map((section) => ({ title: cleanText(section.title), body: cleanText(section.body) }));

    const filled = (text: Text) => Boolean(text.ar && text.en);
    if (!filled(title) || !filled(headline)) throw new BadRequestException('يُرجى كتابة اسم الصفحة وعنوانها بالعربية والإنجليزية');
    if (!sections.length) throw new BadRequestException('يجب أن تحتوي الصفحة على قسم واحد على الأقل');
    if (sections.length > LEGAL_SECTIONS_MAX) throw new BadRequestException(`الحدّ الأقصى ${LEGAL_SECTIONS_MAX} قسمًا`);
    if (sections.some((section) => !filled(section.title) || !filled(section.body))) {
      throw new BadRequestException('يُرجى كتابة عنوان كل قسم ونصّه بالعربية والإنجليزية');
    }

    const tooLong = (text: Text, max: number) => text.ar.length > max || text.en.length > max;
    if (tooLong(title, LEGAL_TITLE_MAX) || tooLong(headline, LEGAL_TITLE_MAX) || tooLong(lead, LEGAL_LEAD_MAX) || sections.some((section) => tooLong(section.title, LEGAL_TITLE_MAX) || tooLong(section.body, LEGAL_BODY_MAX))) {
      throw new BadRequestException('بعض النصوص أطول من المسموح');
    }
    const total = JSON.stringify(sections).length;
    if (total > LEGAL_TOTAL_MAX) throw new BadRequestException('نص الصفحة أطول من المسموح. يُرجى اختصار بعض الأقسام.');

    const changed = snapshot(page) !== snapshot({ title, headline, lead, sections });

    page.set({ title, headline, lead, sections, updatedBy: new Types.ObjectId(adminId) });
    if (changed) page.contentUpdatedAt = new Date();
    return page.save();
  }
}
