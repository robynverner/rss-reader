import type { SavedArticle } from '../types'

interface Props {
  saved: SavedArticle[]
  onSelect: (article: SavedArticle) => void
  onRemove: (id: string) => void
}

function formatSavedDate(iso: string) {
  try {
    return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(iso))
  } catch {
    return ''
  }
}

export default function ReadLaterList({ saved, onSelect, onRemove }: Props) {
  return (
    <div className="article-list">
      <header className="article-list-header">
        <h1 className="feed-title">Read Later</h1>
        <p className="feed-desc">
          {saved.length === 0 ? 'No saved articles' : `${saved.length} saved article${saved.length === 1 ? '' : 's'}`}
        </p>
      </header>

      {saved.length === 0 ? (
        <p className="read-later-empty">
          Bookmark articles while reading to save them here.
        </p>
      ) : (
        <ul className="articles">
          {saved.map((article) => (
            <li key={article.id} className="article-card-wrapper">
              <button className="article-card-main" onClick={() => onSelect(article)}>
                <span className="article-card-title">{article.title ?? 'Untitled'}</span>
                <span className="article-card-meta">
                  <span className="article-card-source">{article.feedTitle}</span>
                  <span>Saved {formatSavedDate(article.savedAt)}</span>
                </span>
                {article.contentSnippet && (
                  <span className="article-card-snippet">{article.contentSnippet.slice(0, 160)}</span>
                )}
              </button>
              <button
                className="article-bookmark article-bookmark--saved"
                onClick={() => onRemove(article.id)}
                aria-label="Remove from Read Later"
                title="Remove from Read Later"
              >
                ★
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
