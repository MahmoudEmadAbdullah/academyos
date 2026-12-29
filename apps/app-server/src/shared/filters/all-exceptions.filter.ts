import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { requestLocale } from '../i18n/request-locale';
import { translateErrorMessage } from '../i18n/translate-error';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    if (host.getType<'graphql'>() === 'graphql') throw exception;

    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    let message = 'Unexpected error';
    let errors: any = undefined;
    let code: string | undefined = undefined;
    let details: Record<string, unknown> | undefined = undefined;

    if (exception instanceof HttpException) {
      const response = exception.getResponse();

      if (typeof response === 'string') {
        message = response;
      } else if (typeof response === 'object' && response !== null) {
        const resObj = response as Record<string, any>;

        message = Array.isArray(resObj.message)
          ? resObj.message[0]
          : resObj.message || resObj.error || message;

        if (typeof resObj.code === 'string') code = resObj.code;
        if (resObj.errors) errors = resObj.errors;
        if (resObj.details && typeof resObj.details === 'object') details = resObj.details;
      }
    } else if (exception instanceof Error) {
      message = exception.message;
    } else {
      message = String(exception);
    }

    this.logger.error(
      `❌ ${req.method} ${req.originalUrl} -> ${JSON.stringify({ message, errors })}`,
    );

    const responseBody: Record<string, any> = {
      success: false,
      message: translateErrorMessage(message, requestLocale()),
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: req.originalUrl,
    };

    if (code) responseBody.code = code;
    if (details) responseBody.details = details;
    if (errors) responseBody.errors = errors;

    return res.status(status).json(responseBody);
  }
}
