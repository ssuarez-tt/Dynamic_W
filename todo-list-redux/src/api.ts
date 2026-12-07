import axios from 'axios'
import type {Todo} from './types'

// Same four functions as always. The only new thing is that each one now
// says what it takes and what it gives back.
const BASE = 'http://localhost:3001'

export const fetchTodos = async (): Promise<Todo[]> => {
  // This generic is an expectation, not runtime validation of the response.
  const response = await axios.get<Todo[]>(`${BASE}/todos`)
  return response.data
}

export const createTodo = async (title: string): Promise<Todo> => {
  const response = await axios.post<Todo>(`${BASE}/todos`, {title})
  return response.data
}

export const deleteTodo = async (id: number): Promise<void> => {
  await axios.delete(`${BASE}/todos/${id}`)
}

export const updateTodo = async (todo: Todo): Promise<Todo> => {
  const response = await axios.put<Todo>(`${BASE}/todos/${todo.id}`, todo)
  return response.data
}
