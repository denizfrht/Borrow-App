import { useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../api/client'

const CATS = [
  { id: 'tools', label: 'Werkzeug', icon: '🔧' },
  { id: 'kitchen', label: 'Küche', icon: '🍳' },
  { id: 'party', label: 'Party', icon: '🎉' },
  { id: 'outdoor', label: 'Outdoor', icon: '⛺' },
  { id: 'electronics', label: 'Elektronik', icon: '📷' },
  { id: 'books', label: 'Bücher', icon: '📚' },
  { id: 'diy', label: 'DIY', icon: '🎨' },
  { id: 'other', label: 'Sonstiges', icon: '📦' },
]

const DISTRICTS = ['Vaihingen', 'Stadtmitte', 'Hohenheim', 'Stöckach', 'Möhringen', 'Degerloch', 'Stuttgart-Nord', 'Stuttgart-Süd']

export default function CreateListing() {
  const navigate = useNavigate()
  const fileRef = useRef()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    district: '',
    price_per_day: '',
  })
  const [photos, setPhotos] = useState([])
  const [previews, setPreviews] = useState([])
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); setErrors(e => ({ ...e, [k]: '' })) }

  const addPhotos = (files) => {
    const valid = Array.from(files).filter(f => f.type.startsWith('image/') && f.size < 5 * 1024 * 1024)
    const newPhotos = [...photos, ...valid].slice(0, 5)
    setPhotos(newPhotos)
    setPreviews(newPhotos.map(f => URL.createObjectURL(f)))
  }

  const removePhoto = (i) => {
    const p = photos.filter((_, idx) => idx !== i)
    setPhotos(p)
    setPreviews(p.map(f => URL.createObjectURL(f)))
  }

  const validateStep1 = () => {
    const e = {}
    if (!form.title.trim() || form.title.length < 3) e.title = 'Titel mindestens 3 Zeichen'
    if (!form.category) e.category = 'Kategorie auswählen'
    if (!form.district) e.district = 'Stadtteil auswählen'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const validateStep2 = () => {
    const e = {}
    const p = parseFloat(form.price_per_day)
    if (!form.price_per_day || isNaN(p) || p < 0.5) e.price_per_day = 'Mindestpreis: 0,50 €/Tag'
    if (p > 500) e.price_per_day = 'Maximalpreis: 500 €/Tag'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const validateStep3 = () => {
    const e = {}
    if (photos.length === 0) e.photos = 'Mindestens 1 Foto erforderlich'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const next = () => {
    if (step === 1 && !validateStep1()) return
    if (step === 2 && !validateStep2()) return
    setStep(s => s + 1)
  }

  const submit = async () => {
    if (!validateStep3()) return
    setLoading(true)
    try {
      const fd = new FormData()
      fd.append('title', form.title)
      fd.append('description', form.description)
      fd.append('category', form.category)
      fd.append('district', form.district)
      fd.append('price_per_day', form.price_per_day)
      photos.forEach(p => fd.append('photos', p))
      const data = await api.upload('/listings', fd)
      navigate(`/listing/${data.id}`)
    } catch (err) {
      setErrors({ general: err.message })
    } finally {
      setLoading(false)
    }
  }

  const progress = (step / 3) * 100

  return (
    <div style={{ minHeight: '100vh', background: '#fff', maxWidth: 480, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ padding: '16px 16px 12px', borderBottom: '1px solid var(--border)', position: 'sticky', top: 0, background: '#fff', zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
          {step > 1 ? (
            <button onClick={() => setStep(s => s - 1)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--text2)', padding: 0 }}>←</button>
          ) : (
            <button onClick={() => navigate(-1)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: 'var(--text2)', padding: 0 }}>✕</button>
          )}
          <div>
            <div style={{ fontSize: 16, fontWeight: 900 }}>Artikel verleihen</div>
            <div style={{ fontSize: 11, color: 'var(--text2)' }}>Schritt {step} von 3</div>
          </div>
        </div>
        <div style={{ height: 4, background: 'var(--gray-100)', borderRadius: 4, overflow: 'hidden' }}>
          <div style={{ height: '100%', background: 'var(--green)', borderRadius: 4, width: `${progress}%`, transition: 'width .3s' }} />
        </div>
      </div>

      <div style={{ padding: '24px 16px 100px' }}>

        {/* Step 1: Basics */}
        {step === 1 && (
          <>
            <h2 style={{ fontSize: 18, fontWeight: 900, marginBottom: 4 }}>Was möchtest du verleihen?</h2>
            <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 24 }}>Gib deinem Artikel einen guten Titel und wähle eine Kategorie.</p>

            <div className="input-wrap">
              <label className="label">Titel *</label>
              <input
                className={`input${errors.title ? ' err' : ''}`}
                placeholder="z.B. Bohrmaschine Bosch 18V"
                value={form.title}
                onChange={e => set('title', e.target.value)}
                maxLength={80}
              />
              {errors.title
                ? <span className="err-msg">{errors.title}</span>
                : <span className="hint">{form.title.length}/80 Zeichen</span>
              }
            </div>

            <div className="input-wrap">
              <label className="label">Beschreibung</label>
              <textarea
                className="input"
                rows={3}
                placeholder="Zustand, Besonderheiten, was wird mitgeliefert…"
                value={form.description}
                onChange={e => set('description', e.target.value)}
                style={{ resize: 'none' }}
                maxLength={500}
              />
              <span className="hint">{form.description.length}/500</span>
            </div>

            <div className="input-wrap">
              <label className="label">Kategorie *</label>
              {errors.category && <span className="err-msg">{errors.category}</span>}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginTop: 4 }}>
                {CATS.map(c => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => set('category', c.id)}
                    style={{
                      padding: '10px 4px',
                      borderRadius: 10,
                      border: `2px solid ${form.category === c.id ? 'var(--green)' : 'var(--border)'}`,
                      background: form.category === c.id ? 'var(--green-bg)' : '#fff',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: 4,
                      fontSize: 22,
                    }}
                  >
                    <span>{c.icon}</span>
                    <span style={{ fontSize: 10, fontWeight: 700, color: form.category === c.id ? 'var(--green-dark)' : 'var(--text2)' }}>{c.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="input-wrap">
              <label className="label">Stadtteil *</label>
              <select className={`input${errors.district ? ' err' : ''}`} value={form.district} onChange={e => set('district', e.target.value)}>
                <option value="">Stadtteil wählen…</option>
                {DISTRICTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
              {errors.district && <span className="err-msg">{errors.district}</span>}
            </div>
          </>
        )}

        {/* Step 2: Pricing */}
        {step === 2 && (
          <>
            <h2 style={{ fontSize: 18, fontWeight: 900, marginBottom: 4 }}>Preisgestaltung</h2>
            <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 24 }}>Lege fest, wie viel du pro Tag verlangen möchtest.</p>

            <div className="input-wrap">
              <label className="label">Preis pro Tag (€) *</label>
              <div style={{ position: 'relative' }}>
                <input
                  className={`input${errors.price_per_day ? ' err' : ''}`}
                  type="number"
                  min="0.5"
                  max="500"
                  step="0.5"
                  placeholder="5.00"
                  value={form.price_per_day}
                  onChange={e => set('price_per_day', e.target.value)}
                  style={{ paddingRight: 40 }}
                />
                <span style={{ position: 'absolute', right: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text2)', fontWeight: 700 }}>€</span>
              </div>
              {errors.price_per_day && <span className="err-msg">{errors.price_per_day}</span>}
            </div>

            {form.price_per_day && !errors.price_per_day && (
              <div style={{ marginTop: 16, background: 'var(--green-bg)', borderRadius: 12, padding: 16 }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--green-dark)', marginBottom: 10 }}>💡 Beispielrechnung</div>
                {[1, 3, 7].map(d => (
                  <div key={d} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: 'var(--green-dark)', marginBottom: 4 }}>
                    <span>{d} Tag{d > 1 ? 'e' : ''}</span>
                    <span style={{ fontWeight: 900 }}>{(parseFloat(form.price_per_day) * d).toFixed(2)} €</span>
                  </div>
                ))}
              </div>
            )}

            <div style={{ marginTop: 20, padding: 14, background: 'var(--gray-50)', borderRadius: 12, fontSize: 12, color: 'var(--text2)', lineHeight: 1.6 }}>
              <strong>ℹ️ Hinweis</strong><br />
              Transaktionen laufen direkt zwischen Studierenden. Borrow übernimmt keine Haftung. Wir empfehlen eine Kaution für teure Artikel.
            </div>
          </>
        )}

        {/* Step 3: Photos */}
        {step === 3 && (
          <>
            <h2 style={{ fontSize: 18, fontWeight: 900, marginBottom: 4 }}>Fotos hinzufügen</h2>
            <p style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 24 }}>Gute Fotos erhöhen die Chance auf Buchungen. Bis zu 5 Fotos.</p>

            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              multiple
              style={{ display: 'none' }}
              onChange={e => addPhotos(e.target.files)}
            />

            {previews.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12 }}>
                {previews.map((src, i) => (
                  <div key={i} style={{ position: 'relative', aspectRatio: '1', borderRadius: 10, overflow: 'hidden', border: i === 0 ? '2px solid var(--green)' : '2px solid var(--border)' }}>
                    <img src={src} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="" />
                    {i === 0 && <div style={{ position: 'absolute', bottom: 4, left: 4, fontSize: 9, background: 'var(--green)', color: '#fff', padding: '2px 6px', borderRadius: 8, fontWeight: 800 }}>TITELBILD</div>}
                    <button
                      onClick={() => removePhoto(i)}
                      style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,.6)', border: 'none', borderRadius: '50%', width: 22, height: 22, color: '#fff', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                    >✕</button>
                  </div>
                ))}
                {previews.length < 5 && (
                  <div
                    onClick={() => fileRef.current.click()}
                    style={{ aspectRatio: '1', borderRadius: 10, border: '2px dashed var(--border)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', gap: 4 }}
                  >
                    <span style={{ fontSize: 24 }}>+</span>
                    <span style={{ fontSize: 10, color: 'var(--text2)' }}>Foto</span>
                  </div>
                )}
              </div>
            )}

            {previews.length === 0 && (
              <div
                onClick={() => fileRef.current.click()}
                style={{ border: '2px dashed var(--border)', borderRadius: 16, padding: 40, textAlign: 'center', cursor: 'pointer', marginBottom: 12 }}
              >
                <div style={{ fontSize: 48, marginBottom: 10 }}>📷</div>
                <div style={{ fontSize: 14, fontWeight: 800, marginBottom: 4 }}>Fotos auswählen</div>
                <div style={{ fontSize: 12, color: 'var(--text2)' }}>JPG, PNG · max. 5 MB pro Bild</div>
              </div>
            )}

            {errors.photos && <div className="err-msg" style={{ textAlign: 'center', marginBottom: 12 }}>{errors.photos}</div>}
            {errors.general && <div className="err-msg" style={{ textAlign: 'center', marginBottom: 12 }}>{errors.general}</div>}

            {/* Summary */}
            <div style={{ background: 'var(--gray-50)', borderRadius: 12, padding: 14, marginTop: 8 }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--text2)', marginBottom: 8 }}>Zusammenfassung</div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{form.title}</div>
              <div style={{ fontSize: 12, color: 'var(--text2)', marginTop: 2 }}>{form.district} · {form.price_per_day} €/Tag</div>
            </div>
          </>
        )}
      </div>

      {/* Footer CTA */}
      <div style={{ position: 'fixed', bottom: 64, left: 0, right: 0, maxWidth: 480, margin: '0 auto', padding: '0 16px 12px', background: 'linear-gradient(transparent, #fff 30%)', zIndex: 20 }}>
        {step < 3 ? (
          <button className="btn btn-primary btn-full btn-lg" onClick={next}>
            Weiter →
          </button>
        ) : (
          <button className="btn btn-primary btn-full btn-lg" onClick={submit} disabled={loading}>
            {loading ? <span className="spinner" /> : '🚀 Artikel einstellen'}
          </button>
        )}
      </div>
    </div>
  )
}
