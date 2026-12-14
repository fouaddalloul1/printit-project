# Print It Customer

Print It is a team project for ordering 3D-printed parts. The Customer app lets people browse ready-made parts, submit photos and measurements for custom printing, review quotes, and track orders. It supports Arabic and English with RTL and LTR layouts.

## Frontend contributions

- Connected catalog prices and category filters to the REST API. Quick add uses an available variant at the displayed starting price.
- Added persistent favorites with optimistic updates and a per-product mutation queue. Refined the single-row desktop navigation and links to account and order details.
- Integrated the paginated notification inbox, unread count, and account-scoped updates.
- Reused the drag-and-drop image uploader for custom-request resubmission, including retaining, removing, and adding attachments.
- Integrated persistent request chat on both frontends. Retries reuse `clientMessageId` so the API can identify the same send attempt.

## Architecture and API integration

React 19, TypeScript, Vite, Tailwind CSS, React Router, TanStack Query, Zustand, Axios, and Vitest. `src/app` handles layout, routing, and providers. `src/features` owns feature UI and API integration. The shared Axios client sends the session cookie and uses a session-bound `X-CSRF-Token` for writes. Vite proxies `/api` and `/media` on the frontend origin during local development.

With realtime enabled, Socket.IO uses `/socket.io` to signal stale data. TanStack Query refetches the affected REST resources. Chat sends go through REST. Foreground polling refreshes data when the socket is unavailable, with slower reconciliation while connected. Sign-out and account changes clear private query state. See [realtime integration](REALTIME_INTEGRATION.md) and [notifications integration](NOTIFICATIONS_INTEGRATION.md).

## Local setup

Use Node.js 24 LTS (verified on 24.22.1), npm, and a compatible Print It API. For local setup, copy `.env.example` to `.env.local`, set the target for your development API, then run:

```sh
npm ci
npm run dev
```

Open `http://localhost:3002`. When running both apps on localhost, use separate browser profiles for Customer and Admin sessions.

| Setting | Local use |
| --- | --- |
| `VITE_API_URL` | Keep `/api/v1` for the same-origin proxy. |
| `VITE_PROXY_TARGET` | Set the local API address, for example `http://localhost:3003`. |
| `VITE_USE_MOCK_API` | Set `false` for REST integration or `true` for features with mock data. |
| `VITE_NOTIFICATION_SCOPE` | Use `legacy` by default. Choose `all` after confirming the expanded API contract. |
| `VITE_CUSTOM_REQUEST_CHAT`, `VITE_REALTIME_ENABLED` | Enable independently against an API that supports the feature. |

Use `VITE_*` only for public browser configuration. Payment attempts currently use the project's mock payment flow.

## Integration notes

The Vercel configuration routes the SPA to `index.html` and proxies `/api` and `/media` to the Print It API. Verify the hosting origin and session-cookie settings before enabling the new integration flags on a hosted site.

The contact form tries `POST /contact-messages`. On a 404 or 405 response, it saves the message in the current browser and tells the user that it did not reach the server. Card payments use mock attempts. Bank transfer and cash on delivery are not submitted through the current API. The 3D printer simulator loads separately from the initial app bundle.

## Verification

```sh
npm run typecheck
npm run build
npm run lint
npm test
```

Local frontend verification passed on Node.js 24.22.1 with 99 tests across 19 files. The tests cover pricing, favorites serialization and rollback, notification scope and account isolation, image selection and resubmission, chat retries, and the development proxy. Live browser/API and hosted verification are pending.

## Team and repositories

Print It was developed by the original project team through the SANAD program. Fouad Dalloul contributed the frontend workflows and API integration documented here, building on the team's original visual design and the backend team's API implementation. Some earlier frontend improvements by Fouad were delivered to the team through Alaa and appear in the [original Customer repository](https://github.com/160442/printit-project/commit/e94b3d32b350e76561f2a39e4cdd75c9081e2055) with their existing commit attribution.

- [Admin Dashboard](https://github.com/fouaddalloul1/printit-dashboard) and [original Admin Dashboard repository](https://github.com/160442/printit-dashboard)
- [Backend reference fork](https://github.com/fouaddalloul1/print_it) and [original backend repository](https://github.com/amal795-max/print_it)
