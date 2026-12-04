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
  apiBase: "",
  apiPrefix: "/api/admin",
  requestTimeoutMs: 6000,
  capabilities: {},
  build: {
    channel: "preview",
    label: "admin-ui v1"
  }
};
