import type { ChatCompletionTool } from 'openai/resources/chat/completions';

export const META_TOOL_NAMES = {
  searchTools: 'searchTools',
  executeTool: 'executeTool',
  getFormat: 'getFormat',
} as const;

export const META_TOOL_SCHEMAS: ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: META_TOOL_NAMES.searchTools,
      description:
        'دوّر على أنسب أداة لتنفيذ طلب المستخدم — بترجّع أقرب النتايج بوصف كل واحدة. نادِها أول حاجة لما تحتاج بيانات حقيقية. رخيصة: تقدر تناديها أكتر من مرّة بصيغة مختلفة لو مالقيتش اللي بتدوّر عليه.',
      parameters: {
        type: 'object',
        properties: {
          query: {
            type: 'string',
            description:
              'وصف طبيعي للعملية (مثلًا «الطلبات المستنية مراجعة»، «وقّف طالب»، «كود انضمام جديد»).',
          },
          topK: {
            type: 'number',
            description: 'عدد النتايج (افتراضي 5، الأقصى 10).',
          },
        },
        required: ['query'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: META_TOOL_NAMES.executeTool,
      description:
        'نفّذ أداة من اللي رجعت من searchTools. ابعت الـname بنفس الكتابة والـparams بنفس الشكل المطلوب. لو الوسائط غلط هيرجع خطأ بكوده — صحّح ونادِ تاني.',
      parameters: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description: 'اسم الأداة كما رجع من searchTools.',
          },
          params: {
            type: 'object',
            description: 'وسائط الأداة. سيبه فاضي لو مابتاخدش وسائط.',
            additionalProperties: true,
          },
        },
        required: ['name'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: META_TOOL_NAMES.getFormat,
      description:
        'هات عقد أو شكل من السجلّ: عقد الكتابة (لازم قبل أي أداة بتغيّر حاجة) وأشكال البلوكات (courses/students/orders/action_confirm/...). مش عارف الاسم؟ نادِها بـ name="index" تجيب القايمة كلها.',
      parameters: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description: 'اسم الـformat، أو "index" للقايمة الكاملة.',
          },
        },
        required: ['name'],
        additionalProperties: false,
      },
    },
  },
];
