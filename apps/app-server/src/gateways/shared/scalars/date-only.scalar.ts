import { GraphQLError, GraphQLScalarType, Kind } from 'graphql';

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DMY_DATE = /^(\d{2})-(\d{2})-(\d{4})$/;

const FORMAT_HINT = 'YYYY-MM-DD أو DD-MM-YYYY (مثال: 2001-05-19 أو 19-05-2001)';

function toIsoDate(value: string): string | null {
  if (ISO_DATE.test(value)) return value;

  const dmy = DMY_DATE.exec(value);
  if (dmy) return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;

  return null;
}

function parse(value: unknown): Date {
  const iso = typeof value === 'string' ? toIsoDate(value) : null;

  if (!iso) {
    throw new GraphQLError(
      `DateOnly لازم يكون بصيغة ${FORMAT_HINT}${typeof value === 'string' ? ` — الوارد: "${value}"` : ''}`,
      { extensions: { code: 'BAD_USER_INPUT' } },
    );
  }

  const date = new Date(`${iso}T00:00:00.000Z`);
  if (isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== iso) {
    throw new GraphQLError(`تاريخ غير صالح: "${value}"`, {
      extensions: { code: 'BAD_USER_INPUT' },
    });
  }

  return date;
}

export const DateOnlyScalar = new GraphQLScalarType<Date, string>({
  name: 'DateOnly',
  description: 'تاريخ بدون وقت — بيقبل YYYY-MM-DD أو DD-MM-YYYY، وبيرجّع YYYY-MM-DD',
  parseValue: parse,
  parseLiteral: (ast) =>
    ast.kind === Kind.STRING
      ? parse(ast.value)
      : (() => {
          throw new GraphQLError(`DateOnly لازم يكون string بصيغة ${FORMAT_HINT}`, {
            extensions: { code: 'BAD_USER_INPUT' },
          });
        })(),
  serialize: (value) => {
    const date = value instanceof Date ? value : new Date(value as string);
    return date.toISOString().slice(0, 10);
  },
});
