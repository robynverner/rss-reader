import { useState, useEffect } from 'react'
import type { Feed, FeedData, SearchResult } from '../types'

export function useTodayFeed(feeds: Feed[], enabled: boolean) {
  const [items, setItems] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!enabled || feeds.length === 0) {
      if (!enabled) setItems([])
      return
    }

    let cancelled = false
    setLoading(true)
    setItems([])

    Promise.allSettled(
      feeds.map((feed) =>
        fetch(`/api/feed?url=${encodeURIComponent(feed.url)}`)
          .then((r) => r.json())
          .then((data: FeedData & { error?: string }) => {
            if (data.error) return [] as SearchResult[]
            return data.items.map((item) => ({ ...item, feedTitle: feed.title }))
          })
          .catch(() => [] as SearchResult[])
      )
    ).then((results) => {
      if (cancelled) return
      const all = results.flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
      all.sort((a, b) => {
        const da = a.pubDate ? new Date(a.pubDate).getTime() : 0
        const db = b.pubDate ? new Date(b.pubDate).getTime() : 0
        return db - da
      })
      setItems(all)
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [enabled]) // re-fetch each time Today becomes active

  return { items, loading }
}
