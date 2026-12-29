export interface TranslatableCategory {
  name: string;
  shortName?: string | null;
  description?: string | null;
}

export function translateCategory<T extends TranslatableCategory>(target: T, get: (path: string) => string | undefined): T {
  const original = target.name;
  const name = get('name');
  if (name) target.name = name;
  const shortName = get('shortName');
  if (shortName && target.shortName) target.shortName = shortName;
  else if (name && target.shortName === original) target.shortName = name;
  const description = get('description');
  if (description && target.description) target.description = description;
  return target;
}
