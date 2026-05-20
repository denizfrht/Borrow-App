import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

export default function ChatList() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [chats, setChats] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api.get('/messages').then(data => {
      setChats(data || [])
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  const fmt = (iso) => {
    if (!iso) return ''
    const d = new Date(iso)
    const now = new Date()
    const diff = now - d
    if (diff < 60000) return 'Gerade eben'
    if (diff < 3600000) return `${Math.floor(diff/60000)} Min.`
    if (diff < 86400000) return d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' })
  }

  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh', paddingBottom: 80 }}>
      <div style={{ background: '#fff', padding: '16px 16px 14px', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, zIndex: 10 }}>
        <div style={{ fontSize: 18, fontWeight: 900 }}>Nachrichten</div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
      ) : chats.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">💬</div>
          <div className="empty-title">Noch keine Chats</div>
          <div className="empty-text">Wenn du eine Buchungsanfrage sendest oder erhältst, erscheint hier ein Chat.</div>
          <button className="btn btn-primary" onClick={() => navigate('/home')}>Artikel entdecken</button>
        </div>
      ) : (
        <div style={{ background: '#fff' }}>
          {chats.map((chat, i) => {
            const other = user?.id === chat.owner_id ? chat.renter_name : chat.owner_name
            const unread = chat.unread_count || 0
            return (
              <div
                key={chat.booking_id}
                onClick={() => navigate(`/chat/${chat.booking_id}`)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '14px 16px',
                  borderBottom: i < chats.length - 1 ? '1px solid var(--border)' : 'none',
                  cursor: 'pointer',
                  background: unread > 0 ? '#f0fdf4' : '#fff',
                }}
              >
                <div style={{
                  width: 48, height: 48, borderRadius: '50%',
                  background: 'var(--green)', color: '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 20, fontWeight: 900, flexShrink: 0,
                }}>
                  {other?.[0]?.toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 }}>
                    <div style={{ fontSize: 14, fontWeight: unread > 0 ? 900 : 700, color: 'var(--text)' }}>{other}</div>
                    <div style={{ fontSize: 10, color: 'var(--text2)', flexShrink: 0, marginLeft: 8 }}>{fmt(chat.last_message_at)}</div>
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--green-dark)' }}>{chat.listing_title}</span>
                  </div>
                  {chat.last_message && (
                    <div style={{ fontSize: 12, color: unread > 0 ? 'var(--text)' : 'var(--text2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: unread > 0 ? 700 : 400 }}>
                      {chat.last_message}
                    </div>
                  )}
                </div>
                {unread > 0 && (
                  <div style={{ flexShrink: 0, width: 20, height: 20, borderRadius: '50%', background: 'var(--green)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 900 }}>
                    {unread > 9 ? '9+' : unread}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
