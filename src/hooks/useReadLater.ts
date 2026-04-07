import { useState, useCallback, useMemo } from 'react'
import type { FeedItem, SavedArticle } from '../types'

const STORAGE_KEY = 'rss-reader-read-later'

function load(): SavedArticle[] {
  try {
    const s = localStorage.getItem(STORAGE_KEY)
    return s ? (JSON.parse(s) as SavedArticle[]) : []
  } catch {
    return []
  }
}

function persist(items: SavedArticle[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
}

export function useReadLater() {
  const [saved, setSaved] = useState<SavedArticle[]>(load)

  const save = useCallback((article: FeedItem, feedTitle: string) => {
    setSaved((prev) => {
      if (prev.some((a) => a.id === article.id)) return prev
      const next = [{ ...article, feedTitle, savedAt: new Date().toISOString() }, ...prev]
      persist(next)
      return next
    })
  }, [])

  const unsave = useCallback((id: string) => {
    setSaved((prev) => {
      const next = prev.filter((a) => a.id !== id)
      persist(next)
      return next
    })
  }, [])

  const savedIds = useMemo(() => new Set(saved.map((a) => a.id)), [saved])

  return { saved, save, unsave, savedIds }
}
