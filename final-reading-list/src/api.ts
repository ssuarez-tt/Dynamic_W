import axios from 'axios'
import type {Book, BookDraft, User} from './types'

const apiHost = typeof window === 'undefined' ? 'localhost' : window.location.hostname
const client = axios.create({
  baseURL: `http://${apiHost}:3001`,
  headers: {'Content-Type': 'application/json'},
  withCredentials: true,
})

export interface LoginCredentials {
  email: string
  password: string
}

export interface RegistrationDetails extends LoginCredentials {
  name: string
}

export const getCurrentUser = async (): Promise<User | null> => {
  try {
    const response = await client.get<User>('/auth/me')
    return response.data
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 401) return null
    throw error
  }
}

export const login = async (credentials: LoginCredentials): Promise<User> => {
  const response = await client.post<User>('/auth/login', credentials)
  return response.data
}

export const register = async (details: RegistrationDetails): Promise<User> => {
  const response = await client.post<User>('/auth/register', details)
  return response.data
}

export const logout = async (): Promise<void> => {
  await client.post('/auth/logout')
}

export const deleteAccount = async (password: string): Promise<void> => {
  await client.delete('/auth/account', {data: {password}})
}

export const fetchBooks = async (): Promise<Book[]> => {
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

export interface NoteTranslation {
  translatedText: string
  targetLanguage: string
  detectedLanguage: string
}

export const translateNote = async (
  text: string,
  targetLanguage: string,
): Promise<NoteTranslation> => {
  try {
    const response = await axios.post<unknown>('http://localhost:3002/api/translate', {
      text,
      targetLanguage,
    })
    const data = response.data
    if (
      typeof data !== 'object'
      || data === null
      || !('translatedText' in data)
      || typeof data.translatedText !== 'string'
      || !('targetLanguage' in data)
      || typeof data.targetLanguage !== 'string'
    ) {
      throw new Error('Translation service returned an invalid response.')
    }

    return {
      translatedText: data.translatedText,
      targetLanguage: data.targetLanguage,
      detectedLanguage: 'detectedLanguage' in data && typeof data.detectedLanguage === 'string'
        ? data.detectedLanguage
        : '',
    }
  } catch (error) {
    if (error instanceof Error && !axios.isAxiosError(error)) throw error
    if (axios.isAxiosError<unknown>(error)) {
      const data = error.response?.data
      if (
        typeof data === 'object'
        && data !== null
        && 'error' in data
        && typeof data.error === 'string'
      ) {
        throw new Error(data.error)
      }
      if (!error.response) {
        throw new Error('Translation service unavailable. Start it with npm run translation-server.')
      }
      throw new Error(`Translation failed (server returned ${error.response.status}).`)
    }
    throw new Error('Translation failed. Please try again.')
  }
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
