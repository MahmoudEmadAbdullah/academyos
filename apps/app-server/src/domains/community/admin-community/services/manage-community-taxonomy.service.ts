import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import {
  CommunityCategory,
  CommunityCategoryDocument,
  CommunityPost,
  CommunityPostDocument,
  CommunityTag,
  CommunityTagDocument,
} from 'src/domains/community/community/schemas';
import { normalizeCommunityLine } from 'src/domains/community/community/utils/community.util';
import { COMMUNITY_LIMITS, COMMUNITY_POST_KINDS, CommunityPostKind } from '@academyos/constants';

const KEY = /^[a-z0-9][a-z0-9-]{1,39}$/;

interface Text {
  ar: string;
  en: string;
}

export interface CommunityCategoryRow {
  _id: string;
  key: string;
  name: Text;
  description: Text;
  kind: CommunityPostKind;
  staffOnly: boolean;
  openToInactive: boolean;
  order: number;
  hidden: boolean;
  posts: number;
}

export interface CommunityTagRow {
  _id: string;
  key: string;
  name: Text;
  order: number;
  hidden: boolean;
  posts: number;
}

const text = (value: Text | null | undefined, max: number, label: string): Text => {
  const ar = normalizeCommunityLine(value?.ar ?? '').slice(0, max);
  const en = normalizeCommunityLine(value?.en ?? '').slice(0, max);
  if (!ar || !en) throw new BadRequestException(`${label} مطلوب باللغتين`);
  return { ar, en };
};

@Injectable()
export class ManageCommunityTaxonomyService {
  constructor(
    @InjectModel(CommunityCategory.name) private readonly categoryModel: Model<CommunityCategoryDocument>,
    @InjectModel(CommunityTag.name) private readonly tagModel: Model<CommunityTagDocument>,
    @InjectModel(CommunityPost.name) private readonly postModel: Model<CommunityPostDocument>,
  ) {}

  async list(): Promise<{ categories: CommunityCategoryRow[]; tags: CommunityTagRow[] }> {
    const [categories, tags, byCategory, byTag] = await Promise.all([
      this.categoryModel.find().sort({ order: 1, createdAt: 1 }).lean(),
      this.tagModel.find().sort({ order: 1, key: 1 }).lean(),
      this.postModel.aggregate<{ _id: Types.ObjectId; count: number }>([{ $match: { status: { $ne: 'removed' } } }, { $group: { _id: '$category', count: { $sum: 1 } } }]),
      this.postModel.aggregate<{ _id: string; count: number }>([{ $match: { status: { $ne: 'removed' } } }, { $unwind: '$tags' }, { $group: { _id: '$tags', count: { $sum: 1 } } }]),
    ]);
    const categoryCount = new Map(byCategory.map((row) => [String(row._id), row.count]));
    const tagCount = new Map(byTag.map((row) => [row._id, row.count]));
    return {
      categories: categories.map((row) => ({
        _id: String(row._id),
        key: row.key,
        name: { ar: row.name.ar, en: row.name.en },
        description: { ar: row.description.ar, en: row.description.en },
        kind: row.kind,
        staffOnly: row.staffOnly,
        openToInactive: Boolean(row.openToInactive),
        order: row.order,
        hidden: row.hidden,
        posts: categoryCount.get(String(row._id)) ?? 0,
      })),
      tags: tags.map((row) => ({
        _id: String(row._id),
        key: row.key,
        name: { ar: row.name.ar, en: row.name.en },
        order: row.order,
        hidden: row.hidden,
        posts: tagCount.get(row.key) ?? 0,
      })),
    };
  }

  async saveCategory(input: {
    id?: string | null;
    key?: string | null;
    name: Text;
    description: Text;
    kind: CommunityPostKind;
    staffOnly?: boolean | null;
    openToInactive?: boolean | null;
    order?: number | null;
    hidden?: boolean | null;
  }) {
    if (!(COMMUNITY_POST_KINDS as readonly string[]).includes(input.kind)) throw new BadRequestException('نوع القسم غير صالح');
    const fields = {
      name: text(input.name, COMMUNITY_LIMITS.categoryName, 'اسم القسم'),
      description: text(input.description, COMMUNITY_LIMITS.categoryDescription, 'وصف القسم'),
      kind: input.kind,
      staffOnly: Boolean(input.staffOnly),
      openToInactive: Boolean(input.openToInactive),
      order: Number.isFinite(input.order) ? Number(input.order) : 0,
      hidden: Boolean(input.hidden),
    };
    if (!input.id) {
      const key = String(input.key ?? '').trim().toLowerCase();
      if (!KEY.test(key)) throw new BadRequestException('المفتاح حروف إنجليزية صغيرة وأرقام وشرطات (٢–٤٠)');
      if (await this.categoryModel.exists({ key })) throw new BadRequestException('يوجد قسم بهذا المفتاح');
      return this.categoryModel.create({ key, ...fields });
    }
    const row = isValidObjectId(input.id) ? await this.categoryModel.findByIdAndUpdate(new Types.ObjectId(input.id), { $set: fields }, { new: true }) : null;
    if (!row) throw new NotFoundException('القسم غير موجود');
    return row;
  }

  async saveTag(input: { id?: string | null; key?: string | null; name: Text; order?: number | null; hidden?: boolean | null }) {
    const fields = { name: text(input.name, COMMUNITY_LIMITS.tagName, 'اسم الوسم'), order: Number.isFinite(input.order) ? Number(input.order) : 0, hidden: Boolean(input.hidden) };
    if (!input.id) {
      const key = String(input.key ?? '').trim().toLowerCase();
      if (!KEY.test(key)) throw new BadRequestException('المفتاح حروف إنجليزية صغيرة وأرقام وشرطات (٢–٤٠)');
      if (await this.tagModel.exists({ key })) throw new BadRequestException('يوجد وسم بهذا المفتاح');
      return this.tagModel.create({ key, ...fields });
    }
    const row = isValidObjectId(input.id) ? await this.tagModel.findByIdAndUpdate(new Types.ObjectId(input.id), { $set: fields }, { new: true }) : null;
    if (!row) throw new NotFoundException('الوسم غير موجود');
    return row;
  }

  async mergeTag(from: string, into: string) {
    if (from === into) throw new BadRequestException('اختر وسمين مختلفين');
    const [source, target] = await Promise.all([this.tagModel.findOne({ key: from }), this.tagModel.findOne({ key: into })]);
    if (!source || !target) throw new NotFoundException('الوسم غير موجود');
    await this.postModel.updateMany({ tags: from }, [
      { $set: { tags: { $setUnion: [{ $filter: { input: '$tags', cond: { $ne: ['$$this', from] } } }, [into]] } } },
    ]);
    await this.tagModel.deleteOne({ _id: source._id });
  }
}
