import {useEffect, useId, useState} from 'react'
import {createPortal} from 'react-dom'
import {translateNote, type NoteTranslation} from '../api'
import type {Book} from '../types'

interface BookInfoProps {
  book: Book
  onClose: () => void
}

const translationLanguages = [
  {code: 'zh-CN', name: '简体中文'},
  {code: 'zh-TW', name: '繁體中文'},
  {code: 'en', name: 'English'},
  {code: 'ja', name: '日本語'},
  {code: 'ko', name: '한국어'},
  {code: 'fr', name: 'Français'},
  {code: 'es', name: 'Español'},
  {code: 'de', name: 'Deutsch'},
  {code: 'it', name: 'Italiano'},
  {code: 'pt', name: 'Português'},
  {code: 'ru', name: 'Русский'},
  {code: 'ar', name: 'العربية'},
]

const BookInfo = ({book, onClose}: BookInfoProps) => {
  const id = useId()
  const [targetLanguage, setTargetLanguage] = useState('zh-CN')
  const [translation, setTranslation] = useState<NoteTranslation | null>(null)
  const [translationError, setTranslationError] = useState('')
  const [isTranslating, setIsTranslating] = useState(false)
  const isFinished = book.currentPage >= book.totalPages
  const shelfLabel = isFinished ? 'Finished' : book.shelf === 'planned' ? 'Want to read' : 'Reading'

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isTranslating) onClose()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isTranslating, onClose])

  const handleTranslate = async () => {
    if (!book.note.trim()) return

    setIsTranslating(true)
    setTranslationError('')
    setTranslation(null)
    try {
      setTranslation(await translateNote(book.note, targetLanguage))
    } catch (error) {
      setTranslationError(error instanceof Error ? error.message : 'Translation failed. Please try again.')
    } finally {
      setIsTranslating(false)
    }
  }

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isTranslating) onClose()
      }}
    >
      <section className="book-modal book-info-modal" role="dialog" aria-modal="true" aria-labelledby={`${id}-heading`}>
        <div className="modal-heading">
          <div>
            <p className="eyebrow">BOOK DETAILS</p>
            <h2 id={`${id}-heading`}>{book.title}</h2>
          </div>
          <button type="button" className="icon-button modal-close" onClick={onClose} disabled={isTranslating} aria-label="Close book information">
            ×
          </button>
        </div>

        <dl className="book-info-grid">
          <div className="book-info-item"><dt>Author</dt><dd>{book.author}</dd></div>
          <div className="book-info-item"><dt>Genre</dt><dd>{book.genre}</dd></div>
          <div className="book-info-item"><dt>Shelf</dt><dd>{shelfLabel}</dd></div>
          <div className="book-info-item"><dt>Progress</dt><dd>{book.currentPage} of {book.totalPages} pages</dd></div>
        </dl>

        <section className="book-info-note" aria-labelledby={`${id}-note-heading`}>
          <h3 id={`${id}-note-heading`}>Your note</h3>
          <p>{book.note || 'No note has been added for this book.'}</p>
        </section>

        {book.note.trim() && (
          <section className="translation-section" aria-labelledby={`${id}-translation-heading`}>
            <h3 id={`${id}-translation-heading`}>Translate note</h3>
            <label className="form-field" htmlFor={`${id}-language`}>
              <span>Translate to</span>
              <select
                id={`${id}-language`}
                value={targetLanguage}
                disabled={isTranslating}
                onChange={(event) => {
                  setTargetLanguage(event.target.value)
                  setTranslation(null)
                  setTranslationError('')
                }}
              >
                {translationLanguages.map(({code, name}) => (
                  <option key={code} value={code}>{name}</option>
                ))}
              </select>
            </label>
            <p className="translation-privacy">
              Translation sends this note to Google Translate. Do not translate private or sensitive notes.
            </p>
            <button type="button" className="button button-primary" onClick={() => void handleTranslate()} disabled={isTranslating}>
              {isTranslating ? 'Translating…' : 'Translate note'}
            </button>
            {translationError && <p className="form-error" role="alert">{translationError}</p>}
            {translation && (
              <div className="translation-result" aria-live="polite">
                <strong>{translationLanguages.find(({code}) => code === translation.targetLanguage)?.name ?? 'Translation'}</strong>
                <p>{translation.translatedText}</p>
              </div>
            )}
          </section>
        )}
      </section>
    </div>,
    document.body,
  )
}

export default BookInfo
