import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { randomInt } from 'node:crypto';
import { Model } from 'mongoose';
import { JOIN_CODE_ALPHABET, JOIN_CODE_LENGTH, JOIN_CODE_MAX_USES_LIMIT } from 'src/shared/constants';
import { JoinCode, JoinCodeDocument } from '../schemas/join-code.schema';
import { FindStudentGroupService } from './find-student-group.service';

@Injectable()
export class CreateJoinCodeService {
  constructor(
    @InjectModel(JoinCode.name) private readonly model: Model<JoinCodeDocument>,
    private readonly findStudentGroupService: FindStudentGroupService,
  ) {}

  async execute(
    platformId: string,
    groupId: string,
    input: { maxUses: number; expiresAt: Date },
  ): Promise<JoinCodeDocument> {
    if (!Number.isInteger(input.maxUses) || input.maxUses < 1 || input.maxUses > JOIN_CODE_MAX_USES_LIMIT) {
      throw new BadRequestException(`عدد الاستعمالات من ١ لـ ${JOIN_CODE_MAX_USES_LIMIT}`);
    }
    if (input.expiresAt.getTime() <= Date.now()) {
      throw new BadRequestException('يجب أن يكون تاريخ الانتهاء في المستقبل');
    }

    const group = await this.findStudentGroupService.execute(platformId, groupId);

    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await this.model.create({
          platform: group.platform,
          group: group._id,
          code: generateCode(),
          maxUses: input.maxUses,
          expiresAt: input.expiresAt,
        });
      } catch (error) {
        if ((error as { code?: number }).code !== 11000) throw error;
      }
    }

    throw new BadRequestException('تعذّر إنشاء الكود. يُرجى المحاولة مرّة أخرى.');
  }
}

const generateCode = (): string =>
  Array.from({ length: JOIN_CODE_LENGTH }, () => JOIN_CODE_ALPHABET[randomInt(JOIN_CODE_ALPHABET.length)]).join('');
