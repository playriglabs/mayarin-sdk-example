import { O, R, S, pipe, type Result } from "./fp";

/** Request bodies arrive as `unknown`; read one field as a trimmed string. */
export const str = (body: unknown, key: string): string =>
  pipe(
    O.fromNullable((body as Record<string, unknown> | null | undefined)?.[key]),
    O.map(String),
    O.map(S.trim),
    O.getWithDefault<string>(""),
  );

/** Read one field as an integer, `undefined` when absent or not a whole number. */
export const int = (body: unknown, key: string): number | undefined =>
  pipe(str(body, key), (s) => (/^\d+$/.test(s) ? Number(s) : undefined));

export const matches =
  (rule: RegExp, message: string) =>
  (value: string): Result<string, string> =>
    rule.test(value) ? R.Ok(value) : R.Error(message);

export const oneOf =
  <T extends string>(options: readonly T[], message: string) =>
  (value: string): Result<T, string> =>
    (options as readonly string[]).includes(value) ? R.Ok(value as T) : R.Error(message);

export const between =
  (min: number, max: number, message: string) =>
  (value: number | undefined): Result<number, string> =>
    value !== undefined && value >= min && value <= max ? R.Ok(value) : R.Error(message);

/** Optional free text, cut to `max` characters (Mayarin metadata is a small string map). */
export const optionalText = (value: string, max: number): Result<string, string> => R.Ok(value.slice(0, max));
