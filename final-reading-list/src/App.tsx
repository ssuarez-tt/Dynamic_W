import {useEffect, useState} from 'react'
import AuthScreen from './components/AuthScreen'
import BookCard from './components/BookCard'
import BookForm from './components/BookForm'
import BookTransferTools from './components/BookTransferTools'
import DeleteAccountDialog from './components/DeleteAccountDialog'
import {
  addBook,
  booksCleared,
  errorDismissed,
  loadBooks,
  removeBook,
  saveBook,
  selectBooks,
  selectBooksError,
  selectBooksLoading,
} from './features/booksSlice'
import {
  authErrorCleared,
  checkSession,
  deleteAccount as deleteAccountAction,
  selectAuthError,
  selectCurrentUser,
  selectIsAuthSubmitting,
  selectIsCheckingSession,
  signIn,
  signOut,
  signUp,
} from './features/authSlice'
import {selectReadingStats, selectVisibleBooks} from './features/selectors'
import {filterChanged, searchChanged} from './features/uiSlice'
import {useAppDispatch, useAppSelector} from './hooks'
import type {Book, BookDraft, LibraryFilter} from './types'

const App = () => {
  const dispatch = useAppDispatch()
  const books = useAppSelector(selectVisibleBooks)
  const allBooks = useAppSelector(selectBooks)
  const stats = useAppSelector(selectReadingStats)
  const filter = useAppSelector((state) => state.ui.filter)
  const search = useAppSelector((state) => state.ui.search)
  const currentUser = useAppSelector(selectCurrentUser)
  const isCheckingSession = useAppSelector(selectIsCheckingSession)
  const isAuthSubmitting = useAppSelector(selectIsAuthSubmitting)
  const authError = useAppSelector(selectAuthError)
  const booksError = useAppSelector(selectBooksError)
  const isLoading = useAppSelector(selectBooksLoading)
  const error = booksError
  const [formOpen, setFormOpen] = useState(false)
  const [editingBook, setEditingBook] = useState<Book | null>(null)
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false)

  useEffect(() => {
    void dispatch(checkSession())
  }, [dispatch])

  useEffect(() => {
    if (currentUser) void dispatch(loadBooks(currentUser.id))
    else if (!isCheckingSession) dispatch(booksCleared())
  }, [currentUser, dispatch, isCheckingSession])

  const handleSignIn = async (credentials: {email: string; password: string}) => {
    await dispatch(signIn(credentials)).unwrap()
  }

  const handleSignUp = async (details: {name: string; email: string; password: string}) => {
    await dispatch(signUp(details)).unwrap()
  }

  const handleSignOut = () => {
    void dispatch(signOut())
  }

  const handleDeleteAccount = async (password: string) => {
    await dispatch(deleteAccountAction(password)).unwrap()
  }

  const closeDeleteAccount = () => {
    dispatch(authErrorCleared())
    setDeleteAccountOpen(false)
  }

  const openNewBookForm = () => {
    setEditingBook(null)
    setFormOpen(true)
  }

  const closeBookForm = () => {
    setFormOpen(false)
    setEditingBook(null)
  }

  const handleSaveBook = async (draft: BookDraft) => {
    if (editingBook) {
      await dispatch(saveBook({...draft, id: editingBook.id, userId: editingBook.userId})).unwrap()
    } else await dispatch(addBook(draft)).unwrap()
    closeBookForm()
  }

  const handleImportBooks = async (drafts: BookDraft[]) => {
    let imported = 0
    for (const draft of drafts) {
      try {
        await dispatch(addBook(draft)).unwrap()
        imported += 1
      } catch (importError) {
        const details = typeof importError === 'string' ? importError : 'The server rejected the book.'
        throw new Error(`Imported ${imported} of ${drafts.length} books. ${details}`)
      }
    }
    return imported
  }

  const handleDeleteBook = (book: Book) => {
    void dispatch(removeBook(book.id))
  }

  const visibleCountLabel = books.length === 1 ? 'book' : 'books'

  if (isCheckingSession) {
    return <main className="auth-loading" role="status">Checking your session…</main>
  }

  if (!currentUser) {
    return (
      <AuthScreen
        error={authError}
        isSubmitting={isAuthSubmitting}
        onClearError={() => dispatch(authErrorCleared())}
        onSignIn={handleSignIn}
        onSignUp={handleSignUp}
      />
    )
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="/" aria-label="Margins home">
          <span className="brand-mark" aria-hidden="true">m</span>
          <span>margins<span className="brand-period">.</span></span>
        </a>
        <p className="sidebar-caption">YOUR PERSONAL READING ROOM</p>

        <nav className="shelf-nav" aria-label="Book shelves">
          <p className="nav-heading">YOUR SHELVES</p>
          <ShelfButton
            active={filter === 'all'}
            count={stats.total}
            label="All books"
            onClick={() => dispatch(filterChanged('all'))}
            symbol="▦"
          />
          <ShelfButton
            active={filter === 'reading'}
            count={stats.reading}
            label="Reading now"
            onClick={() => dispatch(filterChanged('reading'))}
            symbol="◷"
          />
          <ShelfButton
            active={filter === 'planned'}
            count={stats.planned}
            label="Want to read"
            onClick={() => dispatch(filterChanged('planned'))}
            symbol="＋"
          />
          <ShelfButton
            active={filter === 'finished'}
            count={stats.finished}
            label="Finished"
            onClick={() => dispatch(filterChanged('finished'))}
            symbol="✓"
          />
        </nav>

        <div className="sidebar-note">
          <span className="sidebar-note-mark" aria-hidden="true">✳</span>
          <p className="sidebar-note-title">A note to self</p>
          <p>Small reading sessions still move a story forward.</p>
        </div>

        <div className="sidebar-footer">
          <span className="reader-avatar" aria-hidden="true">{currentUser.name.slice(0, 1).toUpperCase()}</span>
          <span className="account-identity">
            <strong>{currentUser.name}</strong>
            <small>{currentUser.email}</small>
            {authError && <small className="account-error">{authError}</small>}
          </span>
          <div className="account-actions">
            <button type="button" className="account-logout" onClick={handleSignOut} disabled={isAuthSubmitting}>
              Sign out
            </button>
            <button
              type="button"
              className="account-delete"
              onClick={() => {
                dispatch(authErrorCleared())
                setDeleteAccountOpen(true)
              }}
              disabled={isAuthSubmitting}
            >
              Delete account
            </button>
          </div>
        </div>
      </aside>

      <div className="workspace">
        <header className="topbar">
          <div className="breadcrumb">
            <span>Library</span><span aria-hidden="true">/</span><strong>My shelves</strong>
          </div>
          <div className="topbar-actions">
            <label className="search-field">
              <span className="search-icon" aria-hidden="true">⌕</span>
              <span className="sr-only">Search books</span>
              <input
                type="search"
                value={search}
                onChange={(event) => dispatch(searchChanged(event.target.value))}
                placeholder="Search title, author, genre"
              />
            </label>
            <button type="button" className="button button-primary add-book-button" onClick={openNewBookForm}>
              <span aria-hidden="true">＋</span> Add a book
            </button>
          </div>
        </header>

        <main className="dashboard">
          <section className="welcome-section">
            <div>
              <p className="eyebrow">A LITTLE SPACE FOR BIG IDEAS</p>
              <h1>Your reading room<span className="heading-period">.</span></h1>
              <p className="welcome-copy">
                Keep your place, collect your thoughts, and make time for the next page.
              </p>
            </div>
            <div className="welcome-stamp" aria-hidden="true">
              <span>READ</span>
              <strong>slowly</strong>
              <span>LIVE FULLY</span>
            </div>
          </section>

          <section className="stats-grid" aria-label="Reading statistics">
            <StatCard label="IN PROGRESS" value={stats.reading} detail="books on your nightstand" tone="green" />
            <StatCard label="PAGES TURNED" value={stats.pagesRead.toLocaleString()} detail="across your whole shelf" tone="gold" />
            <StatCard label="FINISHED" value={stats.finished} detail="stories you carried through" tone="plum" />
          </section>

          {error && (
            <div className="error-banner" role="alert">
              <span className="error-symbol" aria-hidden="true">!</span>
              <p>{error}</p>
              {isLoading ? null : (
                <button
                  type="button"
                  className="button button-small"
                  onClick={() => void dispatch(loadBooks(currentUser.id))}
                >
                  Try again
                </button>
              )}
              <button
                type="button"
                className="icon-button error-dismiss"
                aria-label="Dismiss error"
                onClick={() => {
                  dispatch(errorDismissed())
                }}
              >
                ×
              </button>
            </div>
          )}

          <section className="library-section" aria-labelledby="library-heading">
            <div className="section-heading">
              <div>
                <p className="eyebrow">THE COLLECTION</p>
                <h2 id="library-heading">{filterHeading(filter)}</h2>
                <p className="section-subtitle">
                  {isLoading ? 'Gathering your books…' : `${books.length} ${visibleCountLabel} to return to`}
                </p>
              </div>
              <div className="section-heading-actions">
                <BookTransferTools books={allBooks} onImport={handleImportBooks} />
                <button type="button" className="button button-quiet" onClick={openNewBookForm}>
                  <span aria-hidden="true">＋</span> Add to shelf
                </button>
              </div>
            </div>

            {isLoading && stats.total === 0 ? (
              <div className="loading-state" role="status">
                <span className="loading-spinner" />
                <span>Opening your reading room…</span>
              </div>
            ) : books.length > 0 ? (
              <div className="book-grid">
                {books.map((book) => (
                  <BookCard
                    key={book.id}
                    book={book}
                    onEdit={() => {
                      setEditingBook(book)
                      setFormOpen(true)
                    }}
                    onDelete={() => handleDeleteBook(book)}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <span className="empty-illustration" aria-hidden="true">✳</span>
                <p className="eyebrow">{search ? 'NO MATCHES THIS TIME' : 'A FRESH PAGE'}</p>
                <h3>{search ? 'No books found.' : 'Your shelf is waiting.'}</h3>
                <p>
                  {search
                    ? 'Try another title, author, or genre.'
                    : 'Add a book to keep your place and make your next reading session easy to begin.'}
                </p>
                {search ? (
                  <button type="button" className="button button-quiet" onClick={() => dispatch(searchChanged(''))}>
                    Clear search
                  </button>
                ) : (
                  <button type="button" className="button button-primary" onClick={openNewBookForm}>
                    Add your first book
                  </button>
                )}
              </div>
            )}
          </section>

          <footer className="page-footer">
            <span>Made for the books you mean to come back to.</span>
            <span>One page at a time <span aria-hidden="true">✳</span></span>
          </footer>
        </main>
      </div>

      {formOpen && (
        <BookForm
          key={editingBook?.id ?? 'new-book'}
          book={editingBook ?? undefined}
          onClose={closeBookForm}
          onSave={handleSaveBook}
        />
      )}
      {deleteAccountOpen && (
        <DeleteAccountDialog
          email={currentUser.email}
          error={authError}
          isSubmitting={isAuthSubmitting}
          onCancel={closeDeleteAccount}
          onClearError={() => dispatch(authErrorCleared())}
          onConfirm={handleDeleteAccount}
        />
      )}
    </div>
  )
}

interface ShelfButtonProps {
  active: boolean
  count: number
  label: string
  onClick: () => void
  symbol: string
}

const ShelfButton = ({active, count, label, onClick, symbol}: ShelfButtonProps) => (
  <button
    type="button"
    className={`shelf-button${active ? ' is-active' : ''}`}
    onClick={onClick}
    aria-pressed={active}
  >
    <span className="shelf-symbol" aria-hidden="true">{symbol}</span>
    <span>{label}</span>
    <span className="shelf-count">{count}</span>
  </button>
)

interface StatCardProps {
  detail: string
  label: string
  tone: 'green' | 'gold' | 'plum'
  value: number | string
}

const StatCard = ({detail, label, tone, value}: StatCardProps) => (
  <article className={`stat-card stat-card--${tone}`}>
    <div className="stat-topline"><span>{label}</span><span className="stat-dot" aria-hidden="true" /></div>
    <strong className="stat-value">{value}</strong>
    <span className="stat-detail">{detail}</span>
  </article>
)

const filterHeading = (filter: LibraryFilter): string => {
  if (filter === 'reading') return 'Reading now'
  if (filter === 'planned') return 'Want to read'
  if (filter === 'finished') return 'Finished books'
  return 'All your books'
}

export default App
