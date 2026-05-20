import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { api, setToken } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function Verify() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const { refreshUser } = useAuth()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const email = state?.email || ''
  const demoCode = state?.demo_code || ''

  const submit = async (e) => {
    e.preventDefault()
    if (code.length !== 6) { setError('Bitte 6-stelligen Code eingeben'); return }
    setLoading(true)
    try {
      const data = await api.post('/auth/verify', { email, code })
      setToken(data.token)
      await refreshUser()
      navigate('/home')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#fff', maxWidth: 480, margin: '0 auto', padding: '60px 24px 40px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <div style={{ fontSize: 60, marginBottom: 16 }}>📬</div>
      <h1 style={{ fontSize: 24, fontWeight: 900, marginBottom: 8, textAlign: 'center' }}>E-Mail bestätigen</h1>
      <p style={{ fontSize: 13, color: 'var(--text2)', textAlign: 'center', marginBottom: 24, lineHeight: 1.6 }}>
        Wir haben einen Code an<br /><strong style={{ color: 'var(--text)' }}>{email}</strong><br />gesendet.
      </p>

      {demoCode && (
        <div style={{ background: 'var(--green-bg)', border: '2px solid var(--green)', borderRadius: 12, padding: '12px 16px', marginBottom: 20, width: '100%', textAlign: 'center' }}>
          <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--green-dark)', marginBottom: 4 }}>🛠 Demo-Modus: Dein Code</div>
          <div style={{ fontSize: 28, fontWeight: 900, letterSpacing: 6, color: 'var(--green)' }}>{demoCode}</div>
          <div style={{ fontSize: 10, color: 'var(--text2)', marginTop: 4 }}>In Produktion wird dieser per E-Mail gesendet</div>
        </div>
      )}

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14, width: '100%' }}>
        <div className="input-wrap">
          <label className="label">6-stelliger Code</label>
          <input
            className={`input${error ? ' err' : ''}`}
            placeholder="123456"
            value={code}
            onChange={e => { setCode(e.target.value.replace(/\D/g,'').slice(0,6)); setError('') }}
            maxLength={6}
            style={{ textAlign: 'center', fontSize: 22, fontWeight: 900, letterSpacing: 8 }}
            inputMode="numeric"
          />
          {error && <span className="err-msg" style={{ textAlign: 'center' }}>{error}</span>}
        </div>
        <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading || code.length !== 6}>
          {loading ? <span className="spinner" /> : 'Bestätigen ✓'}
        </button>
      </form>
    </div>
  )
}
