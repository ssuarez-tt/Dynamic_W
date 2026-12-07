import {createSelector} from '@reduxjs/toolkit'
import type {RootState} from '../store'
import type {Book, ReadingStats} from '../types'
import {selectBooks} from './booksSlice'

const selectFilter = (state: RootState) => state.ui.filter
const selectSearch = (state: RootState) => state.ui.search

const isFinished = (book: Book) => book.currentPage >= book.totalPages

export const selectVisibleBooks = createSelector(
  [selectBooks, selectFilter, selectSearch],
  (books, filter, search) => {
    const query = search.trim().toLocaleLowerCase()

    return books
      .filter((book) => {
        if (filter === 'finished') return isFinished(book)
        if (filter === 'reading') return book.shelf === 'reading' && !isFinished(book)
        if (filter === 'planned') return book.shelf === 'planned' && !isFinished(book)
        return true
      })
      .filter((book) => (
        !query
        || book.title.toLocaleLowerCase().includes(query)
        || book.author.toLocaleLowerCase().includes(query)
        || book.genre.toLocaleLowerCase().includes(query)
      ))
      .sort((first, second) => first.title.localeCompare(second.title))
  },
)

export const selectReadingStats = createSelector(
  [selectBooks],
  (books): ReadingStats => ({
    total: books.length,
    reading: books.filter((book) => book.shelf === 'reading' && !isFinished(book)).length,
    planned: books.filter((book) => book.shelf === 'planned' && !isFinished(book)).length,
    finished: books.filter(isFinished).length,
    pagesRead: books.reduce((total, book) => total + book.currentPage, 0),
  }),
)
