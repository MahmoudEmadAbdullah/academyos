import { Injectable } from '@nestjs/common';
import type { CommunityPostCardView } from '../community.views';
import { CommunityPost } from '../schemas';
import { communityExcerpt } from '../utils/community.util';
import { ownState } from '../utils/community-view.util';
import { CommunityCatalogService } from './community-catalog.service';
import { PresentCommunityMembersService } from './present-community-members.service';

type PostRow = CommunityPost & { _id: unknown };

@Injectable()
export class BuildCommunityCardsService {
  constructor(
    private readonly catalogService: CommunityCatalogService,
    private readonly presentMembers: PresentCommunityMembersService,
  ) {}

  async execute(rows: PostRow[], viewer: string | null): Promise<CommunityPostCardView[]> {
    const [catalog, members] = await Promise.all([this.catalogService.execute(), this.presentMembers.execute(rows.map((row) => row.author))]);
    return rows.map((row) => {
      const category = catalog.categories.get(String(row.category));
      const mine = viewer !== null && String(row.author) === viewer;
      return {
        _id: String(row._id),
        kind: row.kind,
        title: row.title,
        excerpt: communityExcerpt(row.body),
        locale: row.locale,
        category: category ? { key: category.key, name: category.name } : null,
        tags: row.tags.map((key) => catalog.tags.get(key)).filter((tag): tag is NonNullable<typeof tag> => Boolean(tag)),
        author: members.get(String(row.author)) ?? null,
        counts: {
          answers: row.counts?.answers ?? 0,
          score: row.counts?.score ?? 0,
          views: row.counts?.views ?? 0,
          up: row.counts?.up ?? 0,
          down: row.counts?.down ?? 0,
          followers: row.counts?.followers ?? 0,
        },
        solved: Boolean(row.acceptedAnswer),
        pinned: row.pinned,
        locked: row.locked,
        featureStatus: row.featureStatus ?? null,
        createdAt: row.createdAt ?? new Date(),
        lastActivityAt: row.lastActivityAt,
        own: ownState(row, mine),
      };
    });
  }
}
