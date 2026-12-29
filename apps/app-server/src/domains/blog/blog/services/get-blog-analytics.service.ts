import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { BlogPostDaily, BlogPostDailyDocument } from '../schemas/blog-post-daily.schema';
import { BlogPost, BlogPostDocument } from '../schemas/blog-post.schema';
import { blogPerformance, blogPeriodDays, type BlogPostPerformance } from '../utils/blog-analytics.util';
import { assertSpace, platformOfSpace } from '../utils/blog-space.util';
import { AnalyticsPeriod, OrderStatus } from '@academyos/enums';

const TABLE_LIMIT = 50;

export interface BlogAnalytics {
  days: string[];
  views: number[];
  totals: {
    views: number;
    previousViews: number;
    orders: number;
    previousOrders: number;
    revenueMinor: number;
    previousRevenueMinor: number;
    currency: string | null;
    published: number;
  };
  posts: BlogPostPerformance[];
}

type OrderRow = { _id: unknown; orders: number; revenueMinor: number; currency: string | null };

@Injectable()
export class GetBlogAnalyticsService {
  constructor(
    @InjectModel(BlogPost.name) private readonly postModel: Model<BlogPostDocument>,
    @InjectModel(BlogPostDaily.name) private readonly dailyModel: Model<BlogPostDailyDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async execute(space: string, period: AnalyticsPeriod, now: Date = new Date()): Promise<BlogAnalytics> {
    assertSpace(space);
    const { days, previousDays } = blogPeriodDays(period, now);
    const from = startOfCairoDay(days[0]);
    const previousFrom = startOfCairoDay(previousDays[0]);
    const platformId = platformOfSpace(space);

    const [daily, previousViews, perPostViews, orders, previousOrders, published] = await Promise.all([
      this.dailyModel.aggregate<{ _id: string; value: number }>([
        { $match: { space, day: { $gte: days[0], $lte: days[days.length - 1] } } },
        { $group: { _id: '$day', value: { $sum: '$views' } } },
      ]),
      this.dailyModel.aggregate<{ value: number }>([
        { $match: { space, day: { $gte: previousDays[0], $lte: previousDays[previousDays.length - 1] } } },
        { $group: { _id: null, value: { $sum: '$views' } } },
      ]),
      this.dailyModel.aggregate<{ _id: Types.ObjectId; views: number }>([
        { $match: { space, day: { $gte: days[0], $lte: days[days.length - 1] } } },
        { $group: { _id: '$post', views: { $sum: '$views' } } },
        { $sort: { views: -1 } },
        { $limit: 200 },
      ]),
      platformId ? this.orders(platformId, from, now, true) : Promise.resolve([] as OrderRow[]),
      platformId ? this.orders(platformId, previousFrom, from, false) : Promise.resolve([] as OrderRow[]),
      this.postModel.countDocuments({ space, deleted: false, firstPublishedAt: { $gte: from, $lte: now } }),
    ]);

    const ids = [...new Set([...perPostViews.map((row) => String(row._id)), ...orders.map((row) => String(row._id))])].map((id) => new Types.ObjectId(id));
    const meta = ids.length
      ? await this.postModel.find({ space, _id: { $in: ids } }).select('title slug publishedAt deleted').lean()
      : [];

    const byDay = new Map(daily.map((row) => [row._id, row.value]));
    const views = days.map((day) => byDay.get(day) ?? 0);
    const total = (rows: OrderRow[]) => ({
      orders: rows.reduce((sum, row) => sum + row.orders, 0),
      revenueMinor: rows.reduce((sum, row) => sum + row.revenueMinor, 0),
    });
    const current = total(orders);
    const previous = total(previousOrders);

    return {
      days,
      views,
      totals: {
        views: views.reduce((sum, value) => sum + value, 0),
        previousViews: previousViews[0]?.value ?? 0,
        orders: current.orders,
        previousOrders: previous.orders,
        revenueMinor: current.revenueMinor,
        previousRevenueMinor: previous.revenueMinor,
        currency: [...orders, ...previousOrders].find((row) => row.currency)?.currency ?? null,
        published,
      },
      posts: blogPerformance(
        perPostViews.map((row) => ({ post: String(row._id), views: row.views })),
        orders.map((row) => ({ post: String(row._id), orders: row.orders, revenueMinor: row.revenueMinor })),
        meta.map((row) => ({ id: String(row._id), title: row.title, slug: row.slug, publishedAt: row.publishedAt ?? null, deleted: row.deleted === true })),
        TABLE_LIMIT,
      ),
    };
  }

  private orders(platformId: string, from: Date, to: Date, perPost: boolean): Promise<OrderRow[]> {
    return this.connection
      .collection('orders')
      .aggregate<OrderRow>([
        {
          $match: {
            platform: new Types.ObjectId(platformId),
            status: OrderStatus.PAID,
            paidAt: { $gte: from, $lt: to },
            'snapshot.sourcePost': { $type: 'objectId' },
          },
        },
        {
          $group: {
            _id: perPost ? '$snapshot.sourcePost' : null,
            orders: { $sum: 1 },
            revenueMinor: { $sum: '$snapshot.amountMinor' },
            currency: { $first: '$snapshot.currency' },
          },
        },
      ])
      .toArray();
  }
}
