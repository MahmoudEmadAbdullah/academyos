import { Injectable, Logger } from '@nestjs/common';
import { AiFactory } from './ai.factory';
import { AiProviderType } from './ai.types';
import { chatGptClient } from './chatgpt/chatgpt.client';

export type TtsVoice =
  | 'alloy'
  | 'ash'
  | 'ballad'
  | 'coral'
  | 'echo'
  | 'fable'
  | 'onyx'
  | 'nova'
  | 'sage'
  | 'shimmer'
  | 'verse';

export type TtsModel = 'tts-1' | 'tts-1-hd' | 'gpt-4o-mini-tts';

const DEFAULT_ARABIC_INSTRUCTIONS = [
  'تحدث بالعربية الفصحى الحديثة بصوت واضح وطبيعي.',
  'نبرة هادئة ومتزنة، كأنك معلّم يشرح لطالب.',
  'تجنّب النبرة الميكانيكية أو الحماسية المبالغ فيها.',
  'تكلّم بسرعة معتدلة مع نَفَس طبيعي بين الجمل.',
].join(' ');

type Request = { prompt: string; provider?: AiProviderType };

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private readonly aiFactory: AiFactory) {}

  generateText({
    prompt,
    provider = AiProviderType.CHATGPT,
  }: Request): Promise<string> {
    return this.aiFactory.getProvider(provider).generateText(prompt);
  }

  generateJson<T>({
    prompt,
    provider = AiProviderType.CHATGPT,
  }: Request): Promise<T> {
    return this.aiFactory.getProvider(provider).generateJson<T>(prompt);
  }

  streamText({
    prompt,
    provider = AiProviderType.CHATGPT,
  }: Request): AsyncIterable<string> {
    return this.aiFactory.getProvider(provider).streamText(prompt);
  }

  async generateSpeech(
    text: string,
    options: { voice?: TtsVoice; model?: TtsModel; instructions?: string } = {},
  ): Promise<Buffer | null> {
    if (!text?.trim()) return null;
    const model = options.model ?? 'gpt-4o-mini-tts';
    const voice = options.voice ?? 'ash';
    const client = chatGptClient();

    try {
      const response = await client.audio.speech.create({
        model,
        voice,
        input: text,
        response_format: 'mp3',
        ...(model === 'gpt-4o-mini-tts'
          ? {
              instructions: options.instructions ?? DEFAULT_ARABIC_INSTRUCTIONS,
            }
          : {}),
      });
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      this.logger.error(
        `OpenAI TTS failed (model=${model}, voice=${voice}): ${(error as Error)?.message}`,
      );
      if (model === 'tts-1-hd') return null;

      try {
        const response = await client.audio.speech.create({
          model: 'tts-1-hd',
          voice,
          input: text,
          response_format: 'mp3',
        });
        return Buffer.from(await response.arrayBuffer());
      } catch (fallbackError) {
        this.logger.error(
          `TTS fallback also failed: ${(fallbackError as Error)?.message}`,
        );
        return null;
      }
    }
  }
}
