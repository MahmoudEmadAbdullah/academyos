import { Injectable } from '@nestjs/common';
import { runClaudeSdkText } from '../claude-sdk.client';

@Injectable()
export class ClaudeSdkGenerateTextService {
  execute(prompt: string): Promise<string> {
    return runClaudeSdkText(prompt);
  }
}
