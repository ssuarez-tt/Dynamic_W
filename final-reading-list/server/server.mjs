import {randomBytes, scrypt as scryptCallback, timingSafeEqual} from 'node:crypto'
import {createRequire} from 'node:module'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
import {dirname, resolve} from 'node:path'
import {promisify} from 'node:util'

const require = createRequire(import.meta.url)
const jsonServer = require('json-server')
const scrypt = promisify(scryptCallback)
const port = Number(process.env.PORT || 3001)
const databaseFile = process.env.DB_FILE || resolve('db.json')
const usersFile = process.env.USERS_FILE || resolve('server/users.json')
const sessionCookie = 'margins_session'
const sessionDurationMs = 8 * 60 * 60 * 1000
const allowedOrigins = new Set([
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:4173',
  'http://127.0.0.1:4173',
])
const sessions = new Map()
const server = jsonServer.create()
const router = jsonServer.router(databaseFile)
const database = router.db
let userMutationQueue = Promise.resolve()

const sendJson = (response, status, body) => {
  response.writeHead(status, {'Content-Type': 'application/json; charset=utf-8'})
  response.end(JSON.stringify(body))
}

const publicUser = (user) => ({id: user.id, name: user.name, email: user.email})

const readUsers = async () => {
  try {
    const users = JSON.parse(await readFile(usersFile, 'utf8'))
    return Array.isArray(users) ? users : []
  } catch (error) {
    if (error.code === 'ENOENT') return []
    throw error
  }
}

const writeUsers = async (users) => {
  await mkdir(dirname(usersFile), {recursive: true})
  await writeFile(usersFile, JSON.stringify(users, null, 2), 'utf8')
}

const withUserMutationLock = (operation) => {
  const result = userMutationQueue.then(operation, operation)
  userMutationQueue = result.then(() => undefined, () => undefined)
  return result
}

const parseCookies = (header = '') => Object.fromEntries(
  header.split(';').map((part) => {
    const separator = part.indexOf('=')
    if (separator < 0) return ['', '']
    const name = part.slice(0, separator).trim()
    const value = part.slice(separator + 1).trim()
    try {
      return [name, decodeURIComponent(value)]
    } catch {
      return [name, value]
    }
  }).filter(([name]) => name),
)

const createSession = (user, request, response) => {
  const previousToken = parseCookies(request.headers.cookie)[sessionCookie]
  if (previousToken) sessions.delete(previousToken)
  const token = randomBytes(32).toString('hex')
  sessions.set(token, {userId: user.id, expiresAt: Date.now() + sessionDurationMs})
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  response.setHeader('Set-Cookie', `${sessionCookie}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${sessionDurationMs / 1000}${secure}`)
}

const clearSessionCookie = (response) => {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : ''
  response.setHeader('Set-Cookie', `${sessionCookie}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secure}`)
}

const getSessionUser = async (request) => {
  const token = parseCookies(request.headers.cookie)[sessionCookie]
  const session = token ? sessions.get(token) : null
  if (!session) return null
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token)
    return null
  }
  return (await readUsers()).find((user) => user.id === session.userId) ?? null
}

const startSession = (user, request, response, status) => {
  createSession(user, request, response)
  sendJson(response, status, publicUser(user))
}

server.use((request, response, next) => {
  const origin = request.headers.origin
  if (origin && allowedOrigins.has(origin)) {
    response.setHeader('Access-Control-Allow-Origin', origin)
    response.setHeader('Access-Control-Allow-Credentials', 'true')
    response.setHeader('Vary', 'Origin')
  }
  if (request.method === 'OPTIONS') {
    response.writeHead(204, {
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    })
    response.end()
    return
  }
  next()
})

server.use(jsonServer.bodyParser)

