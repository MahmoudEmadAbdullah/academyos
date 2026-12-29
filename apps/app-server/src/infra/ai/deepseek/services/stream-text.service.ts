import { Injectable } from '@nestjs/common';
import { deepseekClient, deepseekTextModel } from '../deepseek.client';

@Injectable()
export class DeepseekStreamTextService {
  async *execute(prompt: string): AsyncIterable<string> {
    const stream = await deepseekClient().chat.completions.create({
      model: deepseekTextModel(),
      stream: true,
      messages: [{ role: 'user', content: prompt }],
    });

    for await (const chunk of stream) {
      const content = chunk.choices?.[0]?.delta?.content;
      if (content) yield content;
    }
  }
}
