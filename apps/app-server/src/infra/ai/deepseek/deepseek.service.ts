import { Injectable } from '@nestjs/common';
import { AiProvider } from '../ai.types';
import {
  DeepseekGenerateJsonService,
  DeepseekGenerateTextService,
  DeepseekStreamTextService,
} from './services';

@Injectable()
export class DeepseekService implements AiProvider {
  constructor(
    private readonly generateTextService: DeepseekGenerateTextService,
    private readonly generateJsonService: DeepseekGenerateJsonService,
    private readonly streamTextService: DeepseekStreamTextService,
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
