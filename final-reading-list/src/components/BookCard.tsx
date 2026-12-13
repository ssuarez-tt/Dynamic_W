import {useEffect, useState, type FormEvent} from 'react'
import {saveReadingProgress, selectDeletingById, selectSavingById} from '../features/booksSlice'
import {useAppDispatch, useAppSelector} from '../hooks'
import type {Book} from '../types'
import BookInfo from './BookInfo'

interface BookCardProps {
  book: Book
  onDelete: () => void
  onEdit: () => void
}

const BookCard = ({book, onDelete, onEdit}: BookCardProps) => {
  const dispatch = useAppDispatch()
  const savingById = useAppSelector(selectSavingById)
  const deletingById = useAppSelector(selectDeletingById)
  const [pageInput, setPageInput] = useState(String(book.currentPage))
  const [pageError, setPageError] = useState('')
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [infoOpen, setInfoOpen] = useState(false)
  const isSaving = Boolean(savingById[book.id])
  const isDeleting = Boolean(deletingById[book.id])
  const progress = Math.min(100, Math.round((book.currentPage / book.totalPages) * 100))
  const finished = book.currentPage >= book.totalPages
  const shelfLabel = finished ? 'Finished' : book.shelf === 'planned' ? 'On your list' : 'Reading'
  const genreClass = genreCoverClass(book.genre)
  const pageNumber = Number(pageInput)
  const unchanged = pageInput.trim() !== '' && pageNumber === book.currentPage

  useEffect(() => {
    setPageInput(String(book.currentPage))
  }, [book.currentPage])

  const handleProgressSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (
      pageInput.trim() === ''
      || !Number.isSafeInteger(pageNumber)
      || pageNumber < 0
      || pageNumber > book.totalPages
    ) {
      setPageError(`Enter a whole page from 0 to ${book.totalPages}.`)
      return
    }

    try {
      await dispatch(saveReadingProgress({id: book.id, currentPage: pageNumber})).unwrap()
      setPageError('')
    } catch {
      setPageInput(String(book.currentPage))
      setPageError(`Not saved. Your last saved page is still ${book.currentPage}.`)
    }
  }

  const handleDelete = () => {
    onDelete()
    setConfirmingDelete(false)
  }

  return (
    <article className={`book-card${isDeleting ? ' book-card--deleting' : ''}`}>
      <div className={`book-cover ${genreClass}`} role="img" aria-label={`${book.genre} cover artwork for ${book.title}`}>
        <span className="cover-topline">{book.genre}</span>
        <span className="cover-rule" />
        <strong>{book.title}</strong>
        <span className="cover-author">{book.author}</span>
        <span className="cover-seal" aria-hidden="true">M</span>
      </div>

      <div className="book-content">
        <div className="book-card-topline">
          <span className={`status-pill${finished ? ' status-pill--finished' : book.shelf === 'planned' ? ' status-pill--planned' : ''}`}>
            <span className="status-dot" aria-hidden="true" />
            {shelfLabel}
          </span>
          <button type="button" className="icon-button info-icon" onClick={() => setInfoOpen(true)} aria-label={`Book information for ${book.title}`}>
            <span aria-hidden="true">i</span>
          </button>
        </div>

        <h3 className="book-title">{book.title}</h3>
        <p className="book-author">by {book.author}</p>

        <div className="progress-heading">
          <span>YOUR PROGRESS</span>
          <strong>{progress}%</strong>
        </div>
        <div
          className="progress-track"
          role="progressbar"
          aria-label={`Reading progress for ${book.title}`}
          aria-valuemin={0}
          aria-valuemax={book.totalPages}
          aria-valuenow={book.currentPage}
        >
          <span className={finished ? 'progress-fill progress-fill--finished' : 'progress-fill'} style={{width: `${progress}%`}} />
        </div>
        <p className="page-caption">{book.currentPage.toLocaleString()} <span>of</span> {book.totalPages.toLocaleString()} pages</p>

        <form className="progress-form" onSubmit={handleProgressSave}>
          <label htmlFor={`page-${book.id}`}>Pick up at</label>
          <div className="progress-controls">
            <input
              id={`page-${book.id}`}
              type="number"
              inputMode="numeric"
              min="0"
              max={book.totalPages}
              step="1"
              value={pageInput}
              aria-invalid={Boolean(pageError)}
              aria-describedby={pageError ? `page-error-${book.id}` : undefined}
              onChange={(event) => {
                setPageInput(event.target.value)
                setPageError('')
              }}
            />
            <button type="submit" className="button button-save" disabled={isSaving || unchanged}>
              {isSaving ? 'Saving…' : 'Save page'}
            </button>
          </div>
        </form>

        {pageError && <p id={`page-error-${book.id}`} className="field-error" role="alert">{pageError}</p>}

        {book.note && <p className="book-note">“{book.note}”</p>}

        <div className="book-actions">
          <button type="button" className="text-button" onClick={onEdit}>Edit details</button>
          {confirmingDelete ? (
            <span className="delete-confirmation">
              <span>Remove?</span>
              <button type="button" className="text-button text-button--danger" onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? 'Removing…' : 'Yes'}
              </button>
              <button type="button" className="text-button" onClick={() => setConfirmingDelete(false)}>Cancel</button>
            </span>
          ) : (
            <button type="button" className="text-button text-button--muted" onClick={() => setConfirmingDelete(true)}>
              Remove
            </button>
          )}
        </div>
      </div>
      {infoOpen && <BookInfo book={book} onClose={() => setInfoOpen(false)} />}
    </article>
  )
}

const genreCoverClass = (genre: string): string => {
  const normalizedGenre = genre.toLocaleLowerCase()
  if (normalizedGenre.includes('fiction')) return 'book-cover--blue'
  if (normalizedGenre.includes('nature')) return 'book-cover--green'
  if (normalizedGenre.includes('art') || normalizedGenre.includes('visual')) return 'book-cover--terracotta'
  if (normalizedGenre.includes('memoir') || normalizedGenre.includes('creative')) return 'book-cover--gold'
  if (normalizedGenre.includes('science') || normalizedGenre.includes('history') || normalizedGenre.includes('poetry')) return 'book-cover--plum'
  return 'book-cover--blue'
}

export default BookCard
