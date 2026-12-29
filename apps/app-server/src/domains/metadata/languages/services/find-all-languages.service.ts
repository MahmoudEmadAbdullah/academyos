import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import { activeFilter } from 'src/shared/utils/active-filter.util';
import { PaginationHelperService } from 'src/shared/helpers/services';
import { Language, LanguageDocument } from '../schemas/language.schema';
import { FindAllLanguagesDto } from '../dto/find-all-languages.dto';

@Injectable()
export class FindAllLanguagesService {
  constructor(
    @InjectModel(Language.name) private readonly languageModel: Model<LanguageDocument>,
    private readonly pagination: PaginationHelperService,
  ) {}

  execute(data: FindAllLanguagesDto) {
    const query: FilterQuery<LanguageDocument> = { deleted: false };

    Object.assign(query, activeFilter(data.active));
    if (data.search?.trim()) {
      const search = data.search.trim();
      query.$or = [
        { code: { $regex: search, $options: 'i' } },
        { title: { $regex: search, $options: 'i' } },
        { nativeName: { $regex: search, $options: 'i' } },
      ];
    }

    return this.pagination.paginate(this.languageModel, query, {
      page: data.page,
      limit: data.limit ?? 100,
      sort: data.sort ?? 'displayOrder',
    });
  }
}
