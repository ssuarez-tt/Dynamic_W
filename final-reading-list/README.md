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

Install dependencies once:

```powershell
npm install
```

Run each service in its own terminal from this directory.

Terminal 1 — the account and book API:

```powershell
npm run server
```

Terminal 2 — the on-demand note translation proxy:

```powershell
npm run translation-server
```

Terminal 3 — the Vite app:

```powershell
npm run dev
```

Open the local URL printed by Vite. The account and book API listens on port
3001 and persists its data to `db.json`.

To check the TypeScript and production build:

```powershell
npm run typecheck
npm run build
```

## Test API error handling

1. Start the API, translation proxy, and Vite. Sign in and wait for the book
   list to load.
2. In the terminal running `npm run server`, press `Ctrl+C` to stop the API.
   Leave Vite running.
3. Change a book's current page and select **Save page**. The app should show a
   connection error, keep the last saved page, and report that the change was
   not saved.
4. Reload the browser to test the initial-load error. The library should show
   an error message and a **Try again** button.
5. Restart the API with `npm run server`, then select **Try again**. The
   books should load from `db.json`; the failed page change should not have
   been persisted.
6. To test translation errors, stop the translation proxy, open a book with a
   note, and select **Translate note**. The information panel should show a
   service error. Restart it with `npm run translation-server` and retry.

## What it does

- Create, read, edit, and remove books; server changes remain after refresh.
- Register, sign in, and sign out; the API scopes each book to its account.
- Delete an account after confirming its password; remove its books and sessions.
- Import and export a validated JSON book list; imports belong to the signed-in account.
- Save a current page inline, with whole-number and total-page validation.
- See a progress bar and derived percentage for every book.
- Keep a planned shelf and a currently-reading shelf. A book is considered
  finished when its current page reaches its total page count.
- Search by title, author, or genre and filter by shelf.
- See derived counts for reading, planned, finished, and total pages read.
- View book information and translate a note on demand.
- Use loading, empty, and actionable error states; a failed request does not
  pretend that a change succeeded.
- Use the library at phone width, with responsive cards and large touch
  controls.

## State and data flow

The app uses Redux Toolkit rather than Context because book data and the
request lifecycle are shared by the library, filters, create/edit form, and
individual book cards. `authSlice` owns the signed-in user and auth lifecycle.
`booksSlice` owns server data, loading/error state, and per-book save/delete
status. `uiSlice` owns the current search and shelf filter. The API associates
each book with a `userId` from the server-side session. Each network operation
is a `createAsyncThunk`; its pending,
fulfilled, and rejected actions update the store in `extraReducers`.

Temporary input values and whether the edit dialog is open stay local to the
components that own them. Progress percentages, finished status, filtered
books, and summary counts are derived from the stored book data rather than
duplicated in state. The per-row `savingById` map means saving one page does
not disable every other book.

`Book` and `BookDraft` types are shared by the API, store, thunks, and
components. TypeScript checks the code against those declarations; it does
not validate JSON received from the server at runtime. Business validation is
currently in the app, so a direct API request can bypass it. The API itself
enforces account ownership for book routes.

The app intentionally stays on one screen: a focused reading library is a
better fit for this project than adding routes that do not serve the user
story.

## API

| Action | Request | Purpose |
| --- | --- | --- |
| Register | `POST /auth/register` | Create an account and start a session |
| Sign in | `POST /auth/login` | Verify credentials and start a session |
| Session | `GET /auth/me`, `POST /auth/logout` | Restore or end the current session |
| Delete account | `DELETE /auth/account` | Verify password, then delete the account and its books |
| Load | `GET /books` | Read the signed-in user's library |
| Create | `POST /books` | Add a book to the signed-in user's library |
| Edit details | `PUT /books/:id` | Replace a complete book record |
| Save progress | `PATCH /books/:id` | Update the current page and shelf without replacing other fields |
| Remove | `DELETE /books/:id` | Delete a book after the server confirms |
| Translate note | `POST http://localhost:3002/api/translate` | Translate a selected note on demand |

`api.http` contains example requests. The browser does not write to `db.json`
directly; Axios sends requests to the local API server. Passwords are stored
as scrypt hashes in the ignored `server/users.json` file, and the server
returns only public account fields. Vite blocks direct reads of those local
data files. Sessions use an HttpOnly, SameSite cookie and are kept in memory,
so restarting the API logs everyone out.

Book-list transfer uses a versioned JSON file with book details, notes, and
reading progress. Export includes the signed-in account's entire library,
regardless of the current search or shelf filter; imported IDs and ownership
fields are ignored. Exports include private notes, so keep the file private.

Note translation uses the local proxy in `translation-server/`, which forwards
the selected note to the unofficial Google Translate service only after the
reader clicks **Translate note**. Translation results are not saved. Do not
translate private or sensitive notes; the proxy must be running for this
feature to work.

## Design and scope

The visual direction is a reading journal rather than a generic task manager:
warm paper tones, forest green navigation, typographic hierarchy, and
illustrated book covers made with CSS. Search, filters, progress, notes, and
the add/edit dialog are all part of the same small-screen-friendly library.

This is a local account prototype. The server verifies passwords and enforces
book ownership, but it does not yet include production controls such as
rate-limiting, email verification, HTTPS deployment, or persistent sessions.
The first account created claims the existing sample books; later accounts
start with an empty library. Use a production identity provider or harden the
server before deploying this publicly.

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
- [x] Add account registration, sign-in, and server-enforced book ownership.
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
- Types help keep code consistent but do not validate every API response;
  runtime validation is still needed at the data boundary.

## If I had another week

I would move the data to a hosted API with server-side validation and
reader-specific accounts, then add a reading-goal view based on dates and
sessions. The current version keeps account sessions in memory so the core
reading workflow remains easy to understand and demonstrate.
