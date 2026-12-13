import {useEffect, useState, type FormEvent} from 'react'
import {createPortal} from 'react-dom'

interface DeleteAccountDialogProps {
  email: string
  error: string | null
  isSubmitting: boolean
  onCancel: () => void
  onClearError: () => void
  onConfirm: (password: string) => Promise<void>
}

const DeleteAccountDialog = ({email, error, isSubmitting, onCancel, onClearError, onConfirm}: DeleteAccountDialogProps) => {
  const [password, setPassword] = useState('')

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isSubmitting) onCancel()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isSubmitting, onCancel])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    try {
      await onConfirm(password)
    } catch {
      setPassword('')
    }
  }

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSubmitting) onCancel()
      }}
    >
      <section className="book-modal delete-account-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-account-heading" aria-describedby="delete-account-copy">
        <p className="eyebrow">ACCOUNT REMOVAL</p>
        <h2 id="delete-account-heading">Delete your account?</h2>
        <p id="delete-account-copy">
          This permanently deletes <strong>{email}</strong> and all books in this account. This cannot be undone.
        </p>
        <form className="delete-account-form" onSubmit={handleSubmit}>
          <label htmlFor="delete-account-password">Confirm with your current password</label>
          <input
            id="delete-account-password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={128}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              if (error) onClearError()
            }}
            disabled={isSubmitting}
            autoFocus
          />
          {error && <p className="auth-error" role="alert">{error}</p>}
          <div className="delete-account-actions">
            <button type="button" className="button button-quiet" onClick={onCancel} disabled={isSubmitting}>Cancel</button>
            <button type="submit" className="button button-danger" disabled={isSubmitting}>
              {isSubmitting ? 'Deleting…' : 'Delete account'}
            </button>
          </div>
        </form>
      </section>
    </div>,
    document.body,
  )
}

export default DeleteAccountDialog
