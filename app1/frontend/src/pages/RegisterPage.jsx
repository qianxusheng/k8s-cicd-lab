import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { getErrorMessage, register } from '../api/auth.js'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setSending(true)
    setError('')
    try {
      await register(username, password)
      navigate('/login', { state: { notice: 'Registered. Please log in' } })
    } catch (e) {
      setError(getErrorMessage(e))
      setSending(false)
    }
  }

  return (
    <main className="auth">
      <h1>Register</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Username
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            autoComplete="username"
            maxLength={50}
            required
          />
        </label>
        <label>
          Password (8 to 72 characters)
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
          />
        </label>
        <button type="submit" disabled={sending}>Register</button>
      </form>
      <p role="alert" className="error">{error}</p>
      <Link to="/login">Have an account? Log in</Link>
    </main>
  )
}
