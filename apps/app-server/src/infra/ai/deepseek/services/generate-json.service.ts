import { Injectable } from '@nestjs/common';
import { extractJson } from '../../extract-json.util';
import { deepseekClient, deepseekTextModel } from '../deepseek.client';

@Injectable()
export class DeepseekGenerateJsonService {
  async execute<T>(prompt: string): Promise<T> {
    const res = await deepseekClient().chat.completions.create({
      model: deepseekTextModel(),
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
