BhramGuard's public website, built with Next.js. The current increment includes the responsive navbar, immersive hero with an illustrative scan, and footer. The example does not call the backend.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses `next/font` to load Sora and Source Sans 3. The production build needs network access to download these fonts on an uncached installation.

## Frontend checks

Use Node.js 22.12 or newer for the accessibility test tooling. From `dashboard/`, install dependencies and browser binaries once:

```bash
npm ci
npx playwright install chromium firefox webkit
```

Run the checks:

```bash
npm run lint
npm run typecheck
npm test
```

`npm test` builds the production website, starts an isolated server on `127.0.0.1:3200`, runs the tests, and stops that server. Keep port 3200 free. No backend, database, credentials, or migrations are required. Existing development servers are not reused. On Linux CI, use `npx playwright install --with-deps chromium firefox webkit` before running the checks.

The suite covers:

- Page metadata, release status, valid anchor destinations, loaded images, and browser errors.
- Sample reveal/reset, keyboard operation, focus movement, and absence of scan API requests.
- Desktop navigation, skip link, pointer effects, scroll depth, and widths from 320 to 1440 pixels.
- Touch navigation, menu dismissal, Escape focus restoration, and cursor suppression.
- Reduced motion and automated WCAG A/AA accessibility checks, including expanded states.

Shared tests run in Chromium, Firefox, WebKit, and a Pixel 7 Chromium emulation. Desktop and touch-specific cases run only in the corresponding projects. Mobile emulation is not a physical-device test; automated accessibility checks do not replace manual screen-reader or visual review.

Useful commands:

```bash
npm test -- --project=chromium
npm run test:ui
npm run test:report
```

Failures retain screenshots and traces in `test-results/`. The HTML report is in `playwright-report/`. Both directories are ignored by Git. The test suite has no automatic retries, so first-run failures remain visible.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
