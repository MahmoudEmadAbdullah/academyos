import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformTheme, PlatformThemeDocument } from '../schemas/platform-theme.schema';

export interface PlatformThemeSummary {
  themeName: string | null;
  lastPublishedAt: Date | null;
}

@Injectable()
export class SummarizePlatformThemesService {
  constructor(
    @InjectModel(PlatformTheme.name) private readonly model: Model<PlatformThemeDocument>,
  ) {}

  async execute(platformIds: string[]): Promise<Map<string, PlatformThemeSummary>> {
    if (!platformIds.length) return new Map();

    const rows = await this.model.aggregate<{
      _id: Types.ObjectId;
      lastPublishedAt: Date | null;
      theme: { name?: string }[];
    }>([
      {
        $match: {
          platform: { $in: platformIds.map((id) => new Types.ObjectId(id)) },
          isActive: true,
          deleted: { $ne: true },
        },
      },
      { $lookup: { from: 'themes', localField: 'theme', foreignField: '_id', as: 'theme' } },
      { $project: { _id: '$platform', lastPublishedAt: 1, 'theme.name': 1 } },
    ]);

    return new Map(
      rows.map((row) => [
        String(row._id),
        {
          themeName: row.theme?.[0]?.name ?? null,
          lastPublishedAt: row.lastPublishedAt ?? null,
        },
      ]),
    );
  }
}
