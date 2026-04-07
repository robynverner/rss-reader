import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import type { IncomingMessage, ServerResponse } from 'node:http'

function rssProxyPlugin(): Plugin {
  return {
    name: 'rss-proxy',
    configureServer(server) {
      server.middlewares.use('/api/feed', async (req: IncomingMessage, res: ServerResponse) => {
        const urlParam = new URL(req.url ?? '/', 'http://localhost').searchParams.get('url')

        res.setHeader('Content-Type', 'application/json')

        if (!urlParam) {
          res.statusCode = 400
          res.end(JSON.stringify({ error: 'Missing url parameter' }))
          return
        }

        let validUrl: URL
        try {
          validUrl = new URL(urlParam)
          if (!['http:', 'https:'].includes(validUrl.protocol)) throw new Error()
        } catch {
          res.statusCode = 400
          res.end(JSON.stringify({ error: 'Invalid URL' }))
          return
        }

        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { default: Parser } = await import('rss-parser') as { default: new (opts?: any) => any }
          const parser = new Parser({
            customFields: { item: [['content:encoded', 'content:encoded'], ['dc:creator', 'dc:creator'], ['yt:videoId', 'yt:videoId']] },
          })

          const FEED_TYPES = new Set(['application/rss+xml', 'application/atom+xml', 'application/feed+json'])

          function findFeedLink(html: string, baseUrl: string): string | null {
            const linkRegex = /<link\b([^>]*)>/gi
            let m
            while ((m = linkRegex.exec(html)) !== null) {
              const attrs = m[1]
              const typeMatch = /\btype=["']([^"']+)["']/i.exec(attrs)
              if (!typeMatch || !FEED_TYPES.has(typeMatch[1].toLowerCase())) continue
              const hrefMatch = /\bhref=["']([^"']+)["']/i.exec(attrs)
              if (!hrefMatch) continue
              try { return new URL(hrefMatch[1], baseUrl).toString() } catch { continue }
            }
            return null
          }

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          function serialize(feed: any, feedUrl: string) {
            return {
              feedUrl,
              title: feed.title ?? 'Untitled Feed',
              description: feed.description,
              link: feed.link,
              items: (feed.items as unknown[]).slice(0, 50).map((item) => {
                const i = item as Record<string, unknown>
                const enc = i['enclosure'] as Record<string, unknown> | undefined
                return {
                  id: i['guid'] ?? i['link'] ?? i['title'] ?? Math.random().toString(36),
                  title: i['title'],
                  link: i['link'],
                  pubDate: i['pubDate'] ?? i['isoDate'],
                  creator: i['dc:creator'] ?? i['creator'],
                  contentSnippet: i['contentSnippet'],
                  content: i['content:encoded'] ?? i['content'],
                  categories: i['categories'],
                  enclosure: enc?.url ? { url: enc['url'], type: enc['type'] } : undefined,
                  videoId: (i['yt:videoId'] as string | undefined) ?? undefined,
                }
              }),
            }
          }

          const rawUrl = validUrl.toString()

          // 1. Try direct parse
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          let feed: any = null
          let resolvedUrl = rawUrl
          try {
            feed = await parser.parseURL(rawUrl)
          } catch {
            // 2. Autodiscovery
            try {
              const ctrl = new AbortController()
              const t = setTimeout(() => ctrl.abort(), 8000)
              const pageRes = await fetch(rawUrl, { signal: ctrl.signal, headers: { Accept: 'text/html' } })
              clearTimeout(t)
              const ct = pageRes.headers.get('content-type') ?? ''
              if (ct.includes('text/html') || ct.includes('xhtml')) {
                const html = await pageRes.text()
                const discovered = findFeedLink(html, rawUrl)
                if (discovered) {
                  resolvedUrl = discovered
                  feed = await parser.parseURL(discovered)
                }
              }
            } catch { /* fall through */ }
          }

          if (!feed) {
            res.statusCode = 422
            res.end(JSON.stringify({ error: 'No feed found at that URL. Try pasting the feed URL directly.' }))
            return
          }

          res.end(JSON.stringify(serialize(feed, resolvedUrl)))
        } catch {
          res.statusCode = 500
          res.end(JSON.stringify({ error: 'Failed to fetch or parse feed' }))
        }
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), rssProxyPlugin()],
})
