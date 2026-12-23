# anmdotdev - my dev website

My personal website, built using React, TypeScript, NextJS, and TailwindCSS.

![Perfect LightHouse Score](public/images/readme.png 'Perfect LightHouse Score')

## Features

- 📱 **Responsive** - Works on mobile, tablets and desktops.
- ✨ **Server Side rendering** of pages generated via React and Tailwind
- 🚗 **Perfect score** for all parameters with Google **Lighthouse** Audit.
- 📜 Written in **TypeScript.**

## Getting Started

### Setup

```bash
git clone

cd anm.dev

bun install

bun run dev
```

App runs on [http://localhost:3000](http://localhost:3000)

### For Running a Production Ready Build

```bash
bun run build
bun run start
```

App runs on [http://localhost:3000](http://localhost:3000)

### Checks

```bash
bun run check   # lint and formatting
bun run test    # unit tests, against an in-memory database
```

## Project Structure

- `app/` - Routes. Pages and API handlers stay thin and call into `lib/`.
- `components/` - UI, grouped by feature. `components/ui/` holds the shared primitives.
- `content/blog/` - Posts as MDX. `content/distribution/` holds the copy for their emails.
- `lib/blog/` - Reading, tagging, searching and converting posts.
- `lib/db/` - Database client and schema, plus comments and reactions.
- `lib/newsletter/` - Subscriptions, campaigns and Resend webhooks.
- `lib/analytics/` - PostHog. See [docs/posthog-analytics.md](docs/posthog-analytics.md).
