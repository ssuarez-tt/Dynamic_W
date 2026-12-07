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
   is for. Point out that the design is meant to feel like a reading journal,
   not a generic task list.
2. **The user story and the data — 30 seconds.** Show current page, total
   pages, note, author, genre, and shelf. Explain that current page is the
   field that serves the story.
3. **Live progress demo — 60 seconds.** Change a book's page, save it, and
   show the progress bar and page count update. Refresh the browser to show
   that the server kept the value.
4. **CRUD and discovery — 60 seconds.** Add a book, edit its details, search
   for it, switch shelves, and remove it. Mention that filtering and totals
   are derived from book data.
5. **States and phone layout — 45 seconds.** Show the loading/empty/error
   treatment if available. Use a narrow viewport and point out the stacked
   navigation and book controls. If time allows, stop JSON Server and
   demonstrate the useful error message.
6. **Code walkthrough — 75 seconds.** Trace `BookCard` → `saveReadingProgress`
   → `PATCH /books/:id` → the fulfilled case in `booksSlice`. Then show
   `selectVisibleBooks` and `selectReadingStats`, and explain why those
   values are derived rather than stored.
7. **Reflection and next step — 20 seconds.** Mention the design choices
   learned from the midterm: `PATCH` for partial updates, waiting for the
   server before changing saved state, and a per-book saving map. Close with
   the next step: a hosted, validated, user-scoped API.

## Run before presenting

Start these in separate terminals from this project directory:

```powershell
npm run server
npm run dev
```

Use the seeded sample books from `db.json`. Check the progress save and page
refresh before class, and check the layout at phone width.
