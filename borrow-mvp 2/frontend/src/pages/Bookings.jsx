import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'

const STATUS_LABEL = {
  pending:   { label: 'Ausstehend', color: '#f59e0b', bg: '#fff9e6' },
  accepted:  { label: 'Akzeptiert', color: '#10b981', bg: '#f0fdf4' },
  rejected:  { label: 'Abgelehnt',  color: '#ef4444', bg: '#fef2f2' },
  active:    { label: 'Aktiv',      color: '#3b82f6', bg: '#eff6ff' },
  completed: { label: 'Abgeschlossen', color: '#6b7280', bg: '#f9fafb' },
}

function StatusBadge({ status }) {
  const s = STATUS_LABEL[status] || STATUS_LABEL.pending
  return (
    <span style={{ fontSize: 10, fontWeight: 800, padding: '3px 8px', borderRadius: 20, background: s.bg, color: s.color }}>
      {s.label}
    </span>
  )
}

function BookingCard({ booking, onAction, navigate, isIncoming }) {
  const [actionLoading, setActionLoading] = useState(null)

  const doAction = async (action) => {
    setActionLoading(action)
    try { await onAction(booking.id, action) } finally { setActionLoading(null) }
  }

  const fmt = (d) => new Date(d).toLocaleDateString('de-DE', { day: '2-digit', month: 'short' })
  const days = Math.max(1, Math.ceil((new Date(booking.end_date) - new Date(booking.start_date)) / 86400000) + 1)

  return (
    <div style={{ background: '#fff', borderRadius: 14, padding: 14, marginBottom: 10, boxShadow: '0 1px 4px rgba(0,0,0,.07)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <div style={{ flex: 1, marginRight: 8 }}>
          <div style={{ fontSize: 14, fontWeight: 900, lineHeight: 1.3, marginBottom: 3 }}>{booking.listing_title}</div>
          <div style={{ fontSize: 11, color: 'var(--text2)' }}>
            {isIncoming ? `von ${booking.renter_name}` : `bei ${booking.owner_name}`}
          </div>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <div style={{ flex: 1, background: 'var(--gray-50)', borderRadius: 8, padding: '8px 10px', textAlign: 'center' }}>
          <div style={{ fontSize: 10, color: 'var(--text2)', marginBottom: 2 }}>Zeitraum</div>
          <div style={{ fontSize: 12, fontWeight: 800 }}>{fmt(booking.start_date)} – {fmt(booking.end_date)}</div>
          <div style={{ fontSize: 10, color: 'var(--text2)' }}>{days} Tag{days !== 1 ? 'e' : ''}</div>
        </div>
        <div style={{ flex: 1, background: 'var(--gray-50)', borderRadius: 8, padding: '8px 10px', textAlign: 'center' }}>
          <div style={{ fontSize: 10, color: 'var(--text2)', marginBottom: 2 }}>Gesamt</div>
          <div style={{ fontSize: 16, fontWeight: 900, color: 'var(--green)' }}>{booking.total_price} €</div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          className="btn btn-ghost btn-sm"
          style={{ flex: 1 }}
          onClick={() => navigate(`/chat/${booking.id}`)}
        >
          💬 Chat
        </button>

        {isIncoming && booking.status === 'pending' && (
          <>
            <button className="btn btn-sm" style={{ flex: 1, background: '#fee2e2', color: '#dc2626', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 12, cursor: 'pointer' }} onClick={() => doAction('reject')} disabled={actionLoading === 'reject'}>
              {actionLoading === 'reject' ? <span className="spinner" /> : '✕ Ablehnen'}
            </button>
            <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => doAction('accept')} disabled={actionLoading === 'accept'}>
              {actionLoading === 'accept' ? <span className="spinner" /> : '✓ Annehmen'}
            </button>
          </>
        )}

        {booking.status === 'accepted' && (
          <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => doAction('handover')} disabled={actionLoading === 'handover'}>
            {actionLoading === 'handover' ? <span className="spinner" /> : '🤝 Übergabe bestätigen'}
          </button>
        )}

        {booking.status === 'active' && (
          <button className="btn btn-primary btn-sm" style={{ flex: 1 }} onClick={() => doAction('return')} disabled={actionLoading === 'return'}>
            {actionLoading === 'return' ? <span className="spinner" /> : '✅ Rückgabe bestätigen'}
          </button>
        )}

        {booking.status === 'completed' && !booking.has_reviewed && !isIncoming && (
          <button className="btn btn-sm" style={{ flex: 1, background: '#fff9e6', color: '#b8860b', border: '1px solid #fcd34d', borderRadius: 10, fontWeight: 700, fontSize: 12, cursor: 'pointer' }} onClick={() => doAction('review')}>
            ⭐ Bewerten
          </button>
        )}
      </div>
    </div>
  )
}

