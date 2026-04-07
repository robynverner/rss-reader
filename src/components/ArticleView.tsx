import type { FeedItem } from '../types'
import type { Theme } from '../hooks/useTheme'

interface Props {
  article: FeedItem
  feedTitle: string
  isSaved: boolean
  onBack: () => void
  onSave: () => void
  onUnsave: () => void
  theme: Theme
  onThemeChange: (t: Theme) => void
}

function formatDate(str?: string) {
  if (!str) return null
  try {
    return new Intl.DateTimeFormat(undefined, {
      weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
    }).format(new Date(str))
  } catch {
    return str
  }
}

export default function ArticleView({ article, feedTitle, isSaved, onBack, onSave, onUnsave, theme, onThemeChange }: Props) {
  return (
    <article className="article-view">
      <div className="article-view-toolbar">
        <button className="article-back" onClick={onBack} aria-label="Back to article list">
          ← {feedTitle}
        </button>
        <div className="article-view-actions">
          <div className="theme-toggle" role="group" aria-label="Theme">
            <button
              className={`theme-btn${theme === 'light' ? ' theme-btn--active' : ''}`}
              onClick={() => onThemeChange('light')}
              title="Light"
              aria-pressed={theme === 'light'}
            >☀</button>
            <button
              className={`theme-btn${theme === 'dark' ? ' theme-btn--active' : ''}`}
              onClick={() => onThemeChange('dark')}
              title="Dark"
              aria-pressed={theme === 'dark'}
            >☽</button>
          </div>
          <button
            className={`article-save-btn${isSaved ? ' article-save-btn--saved' : ''}`}
            onClick={isSaved ? onUnsave : onSave}
            aria-label={isSaved ? 'Remove from Read Later' : 'Save to Read Later'}
          >
            {isSaved ? '★ Saved' : '☆ Save'}
          </button>
        </div>
      </div>

      <header className="article-header">
        <h1 className="article-title">
          {article.link ? (
            <a href={article.link} target="_blank" rel="noopener noreferrer">
              {article.title ?? 'Untitled'}
            </a>
          ) : (
            article.title ?? 'Untitled'
          )}
        </h1>
        <div className="article-meta">
          {article.creator && <span className="article-author">{article.creator}</span>}
          {article.pubDate && <span className="article-date">{formatDate(article.pubDate)}</span>}
          {article.categories && article.categories.length > 0 && (
            <span className="article-categories">
              {article.categories.join(', ')}
            </span>
          )}
        </div>
      </header>

      {article.videoId && (
        <div className="article-video-wrap">
          <iframe
            className="article-video"
            src={`https://www.youtube-nocookie.com/embed/${article.videoId}`}
            title={article.title ?? 'Video'}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      )}

      {!article.videoId && article.enclosure && article.enclosure.type?.startsWith('video/') && (
        <div className="article-video-wrap">
          <video className="article-video-native" controls src={article.enclosure.url} preload="metadata">
            Your browser does not support the video element.
          </video>
        </div>
      )}

      {article.enclosure && article.enclosure.type?.startsWith('audio/') && (
        <div className="article-audio-wrap">
          <audio className="article-audio" controls src={article.enclosure.url} preload="metadata">
            Your browser does not support the audio element.
          </audio>
        </div>
      )}

      {article.content ? (
        /* Content from trusted RSS feeds added by the user */
        <div
          className="article-body"
          dangerouslySetInnerHTML={{ __html: article.content }}
        />
      ) : article.contentSnippet ? (
        <div className="article-body">
          <p>{article.contentSnippet}</p>
        </div>
      ) : (
        <div className="article-body article-body--empty">
          <p>No content available.</p>
        </div>
      )}

      {article.link && (
        <footer className="article-footer">
          <a href={article.link} target="_blank" rel="noopener noreferrer" className="read-original">
            Read original article →
          </a>
        </footer>
      )}
    </article>
  )
}
