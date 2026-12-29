import { Injectable } from '@nestjs/common';
import { extractJson } from '../../../extract-json.util';
import { runClaudeSdkText } from '../claude-sdk.client';

@Injectable()
export class ClaudeSdkGenerateJsonService {
  async execute<T>(prompt: string): Promise<T> {
    const raw = await runClaudeSdkText(prompt, {
      system:
        'You reply with a single valid JSON object and nothing else. ' +
        'No prose, no explanation, no markdown fences.',
    });

    return JSON.parse(extractJson(raw)) as T;
  }
}
