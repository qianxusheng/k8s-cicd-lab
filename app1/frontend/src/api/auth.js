import axios from 'axios'

export function register(username, password) {
  return axios.post('/api/auth/register', { username, password })
}

export function login(username, password) {
  return axios.post('/api/auth/login', { username, password })
}

// Turns a failed request into a message to show on the page
export function getErrorMessage(error) {
  const { status, data } = error.response ?? {}
  if (status === 400) return 'Please check your username and password format'
  // For these two, the backend sends a message meant for the user
  if (status === 401 || status === 409) return data
  return 'Something went wrong. Please try again later'
}
