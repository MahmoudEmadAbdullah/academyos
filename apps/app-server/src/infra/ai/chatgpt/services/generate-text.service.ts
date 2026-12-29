import { Injectable } from '@nestjs/common';
import { chatGptClient, chatGptTextModel } from '../chatgpt.client';

@Injectable()
export class ChatGptGenerateTextService {
  async execute(prompt: string): Promise<string> {
    const res = await chatGptClient().chat.completions.create({
      model: chatGptTextModel(),
      messages: [{ role: 'user', content: prompt }],
    });

    return res.choices[0]?.message.content ?? '';
  }
}
