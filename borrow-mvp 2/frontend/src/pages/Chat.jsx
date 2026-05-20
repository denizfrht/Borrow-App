import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

const STATUS_LABEL = {
  pending:   'Ausstehend',
  accepted:  'Akzeptiert',
  rejected:  'Abgelehnt',
  active:    'Aktiv',
  completed: 'Abgeschlossen',
}

export default function Chat() {
  const { bookingId } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [messages, setMessages] = useState([])
  const [booking, setBooking] = useState(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [loading, setLoading] = useState(true)
  const bottomRef = useRef()
  const pollRef = useRef()

  const load = async (silent = false) => {
    if (!silent) setLoading(true)
    try {
      const data = await api.get(`/messages/${bookingId}`)
      setMessages(data.messages || [])
      setBooking(data.booking)
    } catch {}
    if (!silent) setLoading(false)
  }

  useEffect(() => {
    load()
    pollRef.current = setInterval(() => load(true), 5000)
    return () => clearInterval(pollRef.current)
  }, [bookingId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = async (e) => {
    e.preventDefault()
    if (!text.trim() || sending) return
    const msg = text.trim()
    setText('')
    setSending(true)
    try {
      await api.post(`/messages/${bookingId}`, { content: msg })
      await load(true)
    } catch {}
    setSending(false)
  }

  const fmt = (iso) => new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
  const fmtDate = (iso) => new Date(iso).toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: 'short' })

  const isOwner = booking && user?.id === booking.owner_id
  const other = isOwner ? booking?.renter_name : booking?.owner_name

  let lastDate = null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: 'var(--bg)' }}>
      {/* Header */}
      <div style={{ background: '#fff', borderBottom: '1px solid var(--border)', padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
        <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--text2)', padding: 0, lineHeight: 1 }}>←</button>
        <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'var(--green)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 900, flexShrink: 0 }}>
          {other?.[0]?.toUpperCase()}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 14, fontWeight: 900, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{other}</div>
          {booking && (
            <div style={{ fontSize: 10, color: 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {booking.listing_title} · <span style={{ color: 'var(--green)', fontWeight: 700 }}>{STATUS_LABEL[booking.status]}</span>
            </div>
          )}
        </div>
        <button
          onClick={() => navigate(`/listing/${booking?.listing_id}`)}
          style={{ background: 'var(--gray-50)', border: 'none', borderRadius: 8, padding: '6px 10px', cursor: 'pointer', fontSize: 11, fontWeight: 700, color: 'var(--text2)', flexShrink: 0 }}
        >
          Anzeige
        </button>
      </div>

      {/* Booking info banner */}
      {booking && booking.status !== 'completed' && (
        <div style={{ background: booking.status === 'accepted' || booking.status === 'active' ? '#f0fdf4' : '#fff9e6', padding: '8px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 16 }}>{booking.status === 'active' ? '🔄' : booking.status === 'accepted' ? '✅' : '⏳'}</span>
          <div style={{ flex: 1 }}>
            <span style={{ fontSize: 11, fontWeight: 800, color: booking.status === 'active' ? '#059669' : '#b8860b' }}>
              {booking.status === 'pending' && 'Anfrage wird geprüft…'}
              {booking.status === 'accepted' && 'Akzeptiert! Übergabe bestätigen um zu starten.'}
              {booking.status === 'active' && 'Artikel ist aktiv ausgeliehen.'}
            </span>
          </div>
          <button
            onClick={() => navigate('/bookings')}
            style={{ fontSize: 10, fontWeight: 800, color: 'var(--green)', background: 'none', border: 'none', cursor: 'pointer' }}
          >
            Details →
          </button>
        </div>
      )}

      {/* Messages */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px' }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 40 }}><div className="spinner" /></div>
        ) : messages.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 40, color: 'var(--text2)', fontSize: 13 }}>Schreib eine Nachricht!</div>
        ) : (
          messages.map((msg, i) => {
            const isMine = msg.sender_id === user?.id
            const isSystem = msg.is_system
            const msgDate = fmtDate(msg.created_at)
            const showDate = msgDate !== lastDate
            lastDate = msgDate

            return (
              <div key={msg.id}>
                {showDate && (
                  <div style={{ textAlign: 'center', margin: '12px 0 8px', fontSize: 11, color: 'var(--text2)' }}>
                    <span style={{ background: 'var(--gray-100)', padding: '3px 10px', borderRadius: 20 }}>{msgDate}</span>
                  </div>
                )}
                {isSystem ? (
                  <div style={{ textAlign: 'center', margin: '8px 0' }}>
                    <span style={{ background: 'var(--gray-100)', padding: '4px 12px', borderRadius: 20, fontSize: 11, color: 'var(--text2)' }}>
                      {msg.content}
                    </span>
                  </div>
                ) : (
                  <div style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start', marginBottom: 6 }}>
                    {!isMine && (
                      <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--green)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 900, alignSelf: 'flex-end', marginRight: 6, flexShrink: 0 }}>
                        {msg.sender_name?.[0]?.toUpperCase()}
                      </div>
                    )}
                    <div style={{
                      maxWidth: '72%',
                      padding: '10px 13px',
                      borderRadius: isMine ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                      background: isMine ? 'var(--green)' : '#fff',
                      color: isMine ? '#fff' : 'var(--text)',
                      fontSize: 14,
                      lineHeight: 1.5,
                      boxShadow: '0 1px 3px rgba(0,0,0,.08)',
                    }}>
                      {msg.content}
                      <div style={{ fontSize: 9, opacity: .7, marginTop: 3, textAlign: 'right' }}>{fmt(msg.created_at)}</div>
                    </div>
                  </div>
                )}
              </div>
            )
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={send} style={{ background: '#fff', padding: '10px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 10, alignItems: 'flex-end', flexShrink: 0 }}>
        <textarea
          value={text}
          onChange={e => { setText(e.target.value); e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px' }}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(e) } }}
          placeholder="Nachricht…"
          rows={1}
          style={{
            flex: 1, border: '1.5px solid var(--border)', borderRadius: 20, padding: '10px 14px',
            fontSize: 14, resize: 'none', outline: 'none', fontFamily: 'inherit',
            maxHeight: 120, overflowY: 'auto', lineHeight: 1.4,
          }}
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          style={{
            width: 40, height: 40, borderRadius: '50%', border: 'none', cursor: 'pointer',
            background: text.trim() ? 'var(--green)' : 'var(--gray-200)',
            color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0, fontSize: 16, transition: 'background .2s',
          }}
        >
          {sending ? <span className="spinner" style={{ width: 16, height: 16 }} /> : '↑'}
        </button>
      </form>
    </div>
  )
}
