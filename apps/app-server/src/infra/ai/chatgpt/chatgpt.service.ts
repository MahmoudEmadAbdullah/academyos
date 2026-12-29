import { Injectable } from '@nestjs/common';
import { AiProvider } from '../ai.types';
import {
  ChatGptGenerateJsonService,
  ChatGptGenerateTextService,
  ChatGptStreamTextService,
} from './services';

@Injectable()
export class ChatGptService implements AiProvider {
  constructor(
    private readonly generateTextService: ChatGptGenerateTextService,
    private readonly generateJsonService: ChatGptGenerateJsonService,
    private readonly streamTextService: ChatGptStreamTextService,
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
