import type { ToolDefinition } from '../../shared/tool.types';
import { toolFailure } from '../../shared/tool-error';
import { id } from '../tool.helpers';
import { PlatformAction } from '@academyos/enums';

interface Versioned {
  version?: number;
  semver?: string;
}

export const listThemesTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_THEME_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listThemes',
      description:
        'يعرض نسخ القوالب المثبّتة في مكتبة المنصّة: اسم النسخة، قالبها، إصدارها، وأنهي واحدة منشورة للزوّار (واحدة بس). لو فيه إصدار أحدث من القالب بيظهر في latestVersion. النشر والترقية والتخصيص من صفحة القوالب — مفيش أدوات ليهم.',
      parameters: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
    },
  },
  handler: async (_args, ctx) => {
    try {
      const themes = await ctx.services.listPlatformThemes.execute(
        ctx.platformId,
      );
      return {
        themes: themes.map((installed) => {
          const theme = installed.theme as unknown as {
            name?: string;
            latestVersion?: Versioned;
          } | null;
          const current = installed.themeVersion as unknown as Versioned | null;
          const latest = theme?.latestVersion;
          const hasUpdate = (latest?.version ?? 0) > (current?.version ?? 0);
          return {
            id: id(installed._id),
            name: installed.name,
            themeName: theme?.name,
            version: current?.semver,
            latestVersion: hasUpdate ? latest?.semver : undefined,
            live: installed.isActive,
            createdAt: installed.createdAt,
          };
        }),
      };
    } catch (error) {
      return toolFailure('list_themes_failed', error);
    }
  },
};
