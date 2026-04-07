import type { SearchResult } from '../types'

interface Props {
  results: SearchResult[]
  loading: boolean
  query: string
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

export default function SearchResultsList({ results, loading, query, savedIds, onSelect, onSave, onUnsave }: Props) {
  return (
    <div className="article-list">
      <header className="article-list-header">
        <h1 className="feed-title">Search results</h1>
        <p className="feed-desc">
          {loading
            ? 'Searching all feeds…'
            : `${results.length} result${results.length === 1 ? '' : 's'} for "${query}"`}
        </p>
      </header>

      {!loading && results.length === 0 && (
        <p className="read-later-empty">No articles matched your search.</p>
      )}

      {results.length > 0 && (
        <ul className="articles">
          {results.map((result) => {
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
                  onClick={() => isSaved ? onUnsave(result.id) : onSave(result)}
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
    </div>
  )
}
