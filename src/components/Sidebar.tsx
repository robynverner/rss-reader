import { useState, type DragEvent } from 'react'
import { CATEGORIES, type Feed, type FeedCategory } from '../types'
import type { Theme } from '../hooks/useTheme'
import AddFeedForm from './AddFeedForm'

interface Props {
  feeds: Feed[]
  selectedFeedId: string | null
  onSelectFeed: (id: string) => void
  onAddFeed: (url: string, title: string, description?: string, category?: FeedCategory) => void
  onRemoveFeed: (id: string) => void
  onUpdateFeedCategory: (id: string, category: FeedCategory) => void
  readLaterCount: number
  showReadLater: boolean
  onShowReadLater: () => void
  showToday: boolean
  onShowToday: () => void
  searchQuery: string
  onSearchChange: (q: string) => void
  theme: Theme
  onThemeChange: (t: Theme) => void
  onHome: () => void
  isMobileOpen?: boolean
}

export default function Sidebar({
  feeds, selectedFeedId, onSelectFeed, onAddFeed, onRemoveFeed, onUpdateFeedCategory,
  readLaterCount, showReadLater, onShowReadLater, showToday, onShowToday,
  searchQuery, onSearchChange, theme, onThemeChange, onHome, isMobileOpen,
}: Props) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set())
  const [draggingFeedId, setDraggingFeedId] = useState<string | null>(null)
  const [dragOverCategory, setDragOverCategory] = useState<string | null>(null)

  function toggleCategory(cat: string) {
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(cat)) next.delete(cat)
      else next.add(cat)
      return next
    })
  }

  function handleDragStart(e: DragEvent, feedId: string) {
    setDraggingFeedId(feedId)
    e.dataTransfer.effectAllowed = 'move'
  }

  function handleDragEnd() {
    setDraggingFeedId(null)
    setDragOverCategory(null)
  }

  function handleGroupDragOver(e: DragEvent, cat: string) {
    if (!draggingFeedId) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDragOverCategory(cat)
  }

  function handleGroupDragLeave(e: DragEvent) {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setDragOverCategory(null)
    }
  }

  function handleGroupDrop(e: DragEvent, cat: string) {
    e.preventDefault()
    if (draggingFeedId) {
      onUpdateFeedCategory(draggingFeedId, cat as FeedCategory)
    }
    setDraggingFeedId(null)
    setDragOverCategory(null)
  }

  // Group feeds by category; feeds without one go under 'Uncategorized'
  const grouped = feeds.reduce<Record<string, Feed[]>>((acc, feed) => {
    const key = feed.category ?? 'Uncategorized'
    ;(acc[key] ??= []).push(feed)
    return acc
  }, {})

  for (const groupFeeds of Object.values(grouped)) {
    groupFeeds.sort((a, b) => a.title.localeCompare(b.title))
  }

  const orderedGroups = [
    ...[...CATEGORIES].sort((a, b) => a.localeCompare(b)),
    ...((grouped['Uncategorized']?.length ?? 0) > 0 ? ['Uncategorized'] : []),
  ]

  const draggingFromCat = draggingFeedId
    ? (feeds.find((f) => f.id === draggingFeedId)?.category ?? 'Uncategorized')
    : null

  return (
    <aside className={`sidebar${isMobileOpen ? ' sidebar--mobile-open' : ''}`}>
      <div className="sidebar-header">
        <button className="sidebar-logo" onClick={onHome} aria-label="Home">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" aria-hidden="true">
            <circle cx="4" cy="20" r="2" fill="currentColor" stroke="none"/>
            <path d="M4 14a6 6 0 0 1 6 6"/>
            <path d="M4 8a12 12 0 0 1 12 12"/>
          </svg>
        </button>
        <input
          type="search"
          className="sidebar-search-input"
          placeholder="Search…"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="Search articles"
        />
        <div className="sidebar-header-theme theme-toggle" role="group" aria-label="Theme">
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
      </div>

      <nav className="feed-list">
        <button
          className={`read-later-btn${showToday ? ' read-later-btn--active' : ''}`}
          onClick={onShowToday}
        >
          <span>Today</span>
        </button>

        <button
          className={`read-later-btn${showReadLater ? ' read-later-btn--active' : ''}`}
          onClick={onShowReadLater}
        >
          <span>Read Later</span>
          {readLaterCount > 0 && (
            <span className="read-later-count">{readLaterCount}</span>
          )}
        </button>

        {feeds.length === 0 && (
          <p className="feed-empty">Add a feed to get started</p>
        )}

        {orderedGroups.map((cat) => {
          const isCollapsed = collapsed.has(cat)
          const isDropTarget = dragOverCategory === cat && draggingFeedId !== null && draggingFromCat !== cat
          const isDefinedCategory = (CATEGORIES as readonly string[]).includes(cat)

          return (
            <div
              key={cat}
              className={`feed-group${isDropTarget ? ' feed-group--drop-target' : ''}`}
              onDragOver={isDefinedCategory ? (e) => handleGroupDragOver(e, cat) : undefined}
              onDragLeave={isDefinedCategory ? handleGroupDragLeave : undefined}
              onDrop={isDefinedCategory ? (e) => handleGroupDrop(e, cat) : undefined}
            >
              <button
                className="feed-group-header"
                onClick={() => toggleCategory(cat)}
                aria-expanded={!isCollapsed}
              >
                <span className={`feed-group-chevron${isCollapsed ? ' feed-group-chevron--collapsed' : ''}`}>
                  ▾
                </span>
                {cat}
              </button>

              {!isCollapsed && (grouped[cat] ?? []).map((feed) => (
                <div
                  key={feed.id}
                  className={`feed-item${feed.id === selectedFeedId ? ' feed-item--active' : ''}${draggingFeedId === feed.id ? ' feed-item--dragging' : ''}`}
                  draggable
                  onDragStart={(e) => handleDragStart(e, feed.id)}
                  onDragEnd={handleDragEnd}
                >
                  <button
                    className="feed-item-btn"
                    onClick={() => onSelectFeed(feed.id)}
                    title={feed.url}
                  >
                    <span className="feed-item-title">{feed.title}</span>
                  </button>
                  <button
                    className="feed-remove"
                    onClick={() => onRemoveFeed(feed.id)}
                    aria-label={`Remove ${feed.title}`}
                    title="Remove feed"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )
        })}
      </nav>

      <AddFeedForm onAddFeed={onAddFeed} />
    </aside>
  )
}
