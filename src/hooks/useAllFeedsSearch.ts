import { useState, useEffect } from 'react'
import type { Feed, FeedData, SearchResult } from '../types'

export function useAllFeedsSearch(feeds: Feed[], query: string, enabled: boolean) {
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!enabled || !query.trim() || feeds.length === 0) {
      setResults([])
      setLoading(false)
      return
    }

    let cancelled = false
    setLoading(true)

    const timer = setTimeout(() => {
      const q = query.toLowerCase()

      Promise.all(
        feeds.map(async (feed) => {
          try {
            const res = await fetch(`/api/feed?url=${encodeURIComponent(feed.url)}`)
            const data = (await res.json()) as FeedData & { error?: string }
            if (data.error || cancelled) return []
            return data.items
              .filter((item) =>
                item.title?.toLowerCase().includes(q) ||
                item.contentSnippet?.toLowerCase().includes(q) ||
                item.creator?.toLowerCase().includes(q)
              )
              .map((item): SearchResult => ({ ...item, feedTitle: data.title }))
          } catch {
            return []
          }
        })
      ).then((allResults) => {
        if (cancelled) return
        setResults(allResults.flat())
        setLoading(false)
      })
    }, 400)

    return () => {
      cancelled = true
      clearTimeout(timer)
      setLoading(false)
    }
  }, [feeds, query, enabled])

  return { results, loading }
}
