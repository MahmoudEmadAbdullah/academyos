import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { CourseCategory, CourseCategoryDocument } from '../schemas/course-category.schema';
import { buildCategoryTree, categoryScope, countCategoryCourses } from '../utils/category.util';
import { CourseStatus } from '@academyos/enums';

export interface PlatformCategoryRow {
  category: CourseCategoryDocument;
  courses: number;
  published: number;
}

export interface PlatformCategoriesResult {
  rows: PlatformCategoryRow[];
  uncategorized: number;
  total: number;
}

@Injectable()
export class FindPlatformCategoriesService {
  constructor(
    @InjectModel(CourseCategory.name) private readonly model: Model<CourseCategoryDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
  ) {}

  async execute(platformId: string): Promise<PlatformCategoriesResult> {
    const platform = new Types.ObjectId(platformId);
    const [rows, courses] = await Promise.all([
      this.model.find({ platform, deleted: false }).exec(),
      this.courseModel.find({ platform, deleted: false }).select('categories status').lean(),
    ]);

    const all = countCategoryCourses(rows, courses);
    const published = countCategoryCourses(
      rows,
      courses.filter((course) => course.status === CourseStatus.PUBLISHED),
    );
    const flat = buildCategoryTree(rows).flatMap((node) => [node.row, ...node.children]);
    const known = new Set(rows.map((row) => String(row._id)));

    return {
      rows: flat.map((category) => ({
        category,
        courses: all.get(String(category._id)) ?? 0,
        published: published.get(String(category._id)) ?? 0,
      })),
      uncategorized: courses.filter((course) => !(course.categories ?? []).some((id) => known.has(String(id)))).length,
      total: courses.length,
    };
  }

  async scope(platformId: string, id: string): Promise<string[]> {
    if (!Types.ObjectId.isValid(id)) return [];
    const rows = await this.model.find({ platform: new Types.ObjectId(platformId), deleted: false }).select('parent').lean();
    return categoryScope(rows, id);
  }

  async allIds(platformId: string): Promise<string[]> {
    const rows = await this.model.find({ platform: new Types.ObjectId(platformId), deleted: false }).select('_id').lean();
    return rows.map((row) => String(row._id));
  }
}
