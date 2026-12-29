export type Widen<T> = T extends string
  ? string
  : T extends (...args: infer A) => infer R
    ? (...args: A) => Widen<R>
    : T extends readonly (infer U)[]
      ? Widen<U>[]
      : T extends object
        ? { [K in keyof T]: Widen<T[K]> }
        : T;

export function defineMessages<T extends object>(messages: { ar: T; en: NoInfer<Widen<T>> }): { ar: Widen<T>; en: Widen<T> } {
  return messages as { ar: Widen<T>; en: Widen<T> };
}
