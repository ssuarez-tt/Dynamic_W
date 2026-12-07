import {createSlice, type PayloadAction} from '@reduxjs/toolkit'
import type {LibraryFilter} from '../types'

interface UiState {
  filter: LibraryFilter
  search: string
}

const initialState: UiState = {
  filter: 'all',
  search: '',
}

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    filterChanged(state, action: PayloadAction<LibraryFilter>) {
      state.filter = action.payload
    },
    searchChanged(state, action: PayloadAction<string>) {
      state.search = action.payload
    },
  },
})

export const {filterChanged, searchChanged} = uiSlice.actions
export default uiSlice.reducer
