import { BadRequestException, Injectable } from '@nestjs/common';
import { ThemeVersionDocument } from '../../themes/schemas/theme-version.schema';
import { CATEGORY_LIMITS, INSTRUCTOR_LIMITS } from '@academyos/constants';

interface FieldSchema {
  type?: string;
  required?: boolean;
  options?: unknown[];
  default?: unknown;
  label?: string;
  max?: number;
}

const DEFAULT_COURSES_MAX = 24;
const OBJECT_ID = /^[0-9a-f]{24}$/i;
const MENU_HANDLE = /^[a-z][a-z0-9-]{1,39}$/;

const MEDIA_PREFIX = 'media://';

const MAX_PICKED_OFFERS = 12;

const ASSET_PREFIX = 'asset://';

@Injectable()
export class ValidateWidgetSettingsService {
  section(
    version: ThemeVersionDocument,
    widgetKey: string,
    settings: Record<string, unknown> = {},
  ): Record<string, unknown> {
    const widget = version.widgetCatalog.find((item) => item.key === widgetKey);
    if (!widget) throw new BadRequestException(`القالب لا يدعم widget اسمه "${widgetKey}"`);

    return this.validate(settings, widget.settingsSchema as Record<string, FieldSchema>, widgetKey);
  }

  block(
    version: ThemeVersionDocument,
    widgetKey: string,
    blockType: string,
    settings: Record<string, unknown> = {},
  ): Record<string, unknown> {
    const widget = version.widgetCatalog.find((item) => item.key === widgetKey);
    if (!widget) throw new BadRequestException(`القالب لا يدعم widget اسمه "${widgetKey}"`);

    const blockSchemas = (widget.blockSchemas ?? {}) as Record<string, { settingsSchema?: Record<string, FieldSchema> }>;
    const blockSchema = blockSchemas[blockType];
    if (!blockSchema) throw new BadRequestException(`الـ widget "${widgetKey}" لا يدعم بلوك "${blockType}"`);

    return this.validate(settings, blockSchema.settingsSchema ?? {}, `${widgetKey}.${blockType}`);
  }

  skeletonSection(version: ThemeVersionDocument, widgetKey: string): Record<string, unknown> {
    const widget = version.widgetCatalog.find((item) => item.key === widgetKey);
    if (!widget) throw new BadRequestException(`القالب لا يدعم widget اسمه "${widgetKey}"`);

    return this.skeleton(widget.settingsSchema as Record<string, FieldSchema>);
  }

  skeletonBlock(
    version: ThemeVersionDocument,
    widgetKey: string,
    blockType: string,
  ): Record<string, unknown> {
    const widget = version.widgetCatalog.find((item) => item.key === widgetKey);
    if (!widget) throw new BadRequestException(`القالب لا يدعم widget اسمه "${widgetKey}"`);

    const blockSchemas = (widget.blockSchemas ?? {}) as Record<
      string,
      { settingsSchema?: Record<string, FieldSchema> }
    >;
    const blockSchema = blockSchemas[blockType];
    if (!blockSchema) throw new BadRequestException(`الـ widget "${widgetKey}" لا يدعم بلوك "${blockType}"`);

    return this.skeleton(blockSchema.settingsSchema ?? {});
  }

  private skeleton(schema: Record<string, FieldSchema>): Record<string, unknown> {
    const result: Record<string, unknown> = {};

    for (const [key, field] of Object.entries(schema)) {
      if (field.default !== undefined) {
        result[key] = field.default;
        continue;
      }
      if (!field.required) continue;

      const placeholder = this.placeholder(key, field);
      if (placeholder !== undefined) result[key] = placeholder;
    }

    return result;
  }

  private placeholder(key: string, field: FieldSchema): unknown {
    switch (field.type) {
      case 'number':
        return 0;
      case 'boolean':
      case 'payment-methods':
      case 'plans':
      case 'schedule':
        return false;
      case 'select':
        return field.options?.[0];
      case 'url':
        return '#';
      case 'color':
        return '#000000';
      case 'media':
        return undefined;
      case 'courses':
      case 'offers':
      case 'blog-posts':
      case 'instructors':
      case 'categories':
        return [];
      case 'menu':
      case 'blog-category':
      case 'course-category':
        return undefined;
      default:
        return field.label ?? key;
    }
  }

