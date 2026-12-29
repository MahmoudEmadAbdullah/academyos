import type { ToolDefinition } from '../../shared/tool.types';
import { clientAction } from '../../shared/client-action';

export const refreshTool: ToolDefinition = {
  isClientAction: true,
  schema: {
    type: 'function',
    function: {
      name: 'refresh',
      description:
        'يحدّث بيانات الصفحة المفتوحة عند المستخدم. نادِها مباشرة بعد أداة كتابة نجحت، وبس لو سياق الصفحة بيقول إنه واقف على شاشة الحاجة اللي اتغيّرت (مثلًا قبلت طلب وهو على صفحة المبيعات).',
      parameters: {
        type: 'object',
        properties: {},
        additionalProperties: false,
      },
    },
  },
  handler: async () =>
    clientAction(
      { name: 'refresh', args: {}, label: 'تحديث الصفحة' },
      { ok: true },
    ),
};
