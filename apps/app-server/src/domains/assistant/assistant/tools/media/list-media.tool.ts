import type { ToolDefinition } from '../../shared/tool.types';
import { toolFailure } from '../../shared/tool-error';
import { PAGE_PARAMS, id, pageOf, text, toMB } from '../tool.helpers';
import { MediaKind, PlatformAction } from '@academyos/enums';

export const listMediaTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_MEDIA_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listMedia',
      description:
        'يعرض ملفات مكتبة الوسائط — الأحدث أولًا — باسمها ونوعها وحجمها ومدّتها. بيفلتر بالنوع وبيبحث بالاسم. للقراءة بس: الرفع والحذف من صفحة الوسائط.',
      parameters: {
        type: 'object',
        properties: {
          kind: {
            type: 'string',
            enum: Object.values(MediaKind),
            description: 'image · video · document · audio',
          },
          search: { type: 'string', description: 'بحث في اسم الملف أو عنوانه' },
          ...PAGE_PARAMS,
        },
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    try {
      const result = await ctx.services.findPlatformMedia.execute(
        ctx.platformId,
        {
          ...pageOf(args),
          search: text(args.search),
          kind: Object.values(MediaKind).includes(args.kind)
            ? args.kind
            : undefined,
        },
      );
      return {
        items: result.data.map((media) => ({
          id: id(media._id),
          file: media.file,
          title: media.title ?? undefined,
          kind: media.kind,
          sizeMB: toMB(media.sizeInBytes),
          durationSec: media.durationSec ?? undefined,
          createdAt: media.createdAt,
        })),
        pagination: result.pagination,
      };
    } catch (error) {
      return toolFailure('list_media_failed', error);
    }
  },
};
