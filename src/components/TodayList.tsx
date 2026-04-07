import { useState, useEffect, useRef } from 'react'
import type { SearchResult } from '../types'

const INITIAL_COUNT = 50
const LOAD_MORE_COUNT = 25

interface Props {
  items: SearchResult[]
  loading: boolean
  savedIds: Set<string>
  onSelect: (result: SearchResult) => void
  onSave: (result: SearchResult) => void
  onUnsave: (id: string) => void
}

function formatDate(str?: string) {
  if (!str) return null
  try {
    return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(str))
  } catch {
    return str
  }
}

export default function TodayList({ items, loading, savedIds, onSelect, onSave, onUnsave }: Props) {
  const [visibleCount, setVisibleCount] = useState(INITIAL_COUNT)
  const sentinelRef = useRef<HTMLDivElement>(null)

  // Reset visible count whenever the item list changes (e.g. Today re-activated)
  useEffect(() => {
    setVisibleCount(INITIAL_COUNT)
  }, [items])

  // Infinite scroll via IntersectionObserver
  useEffect(() => {
    const sentinel = sentinelRef.current
    if (!sentinel) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((c) => c + LOAD_MORE_COUNT)
        }
      },
      { rootMargin: '300px' }
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [])

  const visible = items.slice(0, visibleCount)
  const hasMore = visibleCount < items.length

  return (
    <div className="article-list">
      <header className="article-list-header">
        <h1 className="feed-title">Today</h1>
        <p className="feed-desc">
          {loading
            ? 'Loading all feeds…'
            : `${items.length} article${items.length === 1 ? '' : 's'} across all feeds`}
        </p>
      </header>

      {!loading && items.length === 0 && (
        <p className="read-later-empty">Add some feeds to get started.</p>
      )}

      {visible.length > 0 && (
        <ul className="articles">
          {visible.map((result) => {
            const isSaved = savedIds.has(result.id)
            return (
              <li key={`${result.feedTitle}:${result.id}`} className="article-card-wrapper">
                <button className="article-card-main" onClick={() => onSelect(result)}>
                  <span className="article-card-title">{result.title ?? 'Untitled'}</span>
                  <span className="article-card-meta">
                    <span className="article-card-source">{result.feedTitle}</span>
                    {result.creator && <span>{result.creator}</span>}
                    {result.pubDate && <span>{formatDate(result.pubDate)}</span>}
                  </span>
                  {result.contentSnippet && (
                    <span className="article-card-snippet">{result.contentSnippet.slice(0, 160)}</span>
                  )}
                </button>
                <button
                  className={`article-bookmark${isSaved ? ' article-bookmark--saved' : ''}`}
                  onClick={() => (isSaved ? onUnsave(result.id) : onSave(result))}
                  aria-label={isSaved ? 'Remove from Read Later' : 'Save to Read Later'}
                  title={isSaved ? 'Remove from Read Later' : 'Save to Read Later'}
                >
                  {isSaved ? '★' : '☆'}
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {/* Sentinel element — observed to trigger loading more */}
      {hasMore && <div ref={sentinelRef} style={{ height: 1 }} />}
    </div>
  )
}
