import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Instructor, InstructorDocument } from '../schemas/instructor.schema';
import {
  cleanLine,
  cleanText,
  instructorSlugCandidate,
  normalizeInstructorPhoto,
  normalizeInstructorSlug,
  normalizeSubjects,
} from '../utils/instructor.util';
import { INSTRUCTOR_LIMITS } from '@academyos/constants';

export interface SaveInstructorInput {
  id?: string | null;
  name: string;
  slug?: string | null;
  title?: string | null;
  bio?: string | null;
  photo?: string | null;
  subjects?: string[] | null;
  visible?: boolean | null;
}

const SLUG_ATTEMPTS = 20;

@Injectable()
export class SaveInstructorService {
  constructor(@InjectModel(Instructor.name) private readonly model: Model<InstructorDocument>) {}

  async execute(platformId: string, input: SaveInstructorInput): Promise<InstructorDocument> {
    const platform = new Types.ObjectId(platformId);
    const name = cleanLine(input.name, INSTRUCTOR_LIMITS.name);
    if (!name) throw new BadRequestException('يُرجى كتابة اسم المدرّس');

    const existing = input.id ? await this.findOwned(platform, input.id) : null;
    if (!existing && (await this.model.countDocuments({ platform, deleted: false })) >= INSTRUCTOR_LIMITS.perPlatform) {
      throw new BadRequestException(`الحدّ الأقصى ${INSTRUCTOR_LIMITS.perPlatform} مدرّسًا في المنصّة`);
    }

    const manualSlug = input.slug?.trim() ? normalizeInstructorSlug(input.slug) : null;
    if (input.slug?.trim() && !manualSlug) {
      throw new BadRequestException('الرابط غير صالح. يُرجى استخدام حروف إنجليزية وأرقام وشُرَط فقط.');
    }

    const values = {
      name,
      title: cleanLine(input.title, INSTRUCTOR_LIMITS.title) || null,
      bio: cleanText(input.bio, INSTRUCTOR_LIMITS.bio) || null,
      photo: normalizeInstructorPhoto(input.photo),
      subjects: normalizeSubjects(input.subjects),
      ...(typeof input.visible === 'boolean' ? { visible: input.visible } : {}),
    };

    if (existing) {
      if (manualSlug && manualSlug !== existing.slug) {
        if (await this.slugTaken(platform, manualSlug, existing._id as Types.ObjectId)) {
          throw new ConflictException({ code: 'INSTRUCTOR_SLUG_TAKEN', message: 'يوجد مدرّس آخر بالرابط نفسه' });
        }
        existing.set({ slug: manualSlug });
      }
      existing.set(values);
      return this.save(() => existing.save());
    }

    const slug = manualSlug ?? (await this.freeSlug(platform, normalizeInstructorSlug(name)));
    if (manualSlug && (await this.slugTaken(platform, manualSlug))) {
      throw new ConflictException({ code: 'INSTRUCTOR_SLUG_TAKEN', message: 'يوجد مدرّس آخر بالرابط نفسه' });
    }
    const last = await this.model.findOne({ platform, deleted: false }).sort({ position: -1 }).select('position').lean();

    return this.save(() =>
      this.model.create({ platform, slug, position: (last?.position ?? -1) + 1, visible: true, ...values }),
    );
  }

  private async findOwned(platform: Types.ObjectId, id: string): Promise<InstructorDocument> {
    const found = Types.ObjectId.isValid(id) ? await this.model.findOne({ _id: id, platform, deleted: false }) : null;
    if (!found) throw new NotFoundException('المدرّس غير موجود');
    return found;
  }

  private async slugTaken(platform: Types.ObjectId, slug: string, except?: Types.ObjectId): Promise<boolean> {
    return Boolean(await this.model.exists({ platform, slug, deleted: false, ...(except ? { _id: { $ne: except } } : {}) }));
  }

  private async freeSlug(platform: Types.ObjectId, base: string | null): Promise<string> {
    if (base) {
      for (let attempt = 1; attempt <= SLUG_ATTEMPTS; attempt++) {
        const candidate = instructorSlugCandidate(base, attempt);
        if (!(await this.slugTaken(platform, candidate))) return candidate;
      }
    }
    return `teacher-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
  }

  private async save(run: () => Promise<InstructorDocument>): Promise<InstructorDocument> {
    try {
      return await run();
    } catch (error) {
      if ((error as { code?: number }).code === 11000) {
        throw new ConflictException({ code: 'INSTRUCTOR_SLUG_TAKEN', message: 'يوجد مدرّس آخر بالرابط نفسه' });
      }
      throw error;
    }
  }
}
