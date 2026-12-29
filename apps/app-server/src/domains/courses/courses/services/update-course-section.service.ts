import { BadRequestException, Injectable } from '@nestjs/common';
import { CourseSectionDocument } from '../schemas/course-section.schema';
import { FindCourseSectionService } from './find-course-section.service';

@Injectable()
export class UpdateCourseSectionService {
  constructor(private readonly findCourseSectionService: FindCourseSectionService) {}

  async execute(platformId: string, id: string, title: string): Promise<CourseSectionDocument> {
    if (!title.trim()) throw new BadRequestException('اسم القسم مطلوب');

    const section = await this.findCourseSectionService.execute(platformId, id);
    section.title = title.trim();
    return section.save();
  }
}
