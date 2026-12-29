import { Injectable } from '@nestjs/common';
import { extractJson } from '../../extract-json.util';
import { chatGptClient, chatGptTextModel } from '../chatgpt.client';

@Injectable()
export class ChatGptGenerateJsonService {
  async execute<T>(prompt: string): Promise<T> {
    const res = await chatGptClient().chat.completions.create({
      model: chatGptTextModel(),
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'user',
          content: `${prompt}\n\nReturn the response strictly as a valid JSON object.`,
        },
      ],
    });

    return JSON.parse(extractJson(res.choices[0]?.message.content ?? '')) as T;
  }
}
