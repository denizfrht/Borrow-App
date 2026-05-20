import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

function DateInput({ label, value, onChange, min }) {
  return (
    <div className="input-wrap">
      <label className="label">{label}</label>
      <input className="input" type="date" value={value} onChange={e => onChange(e.target.value)} min={min} />
    </div>
  )
}

export default function ListingDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [listing, setListing] = useState(null)
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [imgIdx, setImgIdx] = useState(0)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [bookingMsg, setBookingMsg] = useState('')
  const [bookingLoading, setBookingLoading] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const [bookingSuccess, setBookingSuccess] = useState(false)
  const [showBooking, setShowBooking] = useState(false)

  useEffect(() => {
    Promise.all([
      api.get(`/listings/${id}`),
      api.get(`/reviews/listing/${id}`).catch(() => [])
    ]).then(([l, r]) => {
      setListing(l)
      setReviews(r || [])
      setLoading(false)
    }).catch(() => {
      setLoading(false)
    })
  }, [id])

  const today = new Date().toISOString().split('T')[0]

  const days = startDate && endDate
    ? Math.max(1, Math.ceil((new Date(endDate) - new Date(startDate)) / 86400000) + 1)
    : 0

  const total = listing && days ? (listing.price_per_day * days).toFixed(2) : 0

  const handleBook = async () => {
    if (!startDate || !endDate) { setBookingError('Bitte Zeitraum auswählen'); return }
    if (endDate < startDate) { setBookingError('Enddatum muss nach Startdatum liegen'); return }
    setBookingLoading(true)
    setBookingError('')
    try {
      await api.post('/bookings', {
        listing_id: parseInt(id),
        start_date: startDate,
        end_date: endDate,
        message: bookingMsg || `Hallo, ich möchte "${listing.title}" ausleihen.`
      })
      setBookingSuccess(true)
    } catch (err) {
      setBookingError(err.message)
    } finally {
      setBookingLoading(false)
    }
  }

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}>
      <div className="spinner" />
    </div>
  )

  if (!listing) return (
    <div className="empty">
      <div className="empty-icon">😕</div>
      <div className="empty-title">Nicht gefunden</div>
      <button className="btn btn-primary" onClick={() => navigate('/home')}>Zurück</button>
    </div>
  )

  const isOwner = user?.id === listing.owner_id
  const photos = listing.photos || []

  if (bookingSuccess) return (
    <div style={{ minHeight: '100vh', background: '#fff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 32, textAlign: 'center' }}>
      <div style={{ fontSize: 64, marginBottom: 16 }}>🎉</div>
      <h2 style={{ fontSize: 22, fontWeight: 900, marginBottom: 8 }}>Anfrage gesendet!</h2>
      <p style={{ fontSize: 14, color: 'var(--text2)', lineHeight: 1.6, marginBottom: 24 }}>
        Deine Anfrage wurde an {listing.owner_name} gesendet.<br />Du bekommst eine Nachricht wenn er/sie antwortet.
      </p>
      <div style={{ display: 'flex', gap: 10 }}>
        <button className="btn btn-ghost" onClick={() => navigate('/bookings')}>Meine Buchungen</button>
        <button className="btn btn-primary" onClick={() => navigate('/chats')}>Zum Chat →</button>
      </div>
    </div>
  )

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh', paddingBottom: 100 }}>
      {/* Back button */}
      <div style={{ position: 'absolute', top: 12, left: 12, zIndex: 10 }}>
        <button
          onClick={() => navigate(-1)}
          style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(255,255,255,0.9)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, boxShadow: '0 2px 8px rgba(0,0,0,.15)' }}
        >←</button>
      </div>

      {/* Photo gallery */}
      <div style={{ position: 'relative', height: 280, background: '#f0f0f0', overflow: 'hidden' }}>
        {photos.length > 0 ? (
          <>
            <img src={photos[imgIdx]} alt={listing.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            {photos.length > 1 && (
              <div style={{ position: 'absolute', bottom: 12, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 6 }}>
                {photos.map((_, i) => (
                  <div key={i} onClick={() => setImgIdx(i)} style={{ width: 6, height: 6, borderRadius: '50%', background: i === imgIdx ? '#fff' : 'rgba(255,255,255,.5)', cursor: 'pointer' }} />
                ))}
              </div>
            )}
            {photos.length > 1 && imgIdx > 0 && (
              <button onClick={() => setImgIdx(i => i - 1)} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,.85)', border: 'none', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', fontSize: 16 }}>‹</button>
            )}
            {photos.length > 1 && imgIdx < photos.length - 1 && (
              <button onClick={() => setImgIdx(i => i + 1)} style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'rgba(255,255,255,.85)', border: 'none', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', fontSize: 16 }}>›</button>
            )}
          </>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontSize: 80 }}>
            {catEmoji(listing.category)}
          </div>
        )}
        <div style={{ position: 'absolute', top: 12, right: 12, background: 'var(--green)', color: '#fff', fontSize: 11, fontWeight: 800, padding: '4px 10px', borderRadius: 20 }}>🔄 Verleih</div>
      </div>

      {/* Main content */}
      <div style={{ background: '#fff', borderRadius: '16px 16px 0 0', marginTop: -12, position: 'relative', padding: '20px 16px 0' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
          <h1 style={{ fontSize: 20, fontWeight: 900, lineHeight: 1.3, flex: 1, marginRight: 12 }}>{listing.title}</h1>
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <div style={{ fontSize: 22, fontWeight: 900, color: 'var(--green)' }}>{listing.price_per_day} €</div>
            <div style={{ fontSize: 10, color: 'var(--text2)', fontWeight: 600 }}>/Tag</div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          <span style={{ fontSize: 11, background: 'var(--gray-50)', padding: '4px 10px', borderRadius: 20, color: 'var(--text2)', fontWeight: 700 }}>📍 {listing.district}</span>
          <span style={{ fontSize: 11, background: 'var(--gray-50)', padding: '4px 10px', borderRadius: 20, color: 'var(--text2)', fontWeight: 700 }}>{catEmoji(listing.category)} {listing.category}</span>
          {listing.rating && <span style={{ fontSize: 11, background: '#fff9e6', padding: '4px 10px', borderRadius: 20, color: '#b8860b', fontWeight: 700 }}>★ {listing.rating} ({listing.review_count} Bewertungen)</span>}
        </div>

        {listing.description && (
          <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.7, marginBottom: 16 }}>{listing.description}</p>
        )}

        <div style={{ height: 1, background: 'var(--border)', margin: '0 -16px 16px' }} />

        {/* Owner */}
        <div
          style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16, cursor: 'pointer' }}
          onClick={() => navigate(`/profile/${listing.owner_id}`)}
        >
          <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 18, fontWeight: 900, flexShrink: 0 }}>
            {listing.owner_name?.[0]?.toUpperCase()}
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 800 }}>{listing.owner_name}</div>
            <div style={{ fontSize: 11, color: 'var(--text2)' }}>Anbieter · {listing.district}</div>
          </div>
          <div style={{ marginLeft: 'auto', color: 'var(--text2)', fontSize: 18 }}>›</div>
        </div>

        <div style={{ height: 1, background: 'var(--border)', margin: '0 -16px 16px' }} />

        {/* Reviews */}
        {reviews.length > 0 && (
          <>
            <div style={{ marginBottom: 16 }}>
              <div style={{ fontSize: 15, fontWeight: 900, marginBottom: 12 }}>Bewertungen</div>
              {reviews.map(r => (
                <div key={r.id} style={{ marginBottom: 12, padding: 12, background: 'var(--gray-50)', borderRadius: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                    <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--green)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 12, fontWeight: 900 }}>
                      {r.reviewer_name?.[0]?.toUpperCase()}
                    </div>
                    <span style={{ fontSize: 12, fontWeight: 700 }}>{r.reviewer_name}</span>
                    <div style={{ marginLeft: 'auto', color: '#ffc107', fontSize: 12 }}>{'★'.repeat(r.rating)}<span style={{ color: '#ddd' }}>{'★'.repeat(5 - r.rating)}</span></div>
                  </div>
                  {r.comment && <p style={{ fontSize: 12, color: 'var(--text2)', margin: 0, lineHeight: 1.5 }}>{r.comment}</p>}
                </div>
              ))}
            </div>
            <div style={{ height: 1, background: 'var(--border)', margin: '0 -16px 16px' }} />
          </>
        )}
      </div>

      {/* Booking panel */}
      {!isOwner && (
        <div style={{ position: 'fixed', bottom: 64, left: 0, right: 0, maxWidth: 480, margin: '0 auto', padding: '0 16px 12px', zIndex: 30 }}>
          {!showBooking ? (
            <button className="btn btn-primary btn-full btn-lg" style={{ boxShadow: '0 4px 20px rgba(52,211,153,.4)' }} onClick={() => setShowBooking(true)}>
              📅 Anfrage senden
            </button>
          ) : (
            <div style={{ background: '#fff', borderRadius: 16, padding: 16, boxShadow: '0 -4px 24px rgba(0,0,0,.12)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div style={{ fontSize: 15, fontWeight: 900 }}>Zeitraum wählen</div>
                <button onClick={() => setShowBooking(false)} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: 'var(--text2)' }}>✕</button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 10 }}>
                <DateInput label="Von" value={startDate} onChange={v => { setStartDate(v); if (endDate < v) setEndDate('') }} min={today} />
                <DateInput label="Bis" value={endDate} onChange={setEndDate} min={startDate || today} />
              </div>
              {days > 0 && (
                <div style={{ background: 'var(--green-bg)', borderRadius: 10, padding: '10px 12px', marginBottom: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ fontSize: 12, color: 'var(--green-dark)' }}>{days} Tag{days !== 1 ? 'e' : ''} × {listing.price_per_day} €</div>
                  <div style={{ fontSize: 16, fontWeight: 900, color: 'var(--green)' }}>{total} €</div>
                </div>
              )}
              <div className="input-wrap" style={{ marginBottom: 12 }}>
                <label className="label">Nachricht (optional)</label>
                <textarea className="input" rows={2} placeholder="Wofür brauchst du den Artikel?" value={bookingMsg} onChange={e => setBookingMsg(e.target.value)} style={{ resize: 'none' }} />
              </div>
              {bookingError && <div className="err-msg" style={{ marginBottom: 10, textAlign: 'center' }}>{bookingError}</div>}
              <button className="btn btn-primary btn-full" onClick={handleBook} disabled={bookingLoading || !startDate || !endDate}>
                {bookingLoading ? <span className="spinner" /> : `Anfrage senden · ${total || '?'} €`}
              </button>
            </div>
          )}
        </div>
      )}

      {isOwner && (
        <div style={{ position: 'fixed', bottom: 64, left: 0, right: 0, maxWidth: 480, margin: '0 auto', padding: '0 16px 12px', zIndex: 30 }}>
          <button className="btn btn-ghost btn-full btn-lg" onClick={() => navigate('/bookings')}>
            📋 Buchungsanfragen ansehen
          </button>
        </div>
      )}
    </div>
  )
}

function catEmoji(c) {
  const m = { tools: '🔧', kitchen: '🍳', party: '🎉', outdoor: '⛺', electronics: '📷', books: '📚', diy: '🎨' }
  return m[c] || '📦'
}
