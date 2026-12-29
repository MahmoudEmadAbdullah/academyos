import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type { CommunityTagView, CommunityTextView } from '../community.views';
import { CommunityCategory, CommunityCategoryDocument, CommunityTag, CommunityTagDocument } from '../schemas';

export interface CommunityCatalog {
  categories: Map<string, { _id: string; key: string; name: CommunityTextView; hidden: boolean }>;
  tags: Map<string, CommunityTagView>;
}

@Injectable()
export class CommunityCatalogService {
  constructor(
    @InjectModel(CommunityCategory.name) private readonly categoryModel: Model<CommunityCategoryDocument>,
    @InjectModel(CommunityTag.name) private readonly tagModel: Model<CommunityTagDocument>,
  ) {}

  async execute(): Promise<CommunityCatalog> {
    const [categories, tags] = await Promise.all([
      this.categoryModel.find().select('key name hidden').lean(),
      this.tagModel.find({ hidden: false }).select('key name').lean(),
    ]);
    return {
      categories: new Map(categories.map((row) => [String(row._id), { _id: String(row._id), key: row.key, name: { ar: row.name.ar, en: row.name.en }, hidden: row.hidden }])),
      tags: new Map(tags.map((row) => [row.key, { key: row.key, name: { ar: row.name.ar, en: row.name.en } }])),
    };
  }
}
