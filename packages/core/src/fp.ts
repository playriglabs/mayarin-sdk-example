/**
 * Functional toolkit for the whole repo. Import from here, not from the libraries,
 * so every package speaks the same dialect:
 *  - ts-belt: `pipe`/`flow`, `A` (arrays), `D` (records), `O` (Option = `T | undefined`),
 *    `R` (Result), `S` (strings), `N` (numbers).
 *  - ts-pattern: `match` for exhaustive branching instead of `if` / `switch` chains.
 */
import { A, B, D, F, G, N, O, R, S, flow, pipe } from "@mobily/ts-belt";
import type { Option, Result } from "@mobily/ts-belt";
import { P, isMatching, match } from "ts-pattern";

export { A, B, D, F, G, N, O, R, S, P, flow, isMatching, match, pipe };
export type { Option, Result };

/**
 * Run a promise-returning function and capture a throw as `R.Error` instead of an exception.
 * ts-belt Results hold non-nullable values; for a `void` call return something, e.g. `.then(() => true)`.
 */
export const tryAsync = async <T extends {}>(fn: () => Promise<T>): Promise<Result<T, unknown>> => {
  try {
    return R.Ok(await fn());
  } catch (err) {
    return R.Error<unknown>(err ?? "unknown error");
  }
};

/** `R.Ok(value)` when the predicate holds, `R.Error(message)` otherwise. */
export const ensure =
  <T extends {}>(predicate: (value: T) => boolean, message: string) =>
  (value: T): Result<T, string> =>
    predicate(value) ? R.Ok(value) : R.Error(message);

/** Collect a record of Results into a Result of a record; the first error wins. */
export const sequence = <T extends Record<string, {}>>(fields: {
  [K in keyof T]: Result<T[K], string>;
}): Result<T, string> => {
  const out = {} as T;
  for (const key of Object.keys(fields) as (keyof T)[]) {
    const field = fields[key];
    if (R.isError(field)) return field;
    out[key] = field._0 as T[typeof key];
  }
  return R.Ok(out);
};

/** Error side of a Result, for logging and responses. */
export const errorOf = <E>(result: Result<unknown, E>): E | undefined => (R.isError(result) ? result._0 : undefined);
