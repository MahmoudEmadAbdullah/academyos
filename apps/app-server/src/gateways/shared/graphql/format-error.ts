import { HttpException, HttpStatus } from '@nestjs/common';
import { unwrapResolverError } from '@apollo/server/errors';
import { GraphQLFormattedError } from 'graphql';
import { requestLocale } from 'src/shared/i18n/request-locale';
import { translateErrorMessage } from 'src/shared/i18n/translate-error';

export const formatGatewayError =
  (exposeStack: boolean) =>
  (formatted: GraphQLFormattedError, error: unknown): GraphQLFormattedError => {
    const original = unwrapResolverError(error);

    if (!(original instanceof HttpException)) {
      return exposeStack ? formatted : stripStack(formatted);
    }

    const status = original.getStatus();
    const response = original.getResponse();
    const body = typeof response === 'object' && response !== null
      ? (response as Record<string, any>)
      : { message: response };

    const locale = requestLocale();
    const raw = Array.isArray(body.message) ? body.message[0] : body.message ?? original.message;
    const message = translateErrorMessage(String(raw ?? ''), locale);

    const extensions: Record<string, unknown> = {
      code: typeof body.code === 'string' ? body.code : HttpStatus[status],
      statusCode: status,
    };
    if (body.errors) extensions.errors = body.errors;
    if (typeof body.details === 'object' && body.details !== null) extensions.details = body.details;
    if (Array.isArray(body.message) && body.message.length > 1) {
      extensions.errors = body.message.map((item: unknown) => translateErrorMessage(String(item), locale));
    }
    if (exposeStack && formatted.extensions?.stacktrace) {
      extensions.stacktrace = formatted.extensions.stacktrace;
    }

    return {
      message,
      path: formatted.path,
      locations: formatted.locations,
      extensions,
    };
  };

function stripStack(formatted: GraphQLFormattedError): GraphQLFormattedError {
  if (!formatted.extensions?.stacktrace) return formatted;
  const { stacktrace: _stack, ...extensions } = formatted.extensions;
  return { ...formatted, extensions };
}
