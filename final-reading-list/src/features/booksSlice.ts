import {createAsyncThunk, createSlice} from '@reduxjs/toolkit'
import * as api from '../api'
import type {RootState} from '../store'
import type {Book, BookDraft} from '../types'

interface BooksState {
  items: Book[]
  userId: number | null
  isLoading: boolean
  savingById: Record<number, boolean>
  deletingById: Record<number, boolean>
  error: string | null
}

interface ThunkConfig {
  state: RootState
  rejectValue: string
}

const initialState: BooksState = {
  items: [],
  userId: null,
  isLoading: true,
  savingById: {},
  deletingById: {},
  error: null,
}

export const loadBooks = createAsyncThunk<Book[], number, ThunkConfig>(
  'books/load',
  async (_userId, {rejectWithValue}) => {
    try {
      return await api.fetchBooks()
    } catch (error) {
      console.error('Loading books failed:', error)
      return rejectWithValue(api.getRequestErrorMessage(error, 'load books'))
    }
  },
)

export const addBook = createAsyncThunk<Book, BookDraft, ThunkConfig>(
  'books/add',
  async (book, {rejectWithValue}) => {
    try {
      return await api.createBook(book)
    } catch (error) {
      console.error('Creating a book failed:', error)
      return rejectWithValue(api.getRequestErrorMessage(error, 'add this book'))
    }
  },
)

export const saveBook = createAsyncThunk<Book, Book, ThunkConfig>(
  'books/save',
  async (book, {rejectWithValue}) => {
    try {
      return await api.updateBook(book)
    } catch (error) {
      console.error('Updating a book failed:', error)
      return rejectWithValue(api.getRequestErrorMessage(error, 'update this book'))
    }
  },
)

export const saveReadingProgress = createAsyncThunk<
  Book,
  {id: number; currentPage: number},
  ThunkConfig
>(
  'books/saveProgress',
  async ({id, currentPage}, {getState, rejectWithValue}) => {
    const book = getState().books.items.find((item) => item.id === id)
    if (!book) {
      return rejectWithValue('This book is no longer in your library.')
    }

    const shelf = currentPage > 0 ? 'reading' : book.shelf

    try {
      return await api.updateReadingProgress(id, currentPage, shelf)
    } catch (error) {
      console.error('Saving reading progress failed:', error)
      return rejectWithValue(api.getRequestErrorMessage(error, 'save your reading progress'))
    }
  },
)

export const removeBook = createAsyncThunk<number, number, ThunkConfig>(
  'books/remove',
  async (id, {rejectWithValue}) => {
    try {
      await api.deleteBook(id)
      return id
    } catch (error) {
      console.error('Deleting a book failed:', error)
      return rejectWithValue(api.getRequestErrorMessage(error, 'remove this book'))
    }
  },
)

const booksSlice = createSlice({
  name: 'books',
  initialState,
  reducers: {
    booksCleared(state) {
      state.items = []
      state.userId = null
      state.isLoading = false
      state.savingById = {}
      state.deletingById = {}
      state.error = null
    },
    errorDismissed(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadBooks.pending, (state, action) => {
        state.userId = action.meta.arg
        state.items = []
        state.savingById = {}
        state.deletingById = {}
        state.isLoading = true
        state.error = null
      })
      .addCase(loadBooks.fulfilled, (state, action) => {
        if (state.userId !== action.meta.arg) return
        state.items = action.payload
        state.isLoading = false
      })
      .addCase(loadBooks.rejected, (state, action) => {
        if (state.userId !== action.meta.arg) return
        state.isLoading = false
        state.error = action.payload ?? action.error.message ?? 'Could not load the library.'
      })
      .addCase(addBook.pending, (state) => {
        state.error = null
      })
      .addCase(addBook.fulfilled, (state, action) => {
        if (state.userId !== action.payload.userId) return
        state.items.unshift(action.payload)
      })
      .addCase(addBook.rejected, (state, action) => {
        state.error = action.payload ?? action.error.message ?? 'Could not add this book.'
      })
      .addCase(saveBook.pending, (state, action) => {
        state.savingById[action.meta.arg.id] = true
        state.error = null
      })
      .addCase(saveBook.fulfilled, (state, action) => {
        const index = state.items.findIndex((book) => book.id === action.payload.id)
        if (index !== -1) state.items[index] = action.payload
        state.savingById[action.meta.arg.id] = false
      })
      .addCase(saveBook.rejected, (state, action) => {
        state.savingById[action.meta.arg.id] = false
        state.error = action.payload ?? action.error.message ?? 'Could not update this book.'
      })
      .addCase(saveReadingProgress.pending, (state, action) => {
        state.savingById[action.meta.arg.id] = true
        state.error = null
      })
      .addCase(saveReadingProgress.fulfilled, (state, action) => {
        const index = state.items.findIndex((book) => book.id === action.payload.id)
        if (index !== -1) state.items[index] = action.payload
        state.savingById[action.meta.arg.id] = false
      })
      .addCase(saveReadingProgress.rejected, (state, action) => {
        state.savingById[action.meta.arg.id] = false
        state.error = action.payload ?? action.error.message ?? 'Could not save your progress.'
      })
      .addCase(removeBook.pending, (state, action) => {
        state.deletingById[action.meta.arg] = true
        state.error = null
      })
      .addCase(removeBook.fulfilled, (state, action) => {
        state.items = state.items.filter((book) => book.id !== action.payload)
        delete state.deletingById[action.payload]
      })
      .addCase(removeBook.rejected, (state, action) => {
        state.deletingById[action.meta.arg] = false
        state.error = action.payload ?? action.error.message ?? 'Could not remove this book.'
      })
  },
})

export const {booksCleared, errorDismissed} = booksSlice.actions
export const selectBooks = (state: RootState) => state.books.items
export const selectBooksLoading = (state: RootState) => state.books.isLoading
export const selectSavingById = (state: RootState) => state.books.savingById
export const selectDeletingById = (state: RootState) => state.books.deletingById
export const selectBooksError = (state: RootState) => state.books.error

export default booksSlice.reducer
