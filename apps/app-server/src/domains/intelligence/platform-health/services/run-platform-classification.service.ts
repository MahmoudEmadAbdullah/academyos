import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { CLASSIFICATION_BATCH, STAGE_VERSION } from 'src/shared/constants';
import { CountPlatformsStudentsService } from 'src/domains/accounts/platform-accounts/services';
import { CountPlatformsCoursesService } from 'src/domains/courses/courses/services';
import { Platform, PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { PlatformHealth, PlatformHealthDocument } from '../schemas/platform-health.schema';
import {
  PlatformStageTransition,
  PlatformStageTransitionDocument,
} from '../schemas/platform-stage-transition.schema';
import { ClassifyPlatformService } from './classify-platform.service';
import { ComputePlatformMetricsService } from './compute-platform-metrics.service';
import { PlatformStage } from '@academyos/enums';

export interface ClassificationRun {
  evaluated: number;
  changed: number;
  failed: number;
}

type PlatformRow = Pick<PlatformDocument, '_id'> & { createdAt?: Date };

@Injectable()
export class RunPlatformClassificationService {
  private readonly logger = new Logger(RunPlatformClassificationService.name);

  constructor(
    @InjectModel(Platform.name) private readonly platformModel: Model<PlatformDocument>,
    @InjectModel(PlatformHealth.name) private readonly healthModel: Model<PlatformHealthDocument>,
    @InjectModel(PlatformStageTransition.name)
    private readonly transitionModel: Model<PlatformStageTransitionDocument>,
    private readonly countPlatformsCoursesService: CountPlatformsCoursesService,
    private readonly countPlatformsStudentsService: CountPlatformsStudentsService,
    private readonly computePlatformMetricsService: ComputePlatformMetricsService,
    private readonly classifyPlatformService: ClassifyPlatformService,
  ) {}

  async execute(options: { platformId?: string; now?: Date } = {}): Promise<ClassificationRun> {
    const now = options.now ?? new Date();
    const run: ClassificationRun = { evaluated: 0, changed: 0, failed: 0 };

    const cursor = this.platformModel
      .find({ deleted: false, ...(options.platformId ? { _id: new Types.ObjectId(options.platformId) } : {}) })
      .select('_id createdAt')
      .lean()
      .cursor({ batchSize: CLASSIFICATION_BATCH });

    let batch: PlatformRow[] = [];
    for await (const platform of cursor) {
      batch.push(platform as PlatformRow);
      if (batch.length < CLASSIFICATION_BATCH) continue;
      await this.evaluateBatch(batch, now, run);
      batch = [];
    }
    if (batch.length) await this.evaluateBatch(batch, now, run);

    this.logger.log(`🩺 platform stages · evaluated=${run.evaluated} changed=${run.changed} failed=${run.failed}`);
    return run;
  }

  private async evaluateBatch(batch: PlatformRow[], now: Date, run: ClassificationRun): Promise<void> {
    const ids = batch.map((platform) => String(platform._id));
    const [courses, students] = await Promise.all([
      this.countPlatformsCoursesService.execute(ids),
      this.countPlatformsStudentsService.execute(ids),
    ]);

    for (const platform of batch) {
      const id = String(platform._id);
      try {
        const metrics = await this.computePlatformMetricsService.execute({
          platform: platform._id as Types.ObjectId,
          createdAt: platform.createdAt ?? now,
          coursesPublished: courses.get(id) ?? 0,
          studentsTotal: students.get(id) ?? 0,
          now,
        });

        const stage = this.classifyPlatformService.execute(metrics);
        if (await this.store(platform._id as Types.ObjectId, stage, now)) run.changed++;
        run.evaluated++;
      } catch (error) {
        run.failed++;
        this.logger.error(`stage evaluation failed · platform=${id} · ${(error as Error).message}`);
      }
    }
  }

  private async store(platform: Types.ObjectId, stage: PlatformStage, now: Date): Promise<boolean> {
    const current = await this.healthModel.findOne({ platform }).select('stage').lean();

    if (current?.stage === stage) {
      await this.healthModel.updateOne({ platform }, { $set: { evaluatedAt: now, stageVersion: STAGE_VERSION } });
      return false;
    }

    await this.healthModel.updateOne(
      { platform },
      { $set: { stage, stageVersion: STAGE_VERSION, since: now, evaluatedAt: now } },
      { upsert: true },
    );
    await this.transitionModel.create({
      platform,
      from: current?.stage ?? null,
      to: stage,
      stageVersion: STAGE_VERSION,
      at: now,
    });

    return true;
  }
}
