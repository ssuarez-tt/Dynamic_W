import {useEffect, useId, useState, type FormEvent} from 'react'
import {createPortal} from 'react-dom'
import type {Book, BookDraft, BookShelf} from '../types'

interface BookFormProps {
  book?: Book
  onClose: () => void
  onSave: (draft: BookDraft) => Promise<void>
}

const BookForm = ({book, onClose, onSave}: BookFormProps) => {
  const id = useId()
  const [title, setTitle] = useState(book?.title ?? '')
  const [author, setAuthor] = useState(book?.author ?? '')
  const [genre, setGenre] = useState(book?.genre ?? 'Fiction')
  const [currentPage, setCurrentPage] = useState(String(book?.currentPage ?? 0))
  const [totalPages, setTotalPages] = useState(String(book?.totalPages ?? ''))
  const [shelf, setShelf] = useState<BookShelf>(book?.shelf ?? 'reading')
  const [note, setNote] = useState(book?.note ?? '')
  const [submitError, setSubmitError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isSubmitting, onClose])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const parsedCurrentPage = Number(currentPage)
    const parsedTotalPages = Number(totalPages)

    if (
      currentPage.trim() === ''
      || totalPages.trim() === ''
      || !Number.isSafeInteger(parsedCurrentPage)
      || !Number.isSafeInteger(parsedTotalPages)
      || parsedCurrentPage < 0
      || parsedTotalPages < 1
      || parsedCurrentPage > parsedTotalPages
    ) {
      setSubmitError('Enter whole page numbers. Current page must be between 0 and the total page count.')
      return
    }

    setSubmitError('')
    setIsSubmitting(true)
    try {
      await onSave({
        title: title.trim(),
        author: author.trim(),
        genre,
        currentPage: parsedCurrentPage,
        totalPages: parsedTotalPages,
        shelf: parsedCurrentPage > 0 ? 'reading' : shelf,
        note: note.trim(),
      })
    } catch (error) {
      setSubmitError(typeof error === 'string' ? error : 'Your book was not saved. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleShelfChange = (value: string) => {
    if (value === 'reading' || value === 'planned') setShelf(value)
  }

  return createPortal(
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !isSubmitting) onClose()
    }}>
      <section className="book-modal" role="dialog" aria-modal="true" aria-labelledby={`${id}-heading`}>
        <div className="modal-heading">
          <div>
            <p className="eyebrow">{book ? 'MAKE AN UPDATE' : 'A NEW CHAPTER'}</p>
            <h2 id={`${id}-heading`}>{book ? 'Edit this book' : 'Add to your shelf'}</h2>
          </div>
          <button type="button" className="icon-button modal-close" onClick={onClose} disabled={isSubmitting} aria-label="Close form">
            ×
          </button>
        </div>

        <form className="book-form" onSubmit={handleSubmit}>
          <div className="form-grid">
            <label className="form-field form-field--wide" htmlFor={`${id}-title`}>
              <span>Book title</span>
              <input
                id={`${id}-title`}
                autoFocus
                required
                maxLength={120}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="What are you reading?"
              />
            </label>
            <label className="form-field form-field--wide" htmlFor={`${id}-author`}>
              <span>Author</span>
              <input
                id={`${id}-author`}
                required
                maxLength={100}
                value={author}
                onChange={(event) => setAuthor(event.target.value)}
                placeholder="Who wrote it?"
              />
            </label>
            <label className="form-field" htmlFor={`${id}-genre`}>
              <span>Genre</span>
              <select id={`${id}-genre`} value={genre} onChange={(event) => setGenre(event.target.value)}>
                {['Fiction', 'Nature', 'Memoir', 'Science', 'Art', 'Design', 'History', 'Creative practice', 'Poetry', 'Other'].map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>
            <label className="form-field" htmlFor={`${id}-shelf`}>
              <span>Shelf</span>
              <select id={`${id}-shelf`} value={shelf} onChange={(event) => handleShelfChange(event.target.value)}>
                <option value="reading">Reading now</option>
                <option value="planned">Want to read</option>
              </select>
            </label>
            <label className="form-field" htmlFor={`${id}-current-page`}>
              <span>Current page</span>
              <input
                id={`${id}-current-page`}
                type="number"
                inputMode="numeric"
                required
                min="0"
                step="1"
                value={currentPage}
                onChange={(event) => setCurrentPage(event.target.value)}
              />
            </label>
            <label className="form-field" htmlFor={`${id}-total-pages`}>
              <span>Total pages</span>
              <input
                id={`${id}-total-pages`}
                type="number"
                inputMode="numeric"
                required
                min="1"
                max="50000"
                step="1"
                value={totalPages}
                onChange={(event) => setTotalPages(event.target.value)}
              />
            </label>
            <label className="form-field form-field--wide" htmlFor={`${id}-note`}>
              <span>A note to remember <small>Optional</small></span>
              <textarea
                id={`${id}-note`}
                rows={3}
                maxLength={500}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="A thought, a quote to look up, or where to begin next time…"
              />
            </label>
          </div>

          {submitError && <p className="form-error" role="alert">{submitError}</p>}

          <div className="modal-actions">
            <button type="button" className="button button-quiet" onClick={onClose} disabled={isSubmitting}>Cancel</button>
            <button type="submit" className="button button-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : book ? 'Save changes' : 'Add book'}
            </button>
          </div>
        </form>
      </section>
    </div>,
    document.body,
  )
}

export default BookForm
