import { Injectable } from '@nestjs/common';
import { deepseekClient, deepseekTextModel } from '../deepseek.client';

@Injectable()
export class DeepseekGenerateTextService {
  async execute(prompt: string): Promise<string> {
    const res = await deepseekClient().chat.completions.create({
      model: deepseekTextModel(),
      messages: [{ role: 'user', content: prompt }],
    });

    return res.choices[0]?.message.content ?? '';
  }
}