  private validate(
    settings: Record<string, unknown>,
    schema: Record<string, FieldSchema>,
    context: string,
  ): Record<string, unknown> {
    const unknownKeys = Object.keys(settings).filter((key) => !(key in schema));
    if (unknownKeys.length) {
      throw new BadRequestException(`حقول غير معروفة في "${context}": ${unknownKeys.join(', ')}`);
    }

    const result: Record<string, unknown> = {};

    for (const [key, field] of Object.entries(schema)) {
      const raw = settings[key];
      const value = raw === undefined || raw === '' ? field.default : raw;

      if (value === undefined || value === null) {
        if (field.required) throw new BadRequestException(`الحقل "${key}" مطلوب في "${context}"`);
        continue;
      }

      this.assertType(key, value, field, context);
      result[key] = value;
    }

    return result;
  }

  private assertType(key: string, value: unknown, field: FieldSchema, context: string): void {
    const fail = (reason: string) => {
      throw new BadRequestException(`الحقل "${key}" في "${context}" ${reason}`);
    };

    switch (field.type) {
      case 'number':
        if (typeof value !== 'number' || Number.isNaN(value)) fail('يجب أن يكون رقمًا');
        return;

      case 'boolean':
      case 'payment-methods':
      case 'plans':
      case 'schedule':
        if (typeof value !== 'boolean') fail('يجب أن يكون true أو false');
        return;

      case 'select':
        if (!field.options?.includes(value)) {
          fail(`يجب أن يكون واحدًا من: ${(field.options ?? []).join(' · ')}`);
        }
        return;

      case 'media': {
        const ok =
          typeof value === 'string' &&
          (value.startsWith(MEDIA_PREFIX) || value.startsWith(ASSET_PREFIX));

        if (!ok) {
          fail(`يجب أن يكون ${MEDIA_PREFIX}<scid> أو ${ASSET_PREFIX}<اسم>`);
        }
        return;
      }

      case 'url':
        if (typeof value !== 'string') fail('يجب أن يكون نصًّا');
        else if (!/^(https?:\/\/|\/|#|mailto:|tel:)/.test(value)) fail('يجب أن يكون رابطًا صالحًا');
        return;

      case 'color':
        if (typeof value !== 'string' || !/^#[0-9a-f]{3,8}$|^(rgb|hsl)a?\(/i.test(value)) {
          fail('يجب أن يكون لونًا صالحًا');
        }
        return;
      case 'courses': {
        const max = field.max ?? DEFAULT_COURSES_MAX;
        if (!Array.isArray(value) || value.some((id) => typeof id !== 'string' || !OBJECT_ID.test(id))) {
          fail('يجب أن يكون قائمة كورسات');
        } else if (value.length > max) {
          fail(`${max} كورس بحدّ أقصى`);
        }
        return;
      }
      case 'offers':
        if (!Array.isArray(value) || value.some((id) => typeof id !== 'string' || !OBJECT_ID.test(id))) {
          fail('يجب أن يكون قائمة باقات');
        } else if (value.length > MAX_PICKED_OFFERS) {
          fail(`${MAX_PICKED_OFFERS} باقة بحدّ أقصى`);
        }
        return;

      case 'blog-posts':
        if (!Array.isArray(value) || value.some((id) => typeof id !== 'string' || !OBJECT_ID.test(id))) {
          fail('يجب أن يكون قائمة مقالات');
        } else if (value.length > (field.max ?? 12)) {
          fail(`${field.max ?? 12} مقالة بحدّ أقصى`);
        }
        return;
      case 'blog-category':
        if (typeof value !== 'string' || !OBJECT_ID.test(value)) fail('يجب أن يكون قسمًا من المدوّنة');
        return;

      case 'instructors': {
        const max = field.max ?? INSTRUCTOR_LIMITS.picked;
        if (!Array.isArray(value) || value.some((id) => typeof id !== 'string' || !OBJECT_ID.test(id))) {
          fail('يجب أن يكون قائمة مدرّسين');
        } else if (value.length > max) {
          fail(`${max} مدرّسًا بحدّ أقصى`);
        }
        return;
      }

      case 'categories': {
        const max = field.max ?? CATEGORY_LIMITS.perPlatform;
        if (!Array.isArray(value) || value.some((id) => typeof id !== 'string' || !OBJECT_ID.test(id))) {
          fail('يجب أن يكون قائمة تصنيفات');
        } else if (value.length > max) {
          fail(`${max} تصنيفًا بحدّ أقصى`);
        }
        return;
      }
      case 'course-category':
        if (typeof value !== 'string' || !OBJECT_ID.test(value)) fail('يجب أن يكون تصنيفًا من تصنيفات الكورسات');
        return;

      case 'menu':
        if (typeof value !== 'string' || !MENU_HANDLE.test(value)) fail('يجب أن يكون قائمة');
        return;

      default:
        if (typeof value !== 'string') fail('يجب أن يكون نصًّا');
    }
  }
}
