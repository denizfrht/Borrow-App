import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await login(email.trim(), password)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#fff', display: 'flex', flexDirection: 'column', maxWidth: 480, margin: '0 auto', padding: '0 24px' }}>
      <div style={{ textAlign: 'center', padding: '56px 0 28px' }}>
        <div style={{ fontSize: 56, marginBottom: 8 }}>🤝</div>
        <div style={{ fontSize: 30, fontWeight: 900, color: 'var(--green)', letterSpacing: -1 }}>borrow</div>
        <div style={{ fontSize: 13, color: 'var(--text2)', marginTop: 4 }}>Nur für Stuttgarter Studis</div>
      </div>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="input-wrap">
          <label className="label">Uni-E-Mail</label>
          <input className="input" type="email" placeholder="s12345@hdm-stuttgart.de" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" />
        </div>
        <div className="input-wrap">
          <label className="label">Passwort</label>
          <input className="input" type="password" placeholder="••••••••" value={password} onChange={e => setPassword(e.target.value)} required autoComplete="current-password" />
        </div>
        {error && <div className="err-msg" style={{ textAlign: 'center' }}>{error}</div>}
        <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading} style={{ marginTop: 4 }}>
          {loading ? <span className="spinner" /> : 'Einloggen'}
        </button>
      </form>

      <div style={{ textAlign: 'center', marginTop: 20, fontSize: 13 }}>
        <Link to="/register" style={{ color: 'var(--green)', fontWeight: 700 }}>Noch kein Account? Registrieren →</Link>
      </div>

      <div style={{ marginTop: 32, padding: 14, background: 'var(--green-bg)', borderRadius: 12, display: 'flex', gap: 10 }}>
        <span style={{ fontSize: 20 }}>🎓</span>
        <div>
          <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--green-dark)' }}>Nur für Studierende in Stuttgart</div>
          <div style={{ fontSize: 11, color: 'var(--green-dark)', opacity: .8, marginTop: 2, lineHeight: 1.4 }}>
            Uni Stuttgart · HdM Stuttgart · Uni Hohenheim
          </div>
        </div>
      </div>

      <div style={{ marginTop: 16, padding: 12, background: 'var(--gray-50)', borderRadius: 10, fontSize: 11, color: 'var(--text2)', lineHeight: 1.5 }}>
        <strong>Demo-Accounts:</strong><br />
        anna.mueller@stud.uni-stuttgart.de<br />
        s123456@hdm-stuttgart.de<br />
        mia.schneider@uni-hohenheim.de<br />
        <span style={{ color: 'var(--green)', fontWeight: 700 }}>Passwort: demo1234</span>
      </div>
    </div>
  )
}
