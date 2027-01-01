import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { getErrorMessage, login } from '../api/auth.js'

export default function LoginPage({ onLoggedIn }) {
  const navigate = useNavigate()
  const notice = useLocation().state?.notice // set by RegisterPage
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSending(true)
    setError('')
    try {
      await login(username, password)
      onLoggedIn(username)
      navigate('/')
    } catch (e) {
      setError(getErrorMessage(e))
      setSending(false)
    }
  }

  return (
    <main className="auth">
      <h1>Log in</h1>
      {notice && <p className="success">{notice}</p>}
      <form onSubmit={handleSubmit}>
        <label>
          Username
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            required
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            required
          />
        </label>
        <button type="submit" disabled={sending}>Log in</button>
      </form>
      <p role="alert" className="error">{error}</p>
      <Link to="/register">No account? Register</Link>
    </main>
  )
}
