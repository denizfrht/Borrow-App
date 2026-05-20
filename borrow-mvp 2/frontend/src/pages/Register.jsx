import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api/client'

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); setErrors(e => ({ ...e, [k]: '' })) }

  const validate = () => {
    const e = {}
    if (!form.name.trim()) e.name = 'Name erforderlich'
    if (!form.email) e.email = 'E-Mail erforderlich'
    if (form.password.length < 8) e.password = 'Mindestens 8 Zeichen'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const data = await api.post('/auth/register', form)
      navigate('/verify', { state: { email: form.email, demo_code: data.demo_code } })
    } catch (err) {
      setErrors({ general: err.message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', background: '#fff', maxWidth: 480, margin: '0 auto', padding: '32px 24px 40px' }}>
      <Link to="/login" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text2)', fontWeight: 700, marginBottom: 24 }}>
        ← Zurück
      </Link>

      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 26, fontWeight: 900 }}>Account erstellen</h1>
        <p style={{ fontSize: 13, color: 'var(--text2)', marginTop: 4 }}>Nur mit Hochschul-E-Mail aus Stuttgart.</p>
      </div>

      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="input-wrap">
          <label className="label">Vollständiger Name</label>
          <input className={`input${errors.name ? ' err' : ''}`} placeholder="Max Mustermann" value={form.name} onChange={e => set('name', e.target.value)} />
          {errors.name && <span className="err-msg">{errors.name}</span>}
        </div>

        <div className="input-wrap">
          <label className="label">Uni-E-Mail</label>
          <input className={`input${errors.email ? ' err' : ''}`} type="email" placeholder="s12345@hdm-stuttgart.de" value={form.email} onChange={e => set('email', e.target.value)} autoComplete="email" />
          {errors.email
            ? <span className="err-msg">{errors.email}</span>
            : <span className="hint">Erlaubt: @uni-stuttgart.de · @hdm-stuttgart.de · @uni-hohenheim.de</span>
          }
        </div>

        <div className="input-wrap">
          <label className="label">Passwort</label>
          <input className={`input${errors.password ? ' err' : ''}`} type="password" placeholder="Mindestens 8 Zeichen" value={form.password} onChange={e => set('password', e.target.value)} autoComplete="new-password" />
          {errors.password && <span className="err-msg">{errors.password}</span>}
        </div>

        {errors.general && <div className="err-msg" style={{ textAlign: 'center', background: '#ffebee', padding: '10px 14px', borderRadius: 10 }}>{errors.general}</div>}

        <button type="submit" className="btn btn-primary btn-full btn-lg" disabled={loading} style={{ marginTop: 8 }}>
          {loading ? <span className="spinner" /> : 'Weiter →'}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text2)' }}>
        Schon registriert? <Link to="/login" style={{ color: 'var(--green)', fontWeight: 700 }}>Einloggen</Link>
      </p>
    </div>
  )
}
