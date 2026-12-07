# Margins — your reading room

Margins is a personal reading tracker for people who move between several
books at once. It keeps reading progress, a short personal note, and the books
someone hopes to read next in one quiet, responsive library.

## User story

> As a reader who is working through several books, I want to save the current
> page, total page count, and a note for each book, so I can see my progress,
> remember where I left off, and quickly continue reading.

The story drives the main interaction: each book shows its progress and has an
inline page control. Saving a page updates the server and the progress display;
the value is still there after a refresh. Titles, authors, genres, shelf
placement, page counts, and notes can also be added and edited.

## Run locally

Use two terminals in this directory:

```powershell
npm install
```

Terminal 1 — the JSON Server API:

```powershell
npm run server
```

Terminal 2 — the Vite app:

```powershell
npm run dev
```

Open the local URL printed by Vite. The API is at `http://localhost:3001/books`.
JSON Server persists changes to `db.json`.

To check the TypeScript and production build:

```powershell
npm run typecheck
npm run build
```

## What it does

- Create, read, edit, and remove books; server changes remain after refresh.
- Save a current page inline, with whole-number and total-page validation.
- See a progress bar and derived percentage for every book.
- Keep a planned shelf and a currently-reading shelf. A book is considered
  finished when its current page reaches its total page count.
- Search by title, author, or genre and filter by shelf.
- See derived counts for reading, planned, finished, and total pages read.
- Add and edit optional notes without sending them to any translation service.
- Use loading, empty, and actionable error states; a failed request does not
  pretend that a change succeeded.
- Use the library at phone width, with responsive cards and large touch
  controls.

## State and data flow

The app uses Redux Toolkit rather than Context because book data and the
request lifecycle are shared by the library, filters, create/edit form, and
individual book cards. `booksSlice` owns server data, loading/error state, and
per-book save/delete status. `uiSlice` owns the current search and shelf
filter. Each network operation is a `createAsyncThunk`; its pending,
fulfilled, and rejected actions update the store in `extraReducers`.

Temporary input values and whether the edit dialog is open stay local to the
components that own them. Progress percentages, finished status, filtered
books, and summary counts are derived from the stored book data rather than
duplicated in state. The per-row `savingById` map means saving one page does
not disable every other book.

`Book` and `BookDraft` types are shared by the API, store, thunks, and
components. TypeScript checks the code against those declarations; it does
not validate JSON received from the server at runtime. Business validation is
currently in the app, so a direct API request can bypass it.

The app intentionally stays on one screen: a focused reading library is a
better fit for this project than adding routes that do not serve the user
story.

## API

| Action | Request | Purpose |
| --- | --- | --- |
| Load | `GET /books` | Read the library |
| Create | `POST /books` | Add a complete book record |
| Edit details | `PUT /books/:id` | Replace a complete book record |
| Save progress | `PATCH /books/:id` | Update the current page and shelf without replacing other fields |
| Remove | `DELETE /books/:id` | Delete a book after the server confirms |

`api.http` contains example requests. The browser does not write to `db.json`
directly; Axios sends requests to JSON Server.

## Design and scope

The visual direction is a reading journal rather than a generic task manager:
warm paper tones, forest green navigation, typographic hierarchy, and
illustrated book covers made with CSS. Search, filters, progress, notes, and
the add/edit dialog are all part of the same small-screen-friendly library.

This is a local, single-reader prototype. It has no authentication or hosted
database, and JSON Server does not enforce the app's page-count rules. For a
deployed version, the API would need server-side validation and user-scoped
records.

## Build review

### Design checklist

- [x] Define a reader-focused user story before selecting the data fields.
- [x] Keep the original midterm in its own folder and build this project in a
      separate copy.
- [x] Give each book a controlled current-page field that is saved, visible,
      editable, and restored after refresh.
- [x] Keep full CRUD and meaningful loading, empty, and error states.
- [x] Separate server data, UI filters, and component-local form state.
- [x] Make counts and progress derived, not duplicated state.
- [x] Design the library for a narrow screen as well as a desktop.
- [x] Document how to run and present the app.

### What implementation made clearer

- A progress save must use `PATCH`; sending just a page with `PUT` could
  replace the rest of the book.
- The UI must wait for the server response before treating a save or delete
  as complete. A failed request keeps the last saved value visible.
- A single `isSaving` boolean would disable every row, so save status is keyed
  by book ID.
- A finished label and percentage can be calculated from current and total
  pages. Storing another completion flag would let those values disagree.
- The total-page value must be checked when saving a current page and when
  changing a book's page count.
- Types help keep code consistent but do not validate the data boundary;
  JSON Server could still return a record that violates the `Book` interface.

## If I had another week

I would move the data to a hosted API with server-side validation and
reader-specific accounts, then add a reading-goal view based on dates and
sessions. The current version keeps to the single-reader local API so the
core progress workflow remains easy to understand and demonstrate.

## Presentation

See [FINAL-PRESENTATION.md](./FINAL-PRESENTATION.md) for a five-minute demo
sequence and code walkthrough.
