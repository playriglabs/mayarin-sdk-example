import { openCheckout } from "@mayarin/sdk/embed";
import { match } from "@repo/core/fp";
import { request } from "./api";

/** How the buyer pays: our own deposit UI, Mayarin checkout in a modal, or in a new tab. */
export type CheckoutMode = "headless" | "modal" | "tab";

type Created = { orderId: string; url?: string; mock: boolean };

/**
 * Create the order on our backend and hand the buyer to the chosen payment UI.
 * Call it straight from a click handler: tab mode opens its window synchronously so
 * popup blockers allow it. The webhook confirms payment server-side; the modal
 * callbacks only move the UI along.
 */
export async function startCheckout(mode: CheckoutMode, payload: Record<string, unknown>): Promise<void> {
  const tab = mode === "tab" ? window.open("about:blank", "_blank") : null;
  try {
    const data = await request<Created>("/api/checkout", {
      method: "POST",
      json: { ...payload, mode: mode === "headless" ? "headless" : "hosted" },
    });
    const orderUrl = `/order/${data.orderId}`;
    match({ mode, data })
      .with({ mode: "headless" }, () => {
        window.location.href = `/pay/${data.orderId}`;
      })
      .with({ data: { mock: true } }, () => {
        tab?.close();
        window.location.href = data.url!; // simulated payment page, no embed protocol
      })
      .with({ mode: "modal" }, () => {
        const go = () => (window.location.href = orderUrl);
        openCheckout(new URL(data.url!, window.location.href).href, { onSuccess: go, onFailed: go, onClose: go });
      })
      .with({ mode: "tab" }, () => {
        if (tab) tab.location.href = data.url!;
        else window.open(data.url!, "_blank"); // blocked earlier: best effort
        window.location.href = orderUrl;
      })
      .exhaustive();
  } catch (e) {
    tab?.close();
    throw e;
  }
}
