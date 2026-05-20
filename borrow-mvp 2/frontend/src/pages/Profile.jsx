import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

function catEmoji(c) {
  const m = { tools: '🔧', kitchen: '🍳', party: '🎉', outdoor: '⛺', electronics: '📷', books: '📚', diy: '🎨' }
  return m[c] || '📦'
}

export default function Profile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [profile, setProfile] = useState(null)
  const [listings, setListings] = useState([])
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('listings')

  const isMe = id === 'me' || (user && parseInt(id) === user.id)
  const userId = isMe ? user?.id : parseInt(id)

  useEffect(() => {
    if (!userId) return
    Promise.all([
      api.get(`/users/${userId}`).catch(() => null),
      api.get(`/listings?owner_id=${userId}`).catch(() => []),
      api.get(`/reviews/user/${userId}`).catch(() => []),
    ]).then(([p, l, r]) => {
      setProfile(p)
      setListings(l || [])
      setReviews(r?.reviews || [])
      setLoading(false)
    })
  }, [userId])

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><div className="spinner" /></div>
  )

  const avgRating = reviews.length > 0
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : null

  const profileUser = profile || user
  const name = profileUser?.name || '—'
  const domain = profileUser?.email?.split('@')[1] || ''
  const uniLabel = domain.includes('hdm') ? 'HdM Stuttgart' : domain.includes('hohenheim') ? 'Uni Hohenheim' : 'Uni Stuttgart'
  const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh', paddingBottom: 80 }}>
      {/* Header */}
      {!isMe && (
        <div style={{ background: '#fff', padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 10 }}>
          <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--text2)', padding: 0 }}>←</button>
          <div style={{ fontSize: 16, fontWeight: 900 }}>Profil</div>
        </div>
      )}

      {/* Profile card */}
      <div style={{ background: '#fff', padding: '24px 20px 20px', marginBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 16 }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--green)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 900, flexShrink: 0 }}>
            {initials}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 2 }}>{name}</div>
            <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 4 }}>🎓 {uniLabel}</div>
            {avgRating && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <span style={{ color: '#ffc107' }}>★</span>
                <span style={{ fontSize: 13, fontWeight: 800 }}>{avgRating}</span>
                <span style={{ fontSize: 11, color: 'var(--text2)' }}>({reviews.length} Bewertungen)</span>
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 0, borderTop: '1px solid var(--border)', marginTop: 4, paddingTop: 16 }}>
          {[
            { n: listings.length, label: 'Anzeigen' },
            { n: reviews.length, label: 'Bewertungen' },
          ].map(s => (
            <div key={s.label} style={{ flex: 1, textAlign: 'center' }}>
              <div style={{ fontSize: 20, fontWeight: 900 }}>{s.n}</div>
              <div style={{ fontSize: 11, color: 'var(--text2)' }}>{s.label}</div>
            </div>
          ))}
          {isMe && (
            <div style={{ flex: 1, textAlign: 'center' }}>
              <button
                onClick={logout}
                style={{ background: 'none', border: '1.5px solid var(--border)', borderRadius: 10, padding: '6px 14px', cursor: 'pointer', fontSize: 12, fontWeight: 700, color: 'var(--text2)' }}
              >
                Abmelden
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ background: '#fff', borderBottom: '1px solid var(--border)', display: 'flex' }}>
        {['listings', 'reviews'].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            flex: 1, padding: '12px 0', background: 'none', border: 'none', cursor: 'pointer',
            fontSize: 13, fontWeight: 800,
            color: tab === t ? 'var(--green)' : 'var(--text2)',
            borderBottom: `2px solid ${tab === t ? 'var(--green)' : 'transparent'}`,
          }}>
            {t === 'listings' ? '📦 Anzeigen' : '⭐ Bewertungen'}
          </button>
        ))}
      </div>

      <div style={{ padding: '12px 16px' }}>
        {tab === 'listings' && (
          listings.length === 0 ? (
            <div className="empty" style={{ paddingTop: 40 }}>
              <div className="empty-icon">📦</div>
              <div className="empty-title">Noch keine Artikel</div>
              {isMe && <button className="btn btn-primary" onClick={() => navigate('/create')}>Ersten Artikel einstellen</button>}
            </div>
          ) : (
            <div className="listing-grid">
              {listings.map(l => (
                <div key={l.id} className="listing-card" onClick={() => navigate(`/listing/${l.id}`)}>
                  <div className="listing-card-img">
                    {l.photos?.[0]
                      ? <img src={l.photos[0]} alt={l.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      : <span>{catEmoji(l.category)}</span>
                    }
                  </div>
                  <div className="listing-badge">🔄 Verleih</div>
                  <div className="listing-card-body">
                    <div className="listing-price">{l.price_per_day} € <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text2)' }}>/Tag</span></div>
                    <div className="listing-title">{l.title}</div>
                    <div style={{ fontSize: 9, color: 'var(--hint)', marginTop: 2 }}>{l.district}</div>
                  </div>
                </div>
              ))}
            </div>
          )
        )}

        {tab === 'reviews' && (
          reviews.length === 0 ? (
            <div className="empty" style={{ paddingTop: 40 }}>
              <div className="empty-icon">⭐</div>
              <div className="empty-title">Noch keine Bewertungen</div>
            </div>
          ) : (
            <div>
              {reviews.map(r => (
                <div key={r.id} style={{ background: '#fff', borderRadius: 12, padding: 14, marginBottom: 10, boxShadow: '0 1px 3px rgba(0,0,0,.07)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--green)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 900 }}>
                      {r.reviewer_name?.[0]?.toUpperCase()}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>{r.reviewer_name}</div>
                      <div style={{ fontSize: 10, color: 'var(--text2)' }}>{new Date(r.created_at).toLocaleDateString('de-DE', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                    </div>
                    <div style={{ color: '#ffc107', fontSize: 14 }}>
                      {'★'.repeat(r.rating)}<span style={{ color: '#ddd' }}>{'★'.repeat(5 - r.rating)}</span>
                    </div>
                  </div>
                  {r.comment && <p style={{ fontSize: 13, color: 'var(--text2)', margin: 0, lineHeight: 1.6 }}>{r.comment}</p>}
                  {r.listing_title && <div style={{ fontSize: 11, color: 'var(--green-dark)', marginTop: 6, fontWeight: 700 }}>📦 {r.listing_title}</div>}
                </div>
              ))}
            </div>
          )
        )}
      </div>
    </div>
  )
}