export default function Bookings() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('outgoing')
  const [outgoing, setOutgoing] = useState([])
  const [incoming, setIncoming] = useState([])
  const [loading, setLoading] = useState(true)
  const [reviewModal, setReviewModal] = useState(null)
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [reviewLoading, setReviewLoading] = useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const [out, inc] = await Promise.all([
        api.get('/bookings/mine'),
        api.get('/bookings/incoming'),
      ])
      setOutgoing(out || [])
      setIncoming(inc || [])
    } catch {}
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleAction = async (bookingId, action) => {
    if (action === 'review') {
      const booking = [...outgoing, ...incoming].find(b => b.id === bookingId)
      setReviewModal(booking)
      return
    }
    try {
      await api.patch(`/bookings/${bookingId}/${action}`, {})
      await load()
    } catch (err) {
      alert(err.message)
    }
  }

  const submitReview = async () => {
    if (!reviewModal) return
    setReviewLoading(true)
    try {
      await api.post(`/reviews/${reviewModal.id}`, { rating, comment })
      setReviewModal(null)
      setRating(5)
      setComment('')
      await load()
    } catch (err) {
      alert(err.message)
    } finally {
      setReviewLoading(false)
    }
  }

  const incomingPending = incoming.filter(b => b.status === 'pending').length

  const items = tab === 'outgoing' ? outgoing : incoming

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh', paddingBottom: 80 }}>
      {/* Header */}
      <div style={{ background: '#fff', padding: '16px 16px 0', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ fontSize: 18, fontWeight: 900, marginBottom: 12 }}>Buchungen</div>
        <div style={{ display: 'flex', gap: 0 }}>
          {[
            { id: 'outgoing', label: 'Meine Anfragen' },
            { id: 'incoming', label: `Eingehend${incomingPending > 0 ? ` (${incomingPending})` : ''}` },
          ].map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              style={{
                flex: 1, padding: '10px 0', background: 'none', border: 'none', cursor: 'pointer',
                fontSize: 13, fontWeight: 800,
                color: tab === t.id ? 'var(--green)' : 'var(--text2)',
                borderBottom: `2px solid ${tab === t.id ? 'var(--green)' : 'transparent'}`,
                transition: 'all .2s',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: '12px 16px' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
        ) : items.length === 0 ? (
          <div className="empty">
            <div className="empty-icon">{tab === 'outgoing' ? '📋' : '📬'}</div>
            <div className="empty-title">{tab === 'outgoing' ? 'Keine Buchungen' : 'Keine Anfragen'}</div>
            <div className="empty-text">{tab === 'outgoing' ? 'Du hast noch keine Artikel ausgeliehen.' : 'Noch keine Buchungsanfragen für deine Artikel.'}</div>
            {tab === 'outgoing' && <button className="btn btn-primary" onClick={() => navigate('/home')}>Jetzt stöbern</button>}
          </div>
        ) : (
          items.map(b => (
            <BookingCard
              key={b.id}
              booking={b}
              onAction={handleAction}
              navigate={navigate}
              isIncoming={tab === 'incoming'}
            />
          ))
        )}
      </div>

      {/* Review modal */}
      {reviewModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 100, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }} onClick={() => setReviewModal(null)}>
          <div style={{ background: '#fff', borderRadius: '20px 20px 0 0', padding: '24px 20px 40px', width: '100%', maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div style={{ fontSize: 16, fontWeight: 900, marginBottom: 4 }}>Bewertung schreiben</div>
            <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 20 }}>{reviewModal.listing_title}</div>

            <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 20 }}>
              {[1,2,3,4,5].map(s => (
                <button key={s} onClick={() => setRating(s)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 32, color: s <= rating ? '#ffc107' : '#ddd' }}>★</button>
              ))}
            </div>

            <div className="input-wrap" style={{ marginBottom: 16 }}>
              <label className="label">Kommentar (optional)</label>
              <textarea className="input" rows={3} placeholder="Wie war deine Erfahrung?" value={comment} onChange={e => setComment(e.target.value)} style={{ resize: 'none' }} />
            </div>

            <button className="btn btn-primary btn-full" onClick={submitReview} disabled={reviewLoading}>
              {reviewLoading ? <span className="spinner" /> : 'Bewertung abschicken ⭐'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
