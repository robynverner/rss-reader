## The Minimalist's RSS Reader

Let's be honest: the modern internet is a loud, crowded basement of people shouting for your attention. It's 90% ads, 9% "content" you never asked for, and 1% the actual information you were looking for.

**This is a simple RSS reader.** No algorithms. No "suggested reels." No attention-melting infinite scrolls. Just the text, the data, and the glorious chronological order of the things you actually *chose* to follow.

---

### Features

- **No-account privacy** — Your feed list and saved articles live in `localStorage`. No server, no sign-up, no "We've updated our Privacy Policy" emails.
- **Feed autodiscovery** — Paste a website URL and the proxy will find the RSS/Atom feed for you.
- **Categories** — Organise feeds into Entertainment, Finance, Food, Health, Lifestyle, News, Science, or Technology.
- **Today view** — Check out what's new today. See the top 50 articles, across every feed you follow, in one place.
- **Read Later** — Save articles to revisit. Persisted in `localStorage`.
- **Search** — Search within a single feed, or search globally across all your feeds at once.
- **Multimedia support** — Enclosures and YouTube feeds get embedded players inline.
- **Light / Dark mode** — Manual toggle. Your choice, not the browser's.
- **Mobile-first** — Responsive layout with a bottom navigation bar on small screens.
- **Prose-first typography** — Serif fonts in article view, because your eyes deserve a break.

---

### Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite 8 |
| Feed parsing | `rss-parser` |
| Serverless proxy | Vercel Functions (`@vercel/node`) |
| Storage | `localStorage` (no database) |
| Package manager | pnpm |

---

### How It Works

#### The Proxy (`api/feed.ts`)

RSS feeds don't allow cross-origin requests from the browser. The Vercel serverless function works around this by:

1. Accepting a `?url=` query parameter.
2. Attempting to parse the URL directly as a feed (RSS, Atom, or JSON Feed).
3. If that fails, fetching the page and scanning `<link>` tags for feed autodiscovery.
4. Normalising the result to a consistent JSON shape and returning the top 50 items.
5. Caching the response for 5 minutes (`s-maxage=300`).

In development, `vite.config.ts` includes a middleware plugin that replicates the same logic locally so you don't need a Vercel environment to develop.

---

### Getting Started

#### Prerequisites

- Node.js 18+
- pnpm (`npm install -g pnpm`)

#### Development

```bash
pnpm install
pnpm dev
```

Open `http://localhost:5173`. The Vite dev server handles `/api/feed` proxying via the built-in middleware plugin — no Vercel CLI needed.

#### Build

```bash
pnpm build
```

Output goes to `dist/`. Preview it locally with `pnpm preview`.

#### Deployment

Push to **Vercel**. It will auto-detect the `api/` directory as serverless functions and serve `dist/` as the static frontend. No additional configuration required.

---

### Project Structure

```
.
├── api/
│   └── feed.ts                 # Vercel serverless proxy — fetches & parses RSS feeds
├── src/
│   ├── components/
│   │   ├── AddFeedForm.tsx      # URL input for subscribing to a new feed
│   │   ├── ArticleList.tsx      # List of items for the selected feed
│   │   ├── ArticleView.tsx      # Full-screen article reading view
│   │   ├── ReadLaterList.tsx    # Saved articles view
│   │   ├── SearchResultsList.tsx # Cross-feed global search results
│   │   ├── Sidebar.tsx          # Feed list, categories, search input, theme toggle
│   │   └── TodayList.tsx        # Today's articles across all feeds
│   ├── hooks/
│   │   ├── useAllFeedsSearch.ts # Fetches all feeds in parallel for global search
│   │   ├── useFeeds.ts          # Feed CRUD, persisted to localStorage
│   │   ├── useReadLater.ts      # Save/unsave articles, persisted to localStorage
│   │   ├── useTheme.ts          # Light/dark mode state
│   │   └── useTodayFeed.ts      # Aggregates today's items across all feeds
│   ├── types.ts                 # Shared TypeScript interfaces
│   ├── App.tsx                  # Root component and view-routing logic
│   └── App.css                  # All styles
├── public/
│   └── favicon.png
├── index.html
├── vite.config.ts               # Vite config + local RSS proxy middleware
└── package.json
```

---

*Stay clear. Stay autonomous. Happy reading.*
