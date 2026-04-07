import { useState, useEffect, useRef } from 'react'
import type { FeedData, FeedItem } from '../types'

interface Props {
  feedData: FeedData | null
  loading: boolean
  error: string | null
  selectedFeedId: string | null
  savedIds: Set<string>
  onSelectArticle: (article: FeedItem) => void
  onSave: (article: FeedItem) => void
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

export default function ArticleList({ feedData, loading, error, selectedFeedId, savedIds, onSelectArticle, onSave, onUnsave }: Props) {
  const [descExpanded, setDescExpanded] = useState(false)
  const [descClamped, setDescClamped] = useState(false)
  const descRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    setDescExpanded(false)
  }, [feedData?.description])

  useEffect(() => {
    const el = descRef.current
    if (!el || descExpanded) return
    setDescClamped(el.scrollHeight > el.clientHeight)
  }, [feedData?.description, descExpanded])
  if (!selectedFeedId) {
    return (
      <div className="article-list-empty">
        <svg className="empty-rss-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
          <circle cx="4" cy="20" r="2" fill="currentColor" stroke="none"/>
          <path d="M4 14a6 6 0 0 1 6 6"/>
          <path d="M4 8a12 12 0 0 1 12 12"/>
        </svg>
        <p>Select a feed to start reading.</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="article-list-empty">
        <p className="loading-text">Loading feed…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="article-list-empty">
        <p className="error-text">Error: {error}</p>
      </div>
    )
  }

  if (!feedData) return null

  return (
    <div className="article-list">
      <header className="article-list-header">
        <h1 className="feed-title">{feedData.title}</h1>
        {feedData.description && (
          <div className="feed-desc-wrap">
            <p
              ref={descRef}
              className={`feed-desc${descExpanded ? '' : ' feed-desc--clamped'}`}
            >
              {feedData.description}
            </p>
            {descClamped && (
              <button
                className="feed-desc-toggle"
                onClick={() => setDescExpanded((v) => !v)}
              >
                {descExpanded ? 'Read less' : 'Read more'}
              </button>
            )}
          </div>
        )}
      </header>
      <ul className="articles">
        {feedData.items.map((item) => {
          const isSaved = savedIds.has(item.id)
          return (
            <li key={item.id} className="article-card-wrapper">
              <button className="article-card-main" onClick={() => onSelectArticle(item)}>
                <span className="article-card-title">{item.title ?? 'Untitled'}</span>
                <span className="article-card-meta">
                  {item.creator && <span>{item.creator}</span>}
                  {item.pubDate && <span>{formatDate(item.pubDate)}</span>}
                </span>
                {item.contentSnippet && (
                  <span className="article-card-snippet">{item.contentSnippet.slice(0, 160)}</span>
                )}
              </button>
              <button
                className={`article-bookmark${isSaved ? ' article-bookmark--saved' : ''}`}
                onClick={() => isSaved ? onUnsave(item.id) : onSave(item)}
                aria-label={isSaved ? 'Remove from Read Later' : 'Save to Read Later'}
                title={isSaved ? 'Remove from Read Later' : 'Save to Read Later'}
              >
                {isSaved ? '★' : '☆'}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
