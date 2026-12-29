import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { withCourseStats } from '../../courses/services/find-platform-courses.service';
import { CourseCategory, CourseCategoryDocument } from '../schemas/course-category.schema';
import { StoreCategory, toStoreCategory } from '../utils/category-present.util';
import { buildCategoryTree, categoryScope, countCategoryCourses, visibleCategoryIds } from '../utils/category.util';
import { CourseStatus } from '@academyos/enums';

export interface StoreCourseCategory extends StoreCategory {
  parentCategory: StoreCategory | null;
}

export interface StoreCategoryTree {
  categories: StoreCategory[];
  counts: Map<string, number>;
}

@Injectable()
export class FindStoreCategoriesService {
  constructor(
    @InjectModel(CourseCategory.name) private readonly model: Model<CourseCategoryDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
  ) {}

  private rows(platformId: string) {
    return this.model.find({ platform: new Types.ObjectId(platformId), deleted: false }).lean();
  }

  async tree(platformId: string): Promise<StoreCategoryTree> {
    const platform = new Types.ObjectId(platformId);
    const rows = await this.rows(platformId);
    if (!rows.length) return { categories: [], counts: new Map() };

    const visible = visibleCategoryIds(rows);
    const courses = await this.courseModel
      .aggregate<{ _id: Types.ObjectId; categories: Types.ObjectId[] }>([
        { $match: { platform, status: CourseStatus.PUBLISHED, deleted: false, 'categories.0': { $exists: true } } },
        ...withCourseStats(true),
        { $match: { 'stats.lessons': { $gt: 0 } } },
        { $project: { categories: 1 } },
      ])
      .exec();

    const counts = countCategoryCourses(rows, courses);
    const categories = buildCategoryTree(rows)
      .flatMap((node) => [node.row, ...node.children])
      .filter((row) => visible.has(String(row._id)))
      .map(toStoreCategory);
    return { categories, counts: new Map(categories.map((row) => [row.id, counts.get(row.id) ?? 0])) };
  }

  async bySlug(platformId: string, slug: string): Promise<{ category: StoreCategory; scope: string[]; redirect: string | null } | null> {
    const wanted = String(slug ?? '').toLowerCase().trim();
    if (!wanted) return null;
    const rows = await this.rows(platformId);
    const row = rows.find((item) => item.slug === wanted) ?? rows.find((item) => (item.previousSlugs ?? []).includes(wanted));
    const visible = visibleCategoryIds(rows);
    if (!row || !visible.has(String(row._id))) return null;
    return {
      category: toStoreCategory(row),
      scope: categoryScope(rows, String(row._id), visible),
      redirect: row.slug === wanted ? null : row.slug,
    };
  }

  async scopeById(platformId: string, id: string): Promise<string[]> {
    if (!Types.ObjectId.isValid(id)) return [];
    const rows = await this.rows(platformId);
    return categoryScope(rows, id, visibleCategoryIds(rows));
  }

  async forCourses(
    platformId: string,
    courses: readonly { _id: unknown; categories?: readonly unknown[] | null }[],
  ): Promise<Map<string, StoreCourseCategory[]>> {
    const wanted = courses.some((course) => (course.categories ?? []).length);
    if (!wanted) return new Map();
    const rows = await this.rows(platformId);
    const visible = visibleCategoryIds(rows);
    const byId = new Map(rows.filter((row) => visible.has(String(row._id))).map((row) => [String(row._id), toStoreCategory(row)]));

    return new Map(
      courses.map((course) => [
        String(course._id),
        (course.categories ?? [])
          .map((id) => byId.get(String(id)))
          .filter((row): row is StoreCategory => Boolean(row))
          .map((row) => ({ ...row, parentCategory: row.parent ? { ...byId.get(row.parent)! } : null })),
      ]),
    );
  }
}
