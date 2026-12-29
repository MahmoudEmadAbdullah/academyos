import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { aiNotConfigured } from '../ai-not-configured';
import { extractJson } from '../extract-json.util';

export interface AiImage {
  id: number;
  mimetype: 'image/png' | 'image/jpeg';
  data: Buffer;
}

export interface AiVisionResult<T> {
  data: T;
  model: string;
  usage: { input: number; output: number } | null;
}

@Injectable()
export class AiVisionService {
  private client: OpenAI | null = null;

  configured(): boolean {
    return Boolean(this.apiKey() && this.model());
  }

  async generateJson<T>(prompt: string, images: AiImage[]): Promise<AiVisionResult<T>> {
    const apiKey = this.apiKey();
    const model = this.model();
    if (!apiKey || !model) aiNotConfigured('vision', 'AI_VISION_API_KEY / AI_VISION_MODEL');

    this.client ??= new OpenAI({ apiKey, baseURL: process.env.AI_VISION_BASE_URL || undefined });

    const content: OpenAI.Chat.Completions.ChatCompletionContentPart[] = [{ type: 'text', text: prompt }];
    for (const image of images) {
      content.push({ type: 'text', text: `id=${image.id}` });
      content.push({ type: 'image_url', image_url: { url: `data:${image.mimetype};base64,${image.data.toString('base64')}`, detail: 'high' } });
    }

    const res = await this.client.chat.completions.create({
      model,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content }],
    });

    return {
      data: JSON.parse(extractJson(res.choices[0]?.message.content ?? '')) as T,
      model,
      usage: res.usage ? { input: res.usage.prompt_tokens, output: res.usage.completion_tokens } : null,
    };
  }

  private apiKey(): string | undefined {
    return process.env.AI_VISION_API_KEY || (process.env.AI_VISION_BASE_URL ? undefined : process.env.OPENAI_API_KEY) || undefined;
  }

  private model(): string | undefined {
    return process.env.AI_VISION_MODEL || (process.env.AI_VISION_BASE_URL ? undefined : process.env.OPENAI_TEXT_MODEL || 'gpt-5-mini');
  }
}
