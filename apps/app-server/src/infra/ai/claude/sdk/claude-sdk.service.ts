import { Injectable } from '@nestjs/common';
import { AiProvider } from '../../ai.types';
import {
  ClaudeSdkGenerateJsonService,
  ClaudeSdkGenerateTextService,
  ClaudeSdkStreamTextService,
} from './services';

@Injectable()
export class ClaudeSdkService implements AiProvider {
  constructor(
    private readonly generateTextService: ClaudeSdkGenerateTextService,
    private readonly generateJsonService: ClaudeSdkGenerateJsonService,
    private readonly streamTextService: ClaudeSdkStreamTextService,
  ) {}

  generateText(prompt: string): Promise<string> {
    return this.generateTextService.execute(prompt);
  }

  generateJson<T>(prompt: string): Promise<T> {
    return this.generateJsonService.execute<T>(prompt);
  }

  streamText(prompt: string): AsyncIterable<string> {
    return this.streamTextService.execute(prompt);
  }
}
