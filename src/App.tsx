import { useState, useEffect, useRef } from 'react'
import { useFeeds } from './hooks/useFeeds'
import { useReadLater } from './hooks/useReadLater'
import { useAllFeedsSearch } from './hooks/useAllFeedsSearch'
import { useTodayFeed } from './hooks/useTodayFeed'
import { useTheme } from './hooks/useTheme'
import Sidebar from './components/Sidebar'
import AddFeedForm from './components/AddFeedForm'
import ArticleList from './components/ArticleList'
import ArticleView from './components/ArticleView'
import ReadLaterList from './components/ReadLaterList'
import SearchResultsList from './components/SearchResultsList'
import TodayList from './components/TodayList'
import type { FeedCategory, FeedData, FeedItem, SearchResult } from './types'
import './App.css'

function matchesQuery(query: string, ...fields: (string | undefined)[]) {
  const q = query.toLowerCase()
  return fields.some((f) => f?.toLowerCase().includes(q))
}

export default function App() {
  const { feeds, addFeed, removeFeed, updateFeedCategory } = useFeeds()
  const { saved, save, unsave, savedIds } = useReadLater()
  const { theme, setTheme } = useTheme()

  const [selectedFeedId, setSelectedFeedId] = useState<string | null>(null)
  const [showReadLater, setShowReadLater] = useState(false)
  const [showToday, setShowToday] = useState(false)
  const [selectedArticle, setSelectedArticle] = useState<FeedItem | null>(null)
  const [articleFeedTitle, setArticleFeedTitle] = useState('')
  const [feedData, setFeedData] = useState<FeedData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [mobileSearchActive, setMobileSearchActive] = useState(false)
  const [mobileAddOpen, setMobileAddOpen] = useState(false)
  const mobileSearchRef = useRef<HTMLInputElement>(null)
  const mobileAddUrlRef = useRef<HTMLInputElement>(null)
  const mainRef = useRef<HTMLElement>(null)

  const globalSearchEnabled = !selectedFeedId && !showReadLater && !!searchQuery.trim()
  const { results: searchResults, loading: searchLoading } = useAllFeedsSearch(feeds, searchQuery, globalSearchEnabled)
  const { items: todayItems, loading: todayLoading } = useTodayFeed(feeds, showToday)

  useEffect(() => {
    if (mobileSearchActive) mobileSearchRef.current?.focus()
  }, [mobileSearchActive])

  useEffect(() => {
    if (mobileAddOpen) mobileAddUrlRef.current?.focus()
  }, [mobileAddOpen])

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0)
  }, [selectedArticle, selectedFeedId, showReadLater, showToday])

  useEffect(() => {
    if (!selectedFeedId) {
      setFeedData(null)
      setSelectedArticle(null)
      return
    }

    const feed = feeds.find((f) => f.id === selectedFeedId)
    if (!feed) return

    let cancelled = false
    setLoading(true)
    setError(null)
    setSelectedArticle(null)
    setFeedData(null)

    fetch(`/api/feed?url=${encodeURIComponent(feed.url)}`)
      .then((res) => res.json())
      .then((data: FeedData & { error?: string }) => {
        if (cancelled) return
        if (data.error) throw new Error(data.error)
        setFeedData(data)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : 'Unknown error')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => { cancelled = true }
  }, [selectedFeedId, feeds])

  function openArticle(article: FeedItem, feedTitle: string) {
    setSelectedArticle(article)
    setArticleFeedTitle(feedTitle)
  }

  function handleAddFeed(url: string, title: string, description?: string, category?: FeedCategory) {
    const feed = addFeed(url, title, description, category)
    selectFeed(feed.id)
  }

  function closeMobilePanels() {
    setIsSidebarOpen(false)
    setMobileAddOpen(false)
  }

  function selectFeed(id: string) {
    setSelectedFeedId(id)
    setShowReadLater(false)
    setShowToday(false)
    setSelectedArticle(null)
    setSearchQuery('')
    closeMobilePanels()
  }

  function showReadLaterView() {
    setShowReadLater(true)
    setShowToday(false)
    setSelectedFeedId(null)
    setSelectedArticle(null)
    setSearchQuery('')
    closeMobilePanels()
  }

  function showTodayView() {
    setShowToday(true)
    setShowReadLater(false)
    setSelectedFeedId(null)
    setSelectedArticle(null)
    setSearchQuery('')
    closeMobilePanels()
  }

  function goHome() {
    setSelectedFeedId(null)
    setShowReadLater(false)
    setShowToday(false)
    setSelectedArticle(null)
    setSearchQuery('')
    closeMobilePanels()
  }

  function toggleMobileSearch() {
    if (mobileSearchActive) {
      setMobileSearchActive(false)
      setSearchQuery('')
    } else {
      setMobileSearchActive(true)
      setIsSidebarOpen(false)
      setMobileAddOpen(false)
    }
  }

  function toggleMobileAdd() {
    if (mobileAddOpen) {
      setMobileAddOpen(false)
    } else {
      setMobileAddOpen(true)
      setIsSidebarOpen(false)
      setMobileSearchActive(false)
      setSearchQuery('')
    }
  }

  const filteredFeedData: FeedData | null = feedData && searchQuery
    ? {
        ...feedData,
        items: feedData.items.filter((item) =>
          matchesQuery(searchQuery, item.title, item.contentSnippet, item.creator)
        ),
      }
    : feedData

  const filteredSaved = searchQuery
    ? saved.filter((a) => matchesQuery(searchQuery, a.title, a.contentSnippet, a.feedTitle))
    : saved

  return (
    <div className="app">
      {/* Mobile overlay */}
      {isSidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setIsSidebarOpen(false)} />
      )}

      <Sidebar
        feeds={feeds}
        selectedFeedId={selectedFeedId}
        onSelectFeed={selectFeed}
        onAddFeed={handleAddFeed}
        onUpdateFeedCategory={updateFeedCategory}
        onRemoveFeed={(id) => {
          removeFeed(id)
          if (selectedFeedId === id) {
            setSelectedFeedId(null)
            setSelectedArticle(null)
          }
        }}
        readLaterCount={saved.length}
        showReadLater={showReadLater}
        onShowReadLater={showReadLaterView}
        showToday={showToday}
        onShowToday={showTodayView}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        theme={theme}
        onThemeChange={setTheme}
        onHome={goHome}
        isMobileOpen={isSidebarOpen}
      />

      {/* Tap-away overlay for add panel only — search needs content behind it to be clickable */}
      {mobileAddOpen && (
        <div className="panel-overlay" onClick={() => setMobileAddOpen(false)} />
      )}

      {/* Mobile floating add panel */}
      {mobileAddOpen && (
        <div className="mobile-add-panel">
          <div className="mobile-add-header">
            <span className="mobile-add-title">Add Feed</span>
            <button className="mobile-add-close" onClick={() => setMobileAddOpen(false)} aria-label="Close">×</button>
          </div>
          <AddFeedForm onAddFeed={addFeed} onDone={() => setMobileAddOpen(false)} urlInputRef={mobileAddUrlRef} />
        </div>
      )}

      {/* Mobile floating search bar */}
      {mobileSearchActive && (
        <div className="mobile-search-bar">
          <input
            ref={mobileSearchRef}
            type="search"
            className="mobile-search-input"
            placeholder="Search articles…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search articles"
          />
          <button className="mobile-search-cancel" onClick={toggleMobileSearch}>
            Cancel
          </button>
        </div>
      )}

      <main className={`main${mobileSearchActive ? ' main--search-open' : ''}${mobileAddOpen ? ' main--add-open' : ''}`} ref={mainRef}>
        {!selectedArticle && (
          <div className="main-toolbar">
            <div className="theme-toggle" role="group" aria-label="Theme">
              <button
                className={`theme-btn${theme === 'light' ? ' theme-btn--active' : ''}`}
                onClick={() => setTheme('light')}
                title="Light"
                aria-pressed={theme === 'light'}
              >☀</button>
              <button
                className={`theme-btn${theme === 'dark' ? ' theme-btn--active' : ''}`}
                onClick={() => setTheme('dark')}
                title="Dark"
                aria-pressed={theme === 'dark'}
              >☽</button>
            </div>
          </div>
        )}
        {selectedArticle ? (
          <ArticleView
            article={selectedArticle}
            feedTitle={articleFeedTitle}
            isSaved={savedIds.has(selectedArticle.id)}
            onBack={() => setSelectedArticle(null)}
            onSave={() => save(selectedArticle, articleFeedTitle)}
            onUnsave={() => unsave(selectedArticle.id)}
            theme={theme}
            onThemeChange={setTheme}
          />
        ) : globalSearchEnabled ? (
          <SearchResultsList
            results={searchResults}
            loading={searchLoading}
            query={searchQuery}
            savedIds={savedIds}
            onSelect={(r: SearchResult) => openArticle(r, r.feedTitle)}
            onSave={(r) => save(r, r.feedTitle)}
            onUnsave={unsave}
          />
        ) : showToday ? (
          <TodayList
            items={todayItems}
            loading={todayLoading}
            savedIds={savedIds}
            onSelect={(r: SearchResult) => openArticle(r, r.feedTitle)}
            onSave={(r) => save(r, r.feedTitle)}
            onUnsave={unsave}
          />
        ) : showReadLater ? (
          <ReadLaterList
            saved={filteredSaved}
            onSelect={(a) => openArticle(a, 'Read Later')}
            onRemove={unsave}
          />
        ) : (
          <ArticleList
            feedData={filteredFeedData}
            loading={loading}
            error={error}
            selectedFeedId={selectedFeedId}
            savedIds={savedIds}
            onSelectArticle={(item) => openArticle(item, feedData?.title ?? '')}
            onSave={(article) => save(article, feedData?.title ?? '')}
            onUnsave={unsave}
          />
        )}
      </main>

      {/* Mobile bottom nav */}
      <nav className="mobile-nav" aria-label="Main navigation">
        <button
          className={`mobile-nav-btn${isSidebarOpen ? ' mobile-nav-btn--active' : ''}`}
          onClick={() => { setIsSidebarOpen((v) => !v); setMobileSearchActive(false) }}
          aria-label="Feeds"
        >
          <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M3 6h16M3 11h16M3 16h16"/>
          </svg>
          <span>Feeds</span>
        </button>

        <button
          className={`mobile-nav-btn${showReadLater && !isSidebarOpen ? ' mobile-nav-btn--active' : ''}`}
          onClick={showReadLaterView}
          aria-label="Read Later"
        >
          <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M6 3h10a1 1 0 011 1v15l-6-4-6 4V4a1 1 0 011-1z"/>
          </svg>
          <span>Saved</span>
        </button>

        <button
          className={`mobile-nav-btn${showToday && !isSidebarOpen ? ' mobile-nav-btn--active' : ''}`}
          onClick={showTodayView}
          aria-label="Today"
        >
          <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 22 22" aria-hidden="true">
            <rect x="3" y="5" width="16" height="14" rx="2"/>
            <path d="M3 10h16M8 3v4M14 3v4"/>
          </svg>
          <span>Today</span>
        </button>

        <button
          className={`mobile-nav-btn${mobileAddOpen ? ' mobile-nav-btn--active' : ''}`}
          onClick={toggleMobileAdd}
          aria-label="Add feed"
        >
          <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 22 22" aria-hidden="true">
            <path d="M11 4v14M4 11h14"/>
          </svg>
          <span>Add</span>
        </button>

        <button
          className={`mobile-nav-btn${mobileSearchActive ? ' mobile-nav-btn--active' : ''}`}
          onClick={toggleMobileSearch}
          aria-label="Search"
        >
          <svg width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 22 22" aria-hidden="true">
            <circle cx="9.5" cy="9.5" r="6"/>
            <path d="M17 17l-3.5-3.5"/>
          </svg>
          <span>Search</span>
        </button>
      </nav>
    </div>
  )
}
