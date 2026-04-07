export const CATEGORIES = ['Entertainment', 'Finance', 'Food', 'Health', 'Lifestyle', 'News', 'Science', 'Technology'] as const
export type FeedCategory = typeof CATEGORIES[number]

export interface Feed {
  id: string
  url: string
  title: string
  description?: string
  category?: FeedCategory
}

export interface SearchResult extends FeedItem {
  feedTitle: string
}

export interface SavedArticle extends FeedItem {
  feedTitle: string
  savedAt: string
}

export interface FeedItem {
  id: string
  title?: string
  link?: string
  pubDate?: string
  creator?: string
  contentSnippet?: string
  content?: string
  categories?: string[]
  enclosure?: { url: string; type?: string }
  videoId?: string
}

export interface FeedData {
  title: string
  description?: string
  link?: string
  items: FeedItem[]
}
