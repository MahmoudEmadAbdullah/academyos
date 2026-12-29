import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import * as ExcelJS from 'exceljs';
import { questionImportDirectory } from 'src/shared/constants';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';
import {
  parseQuestionSheet,
  sheetProblemMessage,
} from '../utils/parse-question-sheet.util';
import { FindQuestionBankService } from './find-question-bank.service';
import {
  ImportQuestionsService,
  QuestionImportReport,
} from './import-questions.service';
import { QUESTION_IMPORT_MAX_BYTES } from '@academyos/constants';
import { CdnVisibility } from '@academyos/enums';

@Injectable()
export class ImportQuestionsFileService {
  private readonly logger = new Logger(ImportQuestionsFileService.name);

  constructor(
    private readonly awsS3Service: AwsS3Service,
    private readonly findQuestionBankService: FindQuestionBankService,
    private readonly importQuestionsService: ImportQuestionsService,
  ) {}

  async execute(
    platformId: string,
    bankId: string,
    key: string,
    options: { apply: boolean; skipDuplicates: boolean },
  ): Promise<QuestionImportReport> {
    const bank = await this.findQuestionBankService.execute(platformId, bankId);

    const missing = () =>
      new BadRequestException('يُرجى رفع ملف الأسئلة أولًا');
    const prefix = `${CdnVisibility.PRIVATE}/${questionImportDirectory(platformId, String(bank._id))}/`;
    const name = key?.startsWith(prefix) ? key.slice(prefix.length) : '';
    if (!/^[a-z0-9]+\.xlsx$/.test(name)) throw missing();

    const object = await this.awsS3Service.headObject(key);
    if (!object || object.sizeInBytes < 1) throw missing();
    if (object.sizeInBytes > QUESTION_IMPORT_MAX_BYTES)
      throw new BadRequestException('حجم الملف يتجاوز ٥ ميجابايت');

    const workbook = new ExcelJS.Workbook();
    try {
      await workbook.xlsx.load(
        (await this.awsS3Service.getFile({ key })) as never,
      );
    } catch {
      throw new BadRequestException(
        'الملف ليس ملف إكسيل (xlsx) سليمًا. يُرجى حفظه من جديد بصيغة xlsx ثم رفعه',
      );
    }

    const parsed = parseQuestionSheet(workbook);
    if ('problem' in parsed)
      throw new BadRequestException(sheetProblemMessage(parsed.problem));

    const report = await this.importQuestionsService.execute(
      platformId,
      bankId,
      parsed.rows,
      options,
    );

    if (options.apply) {
      await this.awsS3Service
        .deleteFile({ key })
        .catch((error: Error) =>
          this.logger.warn(
            `import sheet not deleted · ${key} · ${error.message}`,
          ),
        );
    }

    return report;
  }
}
