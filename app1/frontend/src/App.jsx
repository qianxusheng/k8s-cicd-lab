import { useEffect, useState } from 'react'

export default function App() {
  const [msg, setMsg] = useState('loading...')

  useEffect(() => {
    fetch('/api/hello')
      .then((r) => (r.ok ? r.text() : Promise.reject(r.status)))
      .then(setMsg)
      .catch((e) => setMsg('error: ' + e))
  }, [])

  return <h1>{msg}</h1>
}