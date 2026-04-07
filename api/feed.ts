import type { VercelRequest, VercelResponse } from '@vercel/node'
import Parser from 'rss-parser'

type CustomItem = {
  'content:encoded'?: string
  'dc:creator'?: string
  'yt:videoId'?: string
}

const parser = new Parser<Record<string, never>, CustomItem>({
  customFields: {
    item: [
      ['content:encoded', 'content:encoded'],
      ['dc:creator', 'dc:creator'],
      ['yt:videoId', 'yt:videoId'],
    ],
  },
})

const FEED_TYPES = new Set([
  'application/rss+xml',
  'application/atom+xml',
  'application/feed+json',
])

function findFeedLink(html: string, baseUrl: string): string | null {
  const linkRegex = /<link\b([^>]*)>/gi
  let match
  while ((match = linkRegex.exec(html)) !== null) {
    const attrs = match[1]
    const typeMatch = /\btype=["']([^"']+)["']/i.exec(attrs)
    if (!typeMatch || !FEED_TYPES.has(typeMatch[1].toLowerCase())) continue
    const hrefMatch = /\bhref=["']([^"']+)["']/i.exec(attrs)
    if (!hrefMatch) continue
    try {
      return new URL(hrefMatch[1], baseUrl).toString()
    } catch {
      continue
    }
  }
  return null
}

async function discoverFeedUrl(pageUrl: string): Promise<string | null> {
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 8000)
    const res = await fetch(pageUrl, {
      signal: controller.signal,
      headers: { Accept: 'text/html,application/xhtml+xml' },
    })
    clearTimeout(timer)
    const contentType = res.headers.get('content-type') ?? ''
    if (!contentType.includes('text/html') && !contentType.includes('xhtml')) return null
    const html = await res.text()
    return findFeedLink(html, pageUrl)
  } catch {
    return null
  }
}

function serializeFeed(feed: Awaited<ReturnType<typeof parser.parseURL>>, feedUrl: string) {
  return {
    feedUrl,
    title: feed.title ?? 'Untitled Feed',
    description: feed.description,
    link: feed.link,
    items: feed.items.slice(0, 50).map((item) => ({
      id: item.guid ?? item.link ?? item.title ?? Math.random().toString(36),
      title: item.title,
      link: item.link,
      pubDate: item.pubDate ?? item.isoDate,
      creator: item['dc:creator'] ?? item.creator,
      contentSnippet: item.contentSnippet,
      content: item['content:encoded'] ?? item.content,
      categories: item.categories,
      enclosure: item.enclosure?.url
        ? { url: item.enclosure.url, type: item.enclosure.type }
        : undefined,
      videoId: item['yt:videoId'] ?? undefined,
    })),
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS')

  if (req.method === 'OPTIONS') {
    return res.status(200).end()
  }

  const { url } = req.query
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Missing url parameter' })
  }

  let validUrl: URL
  try {
    validUrl = new URL(url)
    if (!['http:', 'https:'].includes(validUrl.protocol)) {
      return res.status(400).json({ error: 'Invalid URL protocol' })
    }
  } catch {
    return res.status(400).json({ error: 'Invalid URL' })
  }

  const rawUrl = validUrl.toString()
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600')

  // 1. Try parsing the URL directly as a feed
  try {
    const feed = await parser.parseURL(rawUrl)
    return res.status(200).json(serializeFeed(feed, rawUrl))
  } catch {
    // fall through to autodiscovery
  }

  // 2. Fetch the page and look for an autodiscovery <link> tag
  const discoveredUrl = await discoverFeedUrl(rawUrl)
  if (!discoveredUrl) {
    return res.status(422).json({ error: 'No feed found at that URL. Try pasting the feed URL directly.' })
  }

  try {
    const feed = await parser.parseURL(discoveredUrl)
    return res.status(200).json(serializeFeed(feed, discoveredUrl))
  } catch {
    return res.status(500).json({ error: 'Feed discovered but could not be parsed.' })
  }
}
