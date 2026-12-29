import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Agenda } from 'agenda';

const LOCK_LIFETIME_MS = 30 * 60 * 1000;

@Injectable()
export class AgendaService implements OnModuleDestroy {
  private readonly logger = new Logger(AgendaService.name);
  private agenda: Agenda | null = null;

  constructor(private readonly configService: ConfigService) {}

  getInstance(): Agenda {
    if (this.agenda) return this.agenda;

    const address = this.configService.get<string>('MONGODB_URI');
    if (!address) throw new Error('MONGODB_URI is not defined');

    this.agenda = new Agenda({
      db: { address, collection: 'agendaJobs' },
      processEvery: '1 minute',
      defaultLockLifetime: LOCK_LIFETIME_MS,
    });
    this.agenda.on('error', (error: Error) => this.logger.error(`agenda · ${error.message}`));

    return this.agenda;
  }

  async onModuleDestroy(): Promise<void> {
    if (!this.agenda) return;
    await this.agenda.stop();
    this.logger.log('🔌 Agenda stopped — locks released');
  }
}
