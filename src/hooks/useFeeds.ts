import { useState, useCallback } from 'react'
import type { Feed, FeedCategory } from '../types'

const STORAGE_KEY = 'rss-reader-feeds'

function loadFeeds(): Feed[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored ? (JSON.parse(stored) as Feed[]) : []
  } catch {
    return []
  }
}

function persist(feeds: Feed[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(feeds))
}

export function useFeeds() {
  const [feeds, setFeeds] = useState<Feed[]>(loadFeeds)

  const addFeed = useCallback((url: string, title: string, description?: string, category?: FeedCategory) => {
    const feed: Feed = { id: crypto.randomUUID(), url, title, description, category }
    setFeeds((prev) => {
      const next = [...prev, feed]
      persist(next)
      return next
    })
    return feed
  }, [])

  const removeFeed = useCallback((id: string) => {
    setFeeds((prev) => {
      const next = prev.filter((f) => f.id !== id)
      persist(next)
      return next
    })
  }, [])

  const updateFeedCategory = useCallback((id: string, category: FeedCategory) => {
    setFeeds((prev) => {
      const next = prev.map((f) => f.id === id ? { ...f, category } : f)
      persist(next)
      return next
    })
  }, [])

  return { feeds, addFeed, removeFeed, updateFeedCategory }
}