server.use(async (request, response, next) => {
  try {
    const path = request.path

    if (path === '/auth/register' && request.method === 'POST') {
      const name = typeof request.body?.name === 'string' ? request.body.name.trim() : ''
      const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : ''
      const password = typeof request.body?.password === 'string' ? request.body.password : ''
      if (!name || name.length > 40) {
        sendJson(response, 400, {message: 'Enter a name between 1 and 40 characters.'})
        return
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        sendJson(response, 400, {message: 'Enter a valid email address.'})
        return
      }
      if (password.length < 8 || password.length > 128) {
        sendJson(response, 400, {message: 'Password must be between 8 and 128 characters.'})
        return
      }

      const salt = randomBytes(16).toString('hex')
      const passwordHash = (await scrypt(password, salt, 64)).toString('hex')
      const result = await withUserMutationLock(async () => {
        const users = await readUsers()
        if (users.some((user) => user.email === email)) return {conflict: true}
        const id = users.reduce((highest, user) => Math.max(highest, Number(user.id) || 0), 0) + 1
        const user = {id, name, email, passwordSalt: salt, passwordHash}
        await writeUsers([...users, user])
        if (users.length === 0) {
          const books = database.get('books').value() ?? []
          await database.set('books', books.map((book) => {
            const {readerId: _readerId, ...existingBook} = book
            return typeof existingBook.userId === 'number' ? existingBook : {...existingBook, userId: id}
          })).write()
        }
        return {user}
      })
      if (result.conflict) {
        sendJson(response, 409, {message: 'An account with this email already exists.'})
        return
      }

      startSession(result.user, request, response, 201)
      return
    }

    if (path === '/auth/login' && request.method === 'POST') {
      const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : ''
      const password = typeof request.body?.password === 'string' ? request.body.password : ''
      const users = await readUsers()
      const user = users.find((candidate) => candidate.email === email)
      if (!user || !user.passwordSalt || !user.passwordHash) {
        sendJson(response, 401, {message: 'Email or password is incorrect.'})
        return
      }
      const suppliedHash = await scrypt(password, user.passwordSalt, 64)
      const storedHash = Buffer.from(user.passwordHash, 'hex')
      if (storedHash.length !== suppliedHash.length || !timingSafeEqual(storedHash, suppliedHash)) {
        sendJson(response, 401, {message: 'Email or password is incorrect.'})
        return
      }
      startSession(user, request, response, 200)
      return
    }

    if (path === '/auth/me' && request.method === 'GET') {
      const user = await getSessionUser(request)
      if (!user) {
        sendJson(response, 401, {message: 'Sign in to continue.'})
        return
      }
      sendJson(response, 200, publicUser(user))
      return
    }

    if (path === '/auth/logout' && request.method === 'POST') {
      const token = parseCookies(request.headers.cookie)[sessionCookie]
      if (token) sessions.delete(token)
      clearSessionCookie(response)
      response.writeHead(204)
      response.end()
      return
    }

    if (path === '/auth/account' && request.method === 'DELETE') {
      const user = await getSessionUser(request)
      if (!user) {
        sendJson(response, 401, {message: 'Sign in to delete your account.'})
        return
      }
      const password = typeof request.body?.password === 'string' ? request.body.password : ''
      if (!password || password.length > 128) {
        sendJson(response, 401, {message: 'Password is incorrect.'})
        return
      }
      const suppliedHash = await scrypt(password, user.passwordSalt, 64)
      const storedHash = Buffer.from(user.passwordHash, 'hex')
      if (storedHash.length !== suppliedHash.length || !timingSafeEqual(storedHash, suppliedHash)) {
        sendJson(response, 401, {message: 'Password is incorrect.'})
        return
      }

      const deleted = await withUserMutationLock(async () => {
        const users = await readUsers()
        if (!users.some((item) => item.id === user.id)) return false
        const books = database.get('books').value() ?? []
        try {
          await writeUsers(users.filter((item) => item.id !== user.id))
          await database.set('books', books.filter((book) => book.userId !== user.id)).write()
        } catch (error) {
          await writeUsers(users)
          await database.set('books', books).write()
          throw error
        }
        return true
      })
      if (!deleted) {
        sendJson(response, 401, {message: 'Sign in to delete your account.'})
        return
      }
      for (const [token, session] of sessions) {
        if (session.userId === user.id) sessions.delete(token)
      }
      clearSessionCookie(response)
      response.writeHead(204)
      response.end()
      return
    }

    if (path.startsWith('/auth/') || path === '/users' || path.startsWith('/users/')) {
      sendJson(response, 404, {message: 'Endpoint not found.'})
      return
    }

    if (path === '/books' || path.startsWith('/books/')) {
      const user = await getSessionUser(request)
      if (!user) {
        sendJson(response, 401, {message: 'Sign in to access your books.'})
        return
      }

      if (path === '/books' && request.method === 'GET') {
        sendJson(response, 200, (database.get('books').value() ?? []).filter((book) => book.userId === user.id))
        return
      }

      if (path === '/books' && request.method === 'POST') {
        request.body = {...request.body, userId: user.id}
        next()
        return
      }

      const match = path.match(/^\/books\/([^/]+)$/)
      if (match) {
        const bookId = decodeURIComponent(match[1])
        const book = (database.get('books').value() ?? []).find((item) => String(item.id) === bookId)
        if (!book || book.userId !== user.id) {
          sendJson(response, 404, {message: 'Book not found.'})
          return
        }
        if (request.method === 'GET') {
          sendJson(response, 200, book)
          return
        }
        if (request.method === 'PUT' || request.method === 'PATCH') {
          request.body = {...request.body, userId: user.id}
        }
        next()
        return
      }

      sendJson(response, 404, {message: 'Book not found.'})
      return
    }

    if (path === '/readers' || path.startsWith('/readers/')) {
      sendJson(response, 404, {message: 'Endpoint not found.'})
      return
    }

    next()
  } catch (error) {
    console.error('API request failed:', error)
    sendJson(response, 500, {message: 'The server could not complete this request.'})
  }
})

server.use(router)

server.listen(port, () => {
  console.log(`Margins API listening at http://localhost:${port}`)
})
