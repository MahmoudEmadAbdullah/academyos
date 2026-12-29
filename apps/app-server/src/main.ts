import { appRole } from './shared/config/app-role';
import { NestFactory } from '@nestjs/core';
import type { NextFunction, Request, Response } from 'express';
import { PLATFORM_THEME_HEADER } from './gateways/shared/context/gateway-context';
import { withEditorScope } from './gateways/shared/context/editor-scope';
import { withStaffScopeHolder } from './shared/utils/staff-scope.util';
import { withAuditHolder } from './shared/utils/audit-note.util';
import { NestExpressApplication } from '@nestjs/platform-express';
import { Logger, RequestMethod, ValidationPipe } from '@nestjs/common';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import * as qs from 'qs';
import { AppModule } from './app.module';
import { LOCALE_HEADER, withRequestLocale } from './shared/i18n/request-locale';
import { applyMultiSchemaFix } from './gateways/shared/graphql/multi-schema-fix';
import { API_GATEWAY } from './gateways/domains/api-gateway/api-gateway.constants';
import { ADMIN_GATEWAY } from './gateways/domains/admin-gateway/admin-gateway.constants';
import { parseTrustProxy } from './shared/utils/client-ip.util';
import { AtlasRunService } from './domains/assistant/assistant/services/atlas-run.service';
import { ATLAS_RUN_SHUTDOWN_DRAIN_MS } from './shared/constants';
import { REST_API_PREFIX } from '@academyos/constants';

async function bootstrap() {
  applyMultiSchemaFix();

  const app = await NestFactory.create<NestExpressApplication>(AppModule, { rawBody: true });

  app.set('trust proxy', parseTrustProxy(process.env.TRUST_PROXY));
  if (process.env.NODE_ENV === 'production' && !process.env.ACADEMYOS_RELAY_KEY) {
    new Logger('Bootstrap').warn('ACADEMYOS_RELAY_KEY مش متظبّط — سقوف الـIP لطلبات صفحة الهبوط والستورفرونت هتبقى مشتركة بين كل الزوّار');
  }

  app.use(helmet());
  app.use(cookieParser());

  app.use((req: Request, _res: Response, next: NextFunction) => {
    const raw = req.headers[PLATFORM_THEME_HEADER];
    const platformTheme = (Array.isArray(raw) ? raw[0] : raw)?.trim() || null;
    withRequestLocale(req.headers[LOCALE_HEADER], () =>
      withEditorScope(platformTheme, () => withStaffScopeHolder(() => withAuditHolder(next))),
    );
  });

  const corsOrigins = process.env.CORS_ORIGINS?.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.enableCors(
    corsOrigins?.length ? { origin: corsOrigins, credentials: true } : {},
  );

  app.setGlobalPrefix(REST_API_PREFIX, {
    exclude: [{ path: 'health', method: RequestMethod.GET }],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  app.set('query parser', (str: string) => qs.parse(str, { arrayLimit: 1000 }));

  const port = process.env.PORT ?? 4000;
  await app.listen(port);
  handleShutdown(app);

  console.log(`✅ AcademyOS server running on http://localhost:${port}  [APP_ROLE=${appRole()}]`);
  console.log(`   Health   →  /health`);
  console.log(`   api-gateway  →  http://localhost:${port}${API_GATEWAY.path}`);
  console.log(`   admin-gateway →  http://localhost:${port}${ADMIN_GATEWAY.path}`);
}

function handleShutdown(app: NestExpressApplication) {
  const logger = new Logger('Shutdown');
  let closing = false;
  const shutdown = async (signal: NodeJS.Signals) => {
    if (closing) process.exit(1);
    closing = true;
    logger.log(`${signal} — إيقاف هادي`);
    setTimeout(() => process.exit(1), ATLAS_RUN_SHUTDOWN_DRAIN_MS + 30_000).unref();
    try {
      await app.get(AtlasRunService).drain();
      await app.close();
    } catch (error) {
      logger.error(`shutdown failed · ${(error as Error).message}`);
    }
    process.exit(0);
  };
  process.on('SIGTERM', (signal) => void shutdown(signal));
  process.on('SIGINT', (signal) => void shutdown(signal));
}

bootstrap();
