# BhramGuard extension — Phase 2

An on-demand guest scanner for pasted messages and HTTP(S) links. The popup sends validated input to its background worker, which calls the configured FastAPI service. Results show the returned risk tier, score, model name and classification. Errors never produce a low-risk result. No automatic webpage scanning or account UI is included yet.

## Run locally

From the repository root, with backend dependencies and `backend/.env` configured:

```powershell
backend/.venv/Scripts/python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

The existing backend requires `DATABASE_URL` even for guest requests because it initializes a session. Guest requests do not query user history or insert scans. Model artifacts must exist under `backend/ml/models/`. Do not run migrations for this extension change.

In another terminal:

```powershell
cd bhramguard-extension
npm ci
npm run dev
```

In Chrome's extensions page, enable Developer mode and **Load unpacked** from `build/chrome-mv3-dev`. For an optimized local build use `npm run build` and load `build/chrome-mv3-prod`. The default service is `http://127.0.0.1:8000`.

## Popup and side panel

The toolbar icon still opens the popup. Choose **Open side panel** to keep the same scanner beside your webpage (Chrome 116+). Reload the extension after updating so Chrome registers the side panel and its permission. Both views share the last submitted scan state; unsent drafts stay in the view where you typed them and are not copied into storage. Close the panel with the browser's panel controls. A panel-opening error leaves popup scanning available.

The side panel is a second view of the manual scanner. It does not enable automatic page scanning or request access to page content.

## API configuration

The build wrapper injects one fixed API origin and its corresponding host permission. Requests cannot choose another destination. Only HTTP loopback or HTTPS origins are accepted; no path, query, credentials or trailing slash. Chrome host permissions are host/scheme scoped; the request URL additionally fixes the configured port and `/api/v1/scan` path.

For a custom local port:

```powershell
$env:BHRAMGUARD_API_ORIGIN = 'http://127.0.0.1:8010'
npm run build
```

For a release, set `BHRAMGUARD_API_ORIGIN` to the actual hosted HTTPS API origin, then run `npm run build:release`. This command fails without an explicit HTTPS origin. No production service URL has been assigned yet. Rebuild and reload after changing configuration. Never put server secrets in extension environment variables.

The background worker has host permission for the API; the backend does not need blanket CORS access for this flow. This was exercised by installed-extension tests and a local real-backend smoke check.

## Validation and data handling

- `../shared/scan-limits.json` is consumed by both TypeScript and Python: 5,000 Unicode code points for messages, 2,048 for URLs, and 100,000 for the backend's existing web field. Keep the shared directory when deploying the backend or building the extension.
- URLs require HTTP(S), a hostname, and no credentials, whitespace or backslashes. Original URL case, path, query and fragment are submitted unchanged. Link scanning runs the URL model; it does not visit the link.
- Submission is explicit. Fetch omits cookies and authorization, rejects redirects, and times out after 15 seconds. Response size is bounded and JSON/model outputs are validated at runtime.
- Input remains only in the open popup and in memory while the request runs; it is not written to extension storage. The API receives the submitted content for inference. The current guest route does not save it to account history.
- Only the most recent result/error and pending request metadata are retained in browser session storage. Results expire on access after 15 minutes; the browser clears session storage on restart. Closing the popup does not cancel a scan. Interrupted worker requests become an explicit error when reopening; input must then be pasted again.
- Application code added here does not log inputs or request/response bodies. Uvicorn access logs show request paths/statuses. Hosted proxy/monitoring retention still needs review before release; no global promise of zero server retention is made.
- Input field limits bound model input, not the entire HTTP upload before JSON parsing. Deployment-level request size and rate limits remain part of production hardening.

## Checks

```powershell
npx playwright install chromium
npm run typecheck
npm test
```

`npm test` builds for a loopback fixture API on port 3211 and loads the real extension into Chromium. It covers messaging, guest payloads, all risk tiers, malformed responses, failure/retry, timeout, concurrent requests, popup reopening, interrupted/expired state, keyboard use and axe accessibility. Fixtures never call an external service.

After tests, run `npm run build` again to restore the local API build. To compare the installed popup against a running local backend, build for that origin and run:

```powershell
node scripts/smoke.mjs http://127.0.0.1:8000
```

This optional smoke check sends two fixed benign examples both directly and through the extension and compares the returned scores. It uses real models and guest requests, with no database writes.

From the repository root, run backend validation tests:

```powershell
backend/.venv/Scripts/python.exe -m pytest backend/tests/test_scan_validation.py -q
```

Dependency audit findings from Phase 1 remain. This is a development milestone, not a store-ready release. Model accuracy, hosted service hardening, browser-content extraction and accounts are later phases.

References: [Chrome cross-origin requests](https://developer.chrome.com/docs/extensions/develop/concepts/network-requests), [Chrome session storage](https://developer.chrome.com/docs/extensions/reference/api/storage).
