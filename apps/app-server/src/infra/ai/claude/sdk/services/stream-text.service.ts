import { Injectable } from '@nestjs/common';
import { runClaudeSdk } from '../claude-sdk.client';

@Injectable()
export class ClaudeSdkStreamTextService {
  async *execute(prompt: string): AsyncIterable<string> {
    for await (const message of runClaudeSdk(prompt, {
      partialMessages: true,
    })) {
      if (message.type !== 'stream_event') continue;

      const event = message.event;
      if (
        event.type === 'content_block_delta' &&
        event.delta.type === 'text_delta' &&
        event.delta.text
      ) {
        yield event.delta.text;
      }
    }
  }
}
