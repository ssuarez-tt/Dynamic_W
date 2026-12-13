import type {Book, BookDraft} from '../types'

const exportFormat = 'margins-reading-list'
const maximumImportedBooks = 500

const isRecord = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
)

const toBookDraft = (value: unknown, index: number): BookDraft => {
  if (!isRecord(value)) throw new Error(`Book ${index + 1} must be an object.`)

  const title = typeof value.title === 'string' ? value.title.trim() : ''
  const author = typeof value.author === 'string' ? value.author.trim() : ''
  const genre = typeof value.genre === 'string' ? value.genre.trim() : ''
  const currentPage = value.currentPage
  const totalPages = value.totalPages
  const shelf = value.shelf
  const note = value.note

  if (!title || !author || !genre) {
    throw new Error(`Book ${index + 1} needs a title, author, and genre.`)
  }
  if (
    !Number.isSafeInteger(currentPage)
    || !Number.isSafeInteger(totalPages)
    || (currentPage as number) < 0
    || (totalPages as number) < 1
    || (currentPage as number) > (totalPages as number)
  ) {
    throw new Error(`Book ${index + 1} has invalid page counts.`)
  }
  if (shelf !== 'reading' && shelf !== 'planned') {
    throw new Error(`Book ${index + 1} has an invalid shelf.`)
  }
  if (note !== undefined && typeof note !== 'string') {
    throw new Error(`Book ${index + 1} has an invalid note.`)
  }

  return {
    title,
    author,
    genre,
    currentPage: currentPage as number,
    totalPages: totalPages as number,
    shelf,
    note: typeof note === 'string' ? note : '',
  }
}

export const createBookExport = (books: Book[]) => ({
  format: exportFormat,
  version: 1,
  exportedAt: new Date().toISOString(),
  books: books.map(({title, author, genre, currentPage, totalPages, shelf, note}) => ({
    title,
    author,
    genre,
    currentPage,
    totalPages,
    shelf,
    note,
  })),
})

export const parseBookImport = (contents: string): BookDraft[] => {
  let parsed: unknown
  try {
    parsed = JSON.parse(contents)
  } catch {
    throw new Error('This file is not valid JSON.')
  }

  let books: unknown[]
  if (Array.isArray(parsed)) {
    books = parsed
  } else if (isRecord(parsed) && parsed.format === exportFormat && parsed.version === 1 && Array.isArray(parsed.books)) {
    books = parsed.books
  } else {
    throw new Error('Choose a Margins reading-list JSON file.')
  }

  if (books.length === 0) throw new Error('This file does not contain any books.')
  if (books.length > maximumImportedBooks) {
    throw new Error(`A file can contain at most ${maximumImportedBooks} books.`)
  }

  return books.map(toBookDraft)
}

export const downloadBookExport = (books: Book[]) => {
  const blob = new Blob([JSON.stringify(createBookExport(books), null, 2)], {type: 'application/json'})
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `margins-reading-list-${new Date().toISOString().slice(0, 10)}.json`
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
