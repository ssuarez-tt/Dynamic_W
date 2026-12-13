# Margins — final presentation

## Elevator pitch

Margins is a quiet reading room for readers who are juggling several books.
It remembers the page, the progress, and a personal note so it is easy to
settle back into a book.

## User story

> As a reader who is working through several books, I want to save the current
> page, total page count, and a note for each book, so I can see my progress,
> remember where I left off, and quickly continue reading.

## Five-minute presentation sequence

1. **Purpose and audience — 30 seconds.** Introduce Margins and the reader it
   is for. Show the sign-in/register screen, then point out that the design is
   meant to feel like a reading journal, not a generic task list.
2. **The user story and the data — 30 seconds.** Show current page, total
   pages, note, author, genre, and shelf. Explain that current page is the
   field that serves the story.
3. **Live progress demo — 60 seconds.** Change a book's page, save it, and
   show the progress bar and page count update. Refresh the browser to show
   that the server kept the value.
4. **Book details and discovery — 60 seconds.** Open a book's information,
   show its note, and optionally translate it. Then demonstrate search,
   shelves, and editing. Mention that filtering and totals are derived from
   book data and that the API scopes books to the signed-in account.
5. **States and phone layout — 45 seconds.** Show the loading/empty/error
   treatment. To reproduce the API error, follow the **Test API error
   handling** steps in `README.md`. Use a narrow viewport and point out the
   stacked navigation and book controls.
6. **Useful code — 75 seconds.** Present the reading-progress save handler
   below. Explain how it rejects invalid page numbers, waits for the server,
   and restores the last saved value if the request fails. Trace
   `saveReadingProgress` → `PATCH /books/:id` → the fulfilled case in
   `booksSlice`.
7. **Reflection and next step — 20 seconds.** Mention the design choices
   learned from the midterm: `PATCH` for partial updates, waiting for the
   server before changing saved state, and a per-book saving map. Close with
   the next step: persistent sessions and production authentication controls.

## A practical code example

This excerpt from `src/components/BookCard.tsx` protects the saved reading
position from invalid input and failed network requests:

```tsx
const pageNumber = Number(pageInput)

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
```

The thunk sends the update to the API. Redux replaces the stored book only
after the server confirms the save, so this handler can safely restore its
input to the last confirmed page on failure.

## Run before presenting

Start these in separate terminals from this project directory:

```powershell
npm run server
npm run translation-server
npm run dev
```
