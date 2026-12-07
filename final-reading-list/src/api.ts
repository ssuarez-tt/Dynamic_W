import axios from 'axios'
import type {Book, BookDraft} from './types'

const client = axios.create({
  baseURL: 'http://localhost:3001',
  headers: {'Content-Type': 'application/json'},
})

export const fetchBooks = async (): Promise<Book[]> => {
  // The generic describes what the app expects; it does not validate server data.
  const response = await client.get<Book[]>('/books')
  return response.data
}

export const createBook = async (book: BookDraft): Promise<Book> => {
  const response = await client.post<Book>('/books', book)
  return response.data
}

export const updateBook = async (book: Book): Promise<Book> => {
  const response = await client.put<Book>(`/books/${book.id}`, book)
  return response.data
}

export const updateReadingProgress = async (
  id: number,
  currentPage: number,
  shelf: Book['shelf'],
): Promise<Book> => {
  const response = await client.patch<Book>(`/books/${id}`, {currentPage, shelf})
  return response.data
}

export const deleteBook = async (id: number): Promise<void> => {
  await client.delete(`/books/${id}`)
}

export const getRequestErrorMessage = (error: unknown, action: string): string => {
  if (axios.isAxiosError<unknown>(error)) {
    if (!error.response) {
      return `Could not ${action}. Check that the library server is running with npm run server.`
    }

    const data = error.response.data
    if (
      typeof data === 'object'
      && data !== null
      && 'message' in data
      && typeof data.message === 'string'
    ) {
      return data.message
    }

    return `Could not ${action} (server returned ${error.response.status}).`
  }

  return `Could not ${action}. Please try again.`
}
