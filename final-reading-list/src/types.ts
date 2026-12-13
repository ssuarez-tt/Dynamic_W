export type BookShelf = 'reading' | 'planned'
export type LibraryFilter = 'all' | 'reading' | 'planned' | 'finished'

export interface User {
  id: number
  name: string
  email: string
}

export interface Book {
  id: number
  userId: number
  title: string
  author: string
  genre: string
  currentPage: number
  totalPages: number
  shelf: BookShelf
  note: string
}

export type BookDraft = Omit<Book, 'id' | 'userId'>

export interface ReadingStats {
  total: number
  reading: number
  planned: number
  finished: number
  pagesRead: number
}
