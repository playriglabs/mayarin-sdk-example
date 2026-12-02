import { isMayarinApiError, validationIssues } from "@mayarin/sdk";
import { match, P } from "@repo/core/fp";

/** Network-level cause behind a NETWORK_ERROR (ECONNRESET, timeout, DNS), for logs. */
const causeOf = (err: Error) =>
  err.cause ? ` (${(err.cause as { code?: string }).code ?? String(err.cause)})` : "";

/** What went wrong, in one log line: field-level validation issues when the API gave them. */
export const describeError = (err: unknown): string =>
  match(err)
    .when(isMayarinApiError, (e) => {
      const issues = validationIssues(e);
      return issues.length
        ? issues.map((i) => `${i.path}: ${i.message}`).join("; ")
        : `${e.code} ${e.message}${causeOf(e)}`;
    })
    .with(P.instanceOf(Error), (e) => e.message + causeOf(e))
    .otherwise(String);

/** HTTP status of an API error, if it is one. */
export const apiStatus = (err: unknown): number | undefined => (isMayarinApiError(err) ? err.status : undefined);
