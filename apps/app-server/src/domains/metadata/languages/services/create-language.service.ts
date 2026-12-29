import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Language, LanguageDocument } from '../schemas/language.schema';
import { CreateLanguageDto } from '../dto/create-language.dto';

@Injectable()
export class CreateLanguageService {
  constructor(
    @InjectModel(Language.name) private readonly languageModel: Model<LanguageDocument>,
  ) {}

  async execute(data: CreateLanguageDto): Promise<LanguageDocument> {
    const code = data.code.toLowerCase();

    const exists = await this.languageModel.exists({ code, deleted: false });
    if (exists) throw new ConflictException('يوجد لغة بنفس الكود');

    return this.languageModel.create({ ...data, code });
  }
}
