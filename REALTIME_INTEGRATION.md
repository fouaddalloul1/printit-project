# Print It — local chat and realtime integration

The server is authoritative: chat reads and sends use REST, and Socket.IO sends invalidation signals only. The client never emits chat messages or chooses rooms. The local backend must contain `feat/realtime-chat` (or its merged equivalent) and have all migrations applied, including `1795824010000`.

## Local development

Use Node compatible with the project's existing dependencies (Node 24.22.1 is suitable for the existing toolchain). Install using `npm ci` and then run `npm run dev`. These new dependencies are included in `package.json` and `package-lock.json`; verify the lockfile with an online `npm ci` before merging.

Create/update `.env.local` (do not commit it):

```dotenv
VITE_API_URL=/api/v1
VITE_PROXY_TARGET=http://localhost:3003
VITE_USE_MOCK_API=false
VITE_NOTIFICATION_SCOPE=all
VITE_CUSTOM_REQUEST_CHAT=true
VITE_REALTIME_ENABLED=true
```

All new feature flags default to off. Chat can be enabled without realtime. Leave the existing notification scope/hosting configuration unchanged for the older hosted backend. Restart Vite after editing environment values. No JWT or socket client authentication payload is used.

Backend `.env` (add to existing valid configuration):

```dotenv
REALTIME_ENABLED=true
REALTIME_ALLOWED_ORIGINS=http://localhost:3001,http://localhost:3002
```

Run `npm run migration:run` against the intended local database, then `npm run start:dev`. Use the backend's documented local session/CORS/storage configuration. Both frontend origins must be allowed. Do not mix `127.0.0.1` and `localhost` or expose demo credentials. Use separate browser profiles (or one normal window and one private window) for customer and admin, since localhost cookies are not port-scoped.

## Confirmed local proxy correction

Local integration testing reported by the frontend team confirmed both Socket.IO connections work after setting `changeOrigin: false` specifically on `/socket.io`, with `ws: true` and the existing target. Do not copy the REST proxy's `changeOrigin: true` into the socket proxy. `/api`, `/media`, authentication, transport configuration and origin validation are unchanged. Restart Vite after changing its configuration. Hosted compatibility remains unverified.

## Behavior

- One socket connection per verified app session; `/socket.io`, namespace `/`, existing cookies, both HTTP polling and WS through the dev proxy.
- `notifications.changed`: REST inbox/count invalidation and refresh of active customer workflow data; reconnect refreshes REST. The dashboard has no separate inbox UI.
- `chat.changed`: validate the request UUID and invalidate its chat query and request details. Refresh chat on reconnect and when a tab regains focus.
- Notification fallback 45 seconds; slower 120-second reconciliation when connected because events are best effort. Open chat fallback 10 seconds, slower 45-second reconciliation when connected.
- Newest-first pages (20) are deduplicated and sorted chronologically, including ID tie-break. Older messages can be loaded explicitly. REST sends keep the same UUID and trimmed text for retries. Draft/retry state is held in memory per account/request across route changes, cleared on logout/account change, and is not retained after browser reload.
- Rejected threads stay readable. No new sends; an already-attempted message may be retried using its original envelope, consistent with the server's identical retry rule. The backend decides final validity.
- `NEEDS_INFO` can resume review only when explicitly enabled in the admin app. No admin edit of customer-owned data.

The resubmit form reuses `OrderImageUploader` and counts retained attachments plus draft files (1–5 total). The original creation screen retains its 5 MiB limit; resubmission retains its existing 10 MiB contract limit. Existing attachments remain protected previews; removal/undo and multipart `removeAttachmentIds` are unchanged.

## Acceptance checks (re-run on this revision)

1. Run `npm run typecheck`, `npm run build`, `npm run lint`, `npm test`.
2. In separate browser profiles, log in with verified customer/admin accounts. Open the same custom request on both sides. Check Socket.IO transport and cookies in Network; do not share cookies/tokens.
3. Send both ways. Confirm REST POST 201 and that the other view refetches only the relevant chat on the event. Refresh the browser to confirm persistence.
4. Disable realtime and restart frontend; verify chat still sends and refreshes through REST. Restore connectivity and confirm missed messages are recovered.
5. Load older pages with >20 messages; check order, duplicate handling, and scroll position. Simulate a dropped POST response with a controlled local test; retry and confirm same clientMessageId and exactly one DB message.
6. Reject a request; verify GET works and new sends are blocked. Test resuming review from NEEDS_INFO and customer resubmission (including attachment changes) in separate requests. Check drag/drop and click selection, removal/undo, combined 1–5 image limit, failed resubmit retaining values, and read-only quote quantity matching the latest request.
7. Verify every customer order/custom request status has a View details action, null customer names render safely, and no admin-only cost reaches customer UI.
8. Log out and switch accounts; confirm sockets close, chat cache/drafts clear, no cross-account data. Test expired session and both transport paths.

No Render compatibility is claimed. Keep Netlify/Vercel files unchanged, and do not enable new feature flags on hosted environments until the backend release, cookies, proxy, and origin configuration have been tested. Analytics requirements are unchanged.
