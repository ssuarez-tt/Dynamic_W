import {createAsyncThunk, createSlice} from '@reduxjs/toolkit'
import * as api from '../api'
import type {LoginCredentials, RegistrationDetails} from '../api'
import type {User} from '../types'

interface AuthState {
  user: User | null
  isCheckingSession: boolean
  isSubmitting: boolean
  error: string | null
}

interface AuthThunkConfig {
  rejectValue: string
}

const initialState: AuthState = {
  user: null,
  isCheckingSession: true,
  isSubmitting: false,
  error: null,
}

export const checkSession = createAsyncThunk<User | null, void, AuthThunkConfig>(
  'auth/checkSession',
  async (_argument, {rejectWithValue}) => {
    try {
      return await api.getCurrentUser()
    } catch (error) {
      return rejectWithValue(api.getRequestErrorMessage(error, 'check your session'))
    }
  },
)

export const signIn = createAsyncThunk<User, LoginCredentials, AuthThunkConfig>(
  'auth/signIn',
  async (credentials, {rejectWithValue}) => {
    try {
      return await api.login(credentials)
    } catch (error) {
      return rejectWithValue(api.getRequestErrorMessage(error, 'sign in'))
    }
  },
)

export const signUp = createAsyncThunk<User, RegistrationDetails, AuthThunkConfig>(
  'auth/signUp',
  async (details, {rejectWithValue}) => {
    try {
      return await api.register(details)
    } catch (error) {
      return rejectWithValue(api.getRequestErrorMessage(error, 'create your account'))
    }
  },
)

export const signOut = createAsyncThunk<void, void, AuthThunkConfig>(
  'auth/signOut',
  async (_argument, {rejectWithValue}) => {
    try {
      await api.logout()
    } catch (error) {
      return rejectWithValue(api.getRequestErrorMessage(error, 'sign out'))
    }
  },
)

export const deleteAccount = createAsyncThunk<void, string, AuthThunkConfig>(
  'auth/deleteAccount',
  async (password, {rejectWithValue}) => {
    try {
      await api.deleteAccount(password)
    } catch (error) {
      return rejectWithValue(api.getRequestErrorMessage(error, 'delete your account'))
    }
  },
)

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    authErrorCleared(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(checkSession.pending, (state) => {
        state.isCheckingSession = true
        state.error = null
      })
      .addCase(checkSession.fulfilled, (state, action) => {
        state.user = action.payload
        state.isCheckingSession = false
      })
      .addCase(checkSession.rejected, (state, action) => {
        state.user = null
        state.isCheckingSession = false
        state.error = action.payload ?? action.error.message ?? 'Could not check your session.'
      })
      .addCase(signIn.pending, (state) => {
        state.isSubmitting = true
        state.error = null
      })
      .addCase(signIn.fulfilled, (state, action) => {
        state.user = action.payload
        state.isSubmitting = false
      })
      .addCase(signIn.rejected, (state, action) => {
        state.isSubmitting = false
        state.error = action.payload ?? action.error.message ?? 'Could not sign in.'
      })
      .addCase(signUp.pending, (state) => {
        state.isSubmitting = true
        state.error = null
      })
      .addCase(signUp.fulfilled, (state, action) => {
        state.user = action.payload
        state.isSubmitting = false
      })
      .addCase(signUp.rejected, (state, action) => {
        state.isSubmitting = false
        state.error = action.payload ?? action.error.message ?? 'Could not create your account.'
      })
      .addCase(signOut.pending, (state) => {
        state.isSubmitting = true
        state.error = null
      })
      .addCase(signOut.fulfilled, (state) => {
        state.user = null
        state.isSubmitting = false
      })
      .addCase(signOut.rejected, (state, action) => {
        state.isSubmitting = false
        state.error = action.payload ?? action.error.message ?? 'Could not sign out.'
      })
      .addCase(deleteAccount.pending, (state) => {
        state.isSubmitting = true
        state.error = null
      })
      .addCase(deleteAccount.fulfilled, (state) => {
        state.user = null
        state.isSubmitting = false
      })
      .addCase(deleteAccount.rejected, (state, action) => {
        state.isSubmitting = false
        state.error = action.payload ?? action.error.message ?? 'Could not delete your account.'
      })
  },
})

export const {authErrorCleared} = authSlice.actions
export const selectCurrentUser = (state: {auth: AuthState}) => state.auth.user
export const selectIsCheckingSession = (state: {auth: AuthState}) => state.auth.isCheckingSession
export const selectIsAuthSubmitting = (state: {auth: AuthState}) => state.auth.isSubmitting
export const selectAuthError = (state: {auth: AuthState}) => state.auth.error

export default authSlice.reducer
