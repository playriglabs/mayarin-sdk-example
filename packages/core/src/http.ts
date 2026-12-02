import { O, type Option } from "./fp";

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

export const fail = (error: string, status: number) => json({ error }, status);

export const redirect = (location: string, status = 303) => new Response(null, { status, headers: { location } });

/** Parse a JSON body; a malformed or empty body is `None`, never a throw. */
export const readJson = async (request: Request): Promise<Option<unknown>> =>
  O.fromNullable(await request.json().catch(() => null));

/** Shape every route handler in this repo has, compatible with Astro's `APIRoute`. */
export type Handler = (ctx: { params: Record<string, string | undefined>; request: Request }) => Promise<Response>;
