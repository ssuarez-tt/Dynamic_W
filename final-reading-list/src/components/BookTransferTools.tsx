import {useRef, useState, type ChangeEvent} from 'react'
import {downloadBookExport, parseBookImport} from '../features/bookTransfer'
import type {Book, BookDraft} from '../types'

interface BookTransferToolsProps {
  books: Book[]
  onImport: (books: BookDraft[]) => Promise<number>
}

const BookTransferTools = ({books, onImport}: BookTransferToolsProps) => {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isImporting, setIsImporting] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setMessage('')
    setError('')
    if (file.size > 2 * 1024 * 1024) {
      setError('Choose a JSON file smaller than 2 MB.')
      return
    }

    setIsImporting(true)
    try {
      const drafts = parseBookImport(await file.text())
      const count = await onImport(drafts)
      setMessage(`Imported ${count} ${count === 1 ? 'book' : 'books'}.`)
    } catch (importError) {
      setError(importError instanceof Error ? importError.message : String(importError))
    } finally {
      setIsImporting(false)
    }
  }

  return (
    <div className="book-transfer-tools">
      <button
        type="button"
        className="button button-quiet book-transfer-button"
        onClick={() => {
          setError('')
          setMessage('')
          downloadBookExport(books)
        }}
      >
        Export JSON
      </button>
      <button
        type="button"
        className="button button-quiet book-transfer-button"
        onClick={() => inputRef.current?.click()}
        disabled={isImporting}
      >
        {isImporting ? 'Importing…' : 'Import JSON'}
      </button>
      <input
        ref={inputRef}
        className="book-transfer-file-input"
        type="file"
        accept=".json,application/json"
        aria-label="Choose a Margins reading-list JSON file"
        onChange={handleFileChange}
      />
      {(message || error) && <p className={error ? 'book-transfer-status is-error' : 'book-transfer-status'} role={error ? 'alert' : 'status'}>{error || message}</p>}
    </div>
  )
}

export default BookTransferTools
