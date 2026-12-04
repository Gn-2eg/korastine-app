/* Deployment configuration for KORASTINE COMMAND CENTER.
 *
 * Nothing here enables an administrative action. `capabilities` is empty by
 * design and is replaced at runtime only by the server's admin session
 * endpoint (GET /api/admin/session). A capability that is not granted by the
 * server stays false, and every mutating call in api.js refuses to run.
 *
 * apiBase: "" means "no admin API is configured" - the UI stays in its
 * not-connected state and makes no network calls at all. Set it to the admin
 * API origin (for example "https://admin.korastine.de5.net") once the server
 * side is secured and reachable.
 */
export default {
  apiBase: "https://snzbpzsuezieumkgjhyq.supabase.co",
  publishableKey: "sb_publishable_9W9Mm5Ga54eypkfv2_Lwrg_8dYUrDt5",
  apiPrefix: "/functions/v1/admin-read",
  requestTimeoutMs: 6000,
  capabilities: {},
  build: {
    channel: "read-only QA",
    label: "admin-ui v1"
  }
};
