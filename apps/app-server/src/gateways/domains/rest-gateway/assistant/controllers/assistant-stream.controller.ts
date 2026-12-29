import {
  Body,
  Controller,
  Get,
  HttpCode,
  Logger,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AtlasRunService } from 'src/domains/assistant/assistant/services';
import {
  parseAfter,
  parseIdempotencyKey,
} from 'src/domains/assistant/assistant/utils/run-events.util';
import { RestAssistantStreamDto } from '../dto/rest-assistant-stream.dto';
import {
  RestMemberRequest,
  RestPlatformMemberGuard,
} from '../guards/rest-platform-member.guard';
import { ASSISTANT_ROUTE, ASSISTANT_RUNS_PATH, ASSISTANT_STREAM_PATH } from '@academyos/constants';

@Controller(ASSISTANT_ROUTE)
export class RestAssistantStreamController {
  private readonly logger = new Logger(RestAssistantStreamController.name);

  constructor(private readonly atlasRunService: AtlasRunService) {}

  @UseGuards(RestPlatformMemberGuard)
  @Post(ASSISTANT_STREAM_PATH)
  @HttpCode(200)
  async stream(
    @Body() body: RestAssistantStreamDto,
    @Req() req: RestMemberRequest,
    @Res() res: Response,
  ) {
    const member = req.member!;
    const started = await this.atlasRunService.start(
      {
        message: body.message,
        conversationId: body.conversationId?.trim() || undefined,
        platformId: member.platformId,
        userId: member.userId,
        access: {
          isOwner: member.access.isOwner,
          actions: member.access.actions,
          roleTitle: member.access.roleTitle,
        },
        context: body.context,
      },
      parseIdempotencyKey(req.headers['idempotency-key']),
    );

    this.openStream(res);
    if ('rejected' in started) {
      res.end(`${JSON.stringify(started.rejected)}\n`);
      return;
    }
    const handle = await this.atlasRunService.open(started.runId, member);
    await this.pipe(req, res, handle, 0, false);
  }

  @UseGuards(RestPlatformMemberGuard)
  @Get(`${ASSISTANT_RUNS_PATH}/:runId/stream`)
  async follow(
    @Param('runId') runId: string,
    @Query('after') after: string | undefined,
    @Req() req: RestMemberRequest,
    @Res() res: Response,
  ) {
    const handle = await this.atlasRunService.open(runId, req.member!);
    this.openStream(res);
    await this.pipe(req, res, handle, parseAfter(after), true);
  }

  private openStream(res: Response) {
    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.flushHeaders?.();
  }

  private async pipe(
    req: Request,
    res: Response,
    handle: Awaited<ReturnType<AtlasRunService['open']>>,
    after: number,
    replay: boolean,
  ) {
    const closed = new AbortController();
    res.on('close', () => closed.abort());

    try {
      for await (const line of this.atlasRunService.follow(handle, after, {
        replay,
        signal: closed.signal,
      })) {
        if (closed.signal.aborted) break;
        if (!res.write(`${JSON.stringify(line)}\n`)) {
          await new Promise<void>((resolve) => {
            const done = () => {
              res.off('drain', done);
              res.off('close', done);
              resolve();
            };
            res.on('drain', done);
            res.on('close', done);
          });
        }
      }
    } catch (error) {
      this.logger.warn(
        `atlas stream read failed · ${req.method} ${req.originalUrl} · ${(error as Error)?.message}`,
      );
    } finally {
      res.end();
    }
  }
}
