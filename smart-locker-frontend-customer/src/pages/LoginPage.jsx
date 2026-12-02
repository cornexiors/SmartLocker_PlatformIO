import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { login } from '../services/api.js'
import AuthLayout from '../components/AuthLayout.jsx'

// Pesan untuk user: tidak menampilkan detail internal backend.
function friendlyError(err) {
  if (err.status === 0) return 'Tidak dapat terhubung ke layanan. Periksa koneksi Anda lalu coba lagi.'
  if (err.status >= 500) return 'Terjadi gangguan pada layanan. Coba lagi beberapa saat lagi.'
  return err.message
}

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const registered = location.state?.registered
  const [username, setUsername] = useState(registered ?? '')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(e) {
    e.preventDefault()
    if (loading) return
    setError('')
    setLoading(true)
    try {
      await login(username.trim(), password)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      setError(friendlyError(err))
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <form className="auth__card" onSubmit={handleSubmit}>
        <div className="auth__brand">
          <h1>Masuk ke akun</h1>
          <p>Kelola akses dan penggunaan locker Anda.</p>
        </div>

        {registered && !error && (
          <div className="alert alert--ok" role="status">Akun berhasil dibuat. Silakan login.</div>
        )}
        {error && <div className="alert alert--error" role="alert">{error}</div>}

        <div className="field">
          <label htmlFor="username">Username</label>
          <input
            id="username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={loading}
            required
            autoFocus={!registered}
          />
        </div>

        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            required
            autoFocus={Boolean(registered)}
          />
        </div>

        <button className="btn btn--primary btn--block btn--lg" type="submit" disabled={loading || !username || !password}>
          {loading ? <><span className="spinner" aria-hidden="true" />Memproses…</> : 'Masuk'}
        </button>

        <p className="auth__alt">Belum punya akun? <Link to="/register">Daftar</Link></p>
      </form>
    </AuthLayout>
  )
}
