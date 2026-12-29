import { Injectable } from '@nestjs/common';
import { chatGptClient, chatGptTextModel } from '../chatgpt.client';

@Injectable()
export class ChatGptStreamTextService {
  async *execute(prompt: string): AsyncIterable<string> {
    const stream = await chatGptClient().chat.completions.create({
      model: chatGptTextModel(),
      stream: true,
      messages: [{ role: 'user', content: prompt }],
    });

    for await (const chunk of stream) {
      const content = chunk.choices?.[0]?.delta?.content;
      if (content) yield content;
    }
  }
}
