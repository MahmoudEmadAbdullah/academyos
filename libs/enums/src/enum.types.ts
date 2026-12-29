// GraphQL exposes enum member names; the database stores enum values.
export type EnumKey<E> = Extract<keyof E, string>;
export type EnumValue<E> = `${Extract<E[keyof E], string>}`;
