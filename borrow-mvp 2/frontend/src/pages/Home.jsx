import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'
import { useAuth } from '../context/AuthContext'

const CATS = [
  { id: 'all', label: 'Alle', icon: '🏠' },
  { id: 'tools', label: 'Werkzeug', icon: '🔧' },
  { id: 'kitchen', label: 'Küche', icon: '🍳' },
  { id: 'party', label: 'Party', icon: '🎉' },
  { id: 'outdoor', label: 'Outdoor', icon: '⛺' },
  { id: 'electronics', label: 'Elektronik', icon: '📷' },
  { id: 'books', label: 'Bücher', icon: '📚' },
  { id: 'diy', label: 'DIY', icon: '🎨' },
  { id: 'other', label: 'Sonstiges', icon: '📦' },
]

const DISTRICTS = ['Alle Stadtteile', 'Vaihingen', 'Stadtmitte', 'Hohenheim', 'Stöckach', 'Möhringen', 'Degerloch', 'Stuttgart-Nord', 'Stuttgart-Süd']

export default function Home() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [listings, setListings] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [cat, setCat] = useState('all')
  const [district, setDistrict] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      if (cat !== 'all') params.set('category', cat)
      if (district) params.set('district', district)
      if (minPrice) params.set('min_price', minPrice)
      if (maxPrice) params.set('max_price', maxPrice)
      const data = await api.get(`/listings?${params}`)
      setListings(data)
    } catch {}
    setLoading(false)
  }

  useEffect(() => { load() }, [cat, district])

  const handleSearch = (e) => { e.preventDefault(); load() }

  const recent = listings.slice(0, 6)
  const nearby = listings.filter(l => ['Vaihingen','Stöckach','Hohenheim'].includes(l.district)).slice(0, 4)
  const popular = [...listings].sort((a,b) => b.id - a.id).slice(0, 4)

  return (
    <div style={{ background: 'var(--bg)' }}>
      {/* Topbar */}
      <div style={{ background: '#fff', padding: '12px 16px 10px', position: 'sticky', top: 0, zIndex: 50, borderBottom: '1px solid var(--border)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
          <span style={{ fontSize: 20, fontWeight: 900, color: 'var(--green)', letterSpacing: -.5 }}>🤝 borrow</span>
          <div style={{ fontSize: 12, color: 'var(--text2)', fontWeight: 700 }}>📍 Stuttgart</div>
        </div>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8 }}>
          <div className="search-bar" style={{ flex: 1 }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--gray-500)" strokeWidth="2.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input placeholder="Bohrmaschine, Zelt…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowFilters(f => !f)} style={{ flexShrink: 0, padding: '0 12px', fontSize: 13 }}>
            🔽 {showFilters ? 'Weniger' : 'Filter'}
          </button>
        </form>

        {showFilters && (
          <div style={{ marginTop: 10, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <select className="input" style={{ flex: 1, padding: '8px 10px', fontSize: 12, minWidth: 120 }} value={district} onChange={e => setDistrict(e.target.value === 'Alle Stadtteile' ? '' : e.target.value)}>
              {DISTRICTS.map(d => <option key={d}>{d}</option>)}
            </select>
            <input className="input" style={{ width: 80, padding: '8px 10px', fontSize: 12 }} placeholder="Min €" type="number" value={minPrice} onChange={e => setMinPrice(e.target.value)} />
            <input className="input" style={{ width: 80, padding: '8px 10px', fontSize: 12 }} placeholder="Max €" type="number" value={maxPrice} onChange={e => setMaxPrice(e.target.value)} />
            <button className="btn btn-primary btn-sm" onClick={load}>OK</button>
          </div>
        )}
      </div>

      {/* Categories */}
      <div style={{ background: '#fff', borderBottom: '1px solid var(--border)' }}>
        <div className="cat-scroll">
          {CATS.map(c => (
            <button key={c.id} className={`cat-chip${cat === c.id ? ' active' : ''}`} onClick={() => setCat(c.id)}>
              <span>{c.icon}</span><span>{c.label}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
      ) : listings.length === 0 ? (
        <div className="empty">
          <div className="empty-icon">🔍</div>
          <div className="empty-title">Nichts gefunden</div>
          <div className="empty-text">Versuch andere Filter oder sei der Erste der hier was anbietet!</div>
          <button className="btn btn-primary" onClick={() => navigate('/create')}>Jetzt anbieten</button>
        </div>
      ) : (
        <>
          {search || cat !== 'all' || district ? (
            <FeedSection title={`${listings.length} Ergebnisse`} items={listings} navigate={navigate} />
          ) : (
            <>
              {nearby.length > 0 && <FeedSection title="📍 In deiner Nähe" items={nearby} navigate={navigate} />}
              <FeedSection title="🆕 Neu eingestellt" items={recent} navigate={navigate} />
              {popular.length > 0 && <FeedSection title="🔥 Beliebt" items={popular} navigate={navigate} />}
            </>
          )}
          <div style={{ height: 16 }} />
        </>
      )}
    </div>
  )
}

function FeedSection({ title, items, navigate }) {
  return (
    <div>
      <div className="section-head"><span className="section-title">{title}</span></div>
      <div className="listing-grid">
        {items.map(l => <ListingCard key={l.id} l={l} onClick={() => navigate(`/listing/${l.id}`)} />)}
      </div>
    </div>
  )
}

function ListingCard({ l, onClick }) {
  return (
    <div className="listing-card" onClick={onClick}>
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
        {l.rating && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 3, marginTop: 2 }}>
            <span style={{ color: '#ffc107', fontSize: 10 }}>★</span>
            <span style={{ fontSize: 10, fontWeight: 700, color: 'var(--text2)' }}>{l.rating}</span>
            <span style={{ fontSize: 9, color: 'var(--hint)' }}>· {l.district}</span>
          </div>
        )}
      </div>
    </div>
  )
}

function catEmoji(c) {
  const m = { tools:'🔧', kitchen:'🍳', party:'🎉', outdoor:'⛺', electronics:'📷', books:'📚', diy:'🎨' }
  return m[c] || '📦'
}
