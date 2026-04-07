import { useState, type FormEvent, type RefObject } from 'react'
import { CATEGORIES, type FeedCategory, type FeedData } from '../types'

interface Props {
  onAddFeed: (url: string, title: string, description?: string, category?: FeedCategory) => void
  onDone?: () => void
  urlInputRef?: RefObject<HTMLInputElement | null>
}

export default function AddFeedForm({ onAddFeed, onDone, urlInputRef }: Props) {
  const [url, setUrl] = useState('')
  const [category, setCategory] = useState<FeedCategory | undefined>(undefined)
  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = url.trim()
    if (!trimmed) return

    setAdding(true)
    setAddError(null)
    try {
      const res = await fetch(`/api/feed?url=${encodeURIComponent(trimmed)}`)
      const data = (await res.json()) as FeedData & { error?: string; feedUrl?: string }
      if (data.error) throw new Error(data.error)
      onAddFeed(data.feedUrl ?? trimmed, data.title, data.description, category)
      setUrl('')
      setCategory(undefined)
      onDone?.()
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Failed to fetch feed')
    } finally {
      setAdding(false)
    }
  }

  return (
    <form className="add-feed" onSubmit={handleSubmit}>
      <input
        ref={urlInputRef}
        type="url"
        className="add-feed-input"
        placeholder="https://example.com/feed.xml"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        disabled={adding}
        aria-label="Feed URL"
      />
      <select
        className="add-feed-select"
        value={category ?? ''}
        onChange={(e) => setCategory(e.target.value === '' ? undefined : e.target.value as FeedCategory)}
        disabled={adding}
        aria-label="Category"
      >
        <option value="">Uncategorized</option>
        {CATEGORIES.map((cat) => (
          <option key={cat} value={cat}>{cat}</option>
        ))}
      </select>
      <button className="add-feed-btn" type="submit" disabled={adding || !url.trim()}>
        {adding ? '…' : 'Add'}
      </button>
      {addError && <p className="add-feed-error">{addError}</p>}
    </form>
  )
}
