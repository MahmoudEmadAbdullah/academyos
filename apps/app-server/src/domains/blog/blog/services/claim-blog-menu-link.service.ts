import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { BlogSpaceState, BlogSpaceStateDocument } from '../schemas/blog-space-state.schema';
import { assertSpace } from '../utils/blog-space.util';

@Injectable()
export class ClaimBlogMenuLinkService {
  constructor(@InjectModel(BlogSpaceState.name) private readonly model: Model<BlogSpaceStateDocument>) {}

  async execute(space: string): Promise<boolean> {
    assertSpace(space);
    try {
      const result = await this.model.updateOne({ space, menuLinkAt: null }, { $set: { menuLinkAt: new Date() } }, { upsert: true });
      return result.modifiedCount > 0 || result.upsertedCount > 0;
    } catch (error) {
      if ((error as { code?: number }).code === 11000) return false;
      throw error;
    }
  }
}
