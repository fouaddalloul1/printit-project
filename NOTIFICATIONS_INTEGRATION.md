# Notifications integration — expanded v1.4 contract

The existing bell uses the authenticated `apiClient`, session cookie and session-bound CSRF. The bell uses REST for inbox data and accepts refresh signals from the optional Socket.IO connection.

## Release switch (consistent scope)

- Default / hosted release before backend migration: leave `VITE_NOTIFICATION_SCOPE` unset (or `legacy`). All four operations omit `scope`.
- Confirmed expanded local backend: set `VITE_NOTIFICATION_SCOPE=all` in `.env.local`, restart Vite. All four operations append `scope=all`; no independent per-endpoint fallback.
- After hosted migration and all four endpoints are verified, set `VITE_NOTIFICATION_SCOPE=all` in the relevant frontend build environment and rebuild. This is a public build setting, not a credential. Rollback by unsetting it and rebuilding. A rejected request in all mode surfaces an error instead of silently switching the inbox scope.

| Method | Path (expanded mode) |
|---|---|
| GET | `/api/v1/notifications?page=1&limit=20&scope=all` |
| GET | `/api/v1/notifications/unread-count?scope=all` |
| PATCH | `/api/v1/notifications/:id/read?scope=all` |
| PATCH | `/api/v1/notifications/read-all?scope=all` |

PATCH requests have no body. Never supply user id to the backend; the session defines the recipient. The frontend cache is keyed by user, scope and page. Existing logout cache cleanup is retained, read queries accept cancellation, and notification mutations are guarded and cancelled on account changes. Mock data is isolated by account and is opt-in only.

The expanded schema defines 14 types; the three extra ids can be absent on legacy responses and all four relationship ids may be null in expanded responses. REQUEST_* and QUOTE_* navigate to `/quote/:customRequestId` (quote API still uses actual `quoteId` from request). ORDER_* and PAYMENT_* navigate to `/track/:orderId`; paymentAttemptId is retained but no attempt-specific route is invented. Unknown types render generically; malformed known targets fall back to `/orders`. Existing Arabic server text remains unchanged. Pagination exposes older inbox pages; unread count uses server-wide scoped count, not the current page. Clicking a notification refreshes the relevant existing detail queries.

## Local HTTP configuration

Use the actual backend listening address (3003 is an example):

```dotenv
VITE_API_URL=/api/v1
VITE_USE_MOCK_API=false
VITE_PROXY_TARGET=http://localhost:3003
VITE_NOTIFICATION_SCOPE=all
```

Customer Vite already proxies `/api` and `/media` on localhost:3002. The Dashboard has analogous configuration on localhost:3001. Existing remote default, Netlify, and Vercel rules remain unchanged. No hardcoded tunnel from OpenAPI is selected automatically. Do not change session/CSRF policy or use JWT. Backend must use its supported local-development cookie settings for HTTP, or provide HTTPS. Use separate browser profiles (or normal + private window) for Customer and Admin: cookies are not isolated by port when both use localhost and the same `sid` name.

## Socket.IO and polling

With `VITE_REALTIME_ENABLED=true`, the Customer app opens one Socket.IO connection for the verified session. Connect, reconnect, and `notifications.changed` invalidate the REST inbox and unread count. Active foreground queries poll every 45 seconds without the socket and every 120 seconds while connected. Window focus also triggers a refresh.

The development proxy uses `changeOrigin: false` and `ws: true` for `/socket.io`. See [realtime integration](REALTIME_INTEGRATION.md) for session and transport checks. The backend owns stored notifications and email delivery.
