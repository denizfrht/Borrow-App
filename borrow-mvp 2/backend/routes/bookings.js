const express = require('express')
const db = require('../db/database')
const { requireAuth } = require('../middleware/auth')

const router = express.Router()

function enrichBooking(b) {
  const listing = db.prepare('SELECT id, title, price_per_day, deposit FROM listings WHERE id = ?').get(b.listing_id)
  const photos = db.prepare('SELECT filename FROM listing_photos WHERE listing_id = ? ORDER BY order_index LIMIT 1').all(b.listing_id)
  const renter = db.prepare('SELECT id, name, uni, avatar_color FROM users WHERE id = ?').get(b.renter_id)
  const owner = db.prepare('SELECT id, name, uni, avatar_color FROM users WHERE id = ?').get(b.owner_id)
  const unread = db.prepare('SELECT COUNT(*) as c FROM messages WHERE booking_id = ? AND sender_id != ? AND read = 0').get(b.id, b.renter_id)
  return {
    ...b,
    listing: listing ? { ...listing, photo: photos[0] ? `/uploads/${photos[0].filename}` : null } : null,
    renter,
    owner,
    unread_count: unread.c
  }
}

// GET /api/bookings/mine - as renter
router.get('/mine', requireAuth, (req, res) => {
  const bookings = db.prepare(`
    SELECT * FROM bookings WHERE renter_id = ? ORDER BY created_at DESC
  `).all(req.userId)
  res.json(bookings.map(enrichBooking))
})

// GET /api/bookings/incoming - as owner
router.get('/incoming', requireAuth, (req, res) => {
  const bookings = db.prepare(`
    SELECT * FROM bookings WHERE owner_id = ? ORDER BY created_at DESC
  `).all(req.userId)
  res.json(bookings.map(enrichBooking))
})

// GET /api/bookings/:id
router.get('/:id', requireAuth, (req, res) => {
  const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id)
  if (!b) return res.status(404).json({ error: 'Buchung nicht gefunden' })
  if (b.renter_id !== req.userId && b.owner_id !== req.userId)
    return res.status(403).json({ error: 'Keine Berechtigung' })
  res.json(enrichBooking(b))
})

// POST /api/bookings - create booking request
router.post('/', requireAuth, (req, res) => {
  const { listing_id, start_date, end_date, message } = req.body
  if (!listing_id || !start_date || !end_date) return res.status(400).json({ error: 'Fehlende Felder' })

  const listing = db.prepare('SELECT * FROM listings WHERE id = ? AND available = 1').get(listing_id)
  if (!listing) return res.status(404).json({ error: 'Anzeige nicht gefunden oder nicht verfügbar' })
  if (listing.user_id === req.userId) return res.status(400).json({ error: 'Eigene Anzeige kann nicht gebucht werden' })

  const start = new Date(start_date)
  const end = new Date(end_date)
  if (end <= start) return res.status(400).json({ error: 'Enddatum muss nach Startdatum liegen' })

  const days = Math.ceil((end - start) / 86400000)
  const total_price = listing.price_per_day * days

  // Check for conflicting bookings
  const conflict = db.prepare(`
    SELECT id FROM bookings
    WHERE listing_id = ? AND status IN ('accepted', 'active')
    AND NOT (end_date <= ? OR start_date >= ?)
  `).get(listing_id, start_date, end_date)
  if (conflict) return res.status(400).json({ error: 'Dieser Zeitraum ist bereits gebucht' })

  const result = db.prepare(`
    INSERT INTO bookings (listing_id, renter_id, owner_id, start_date, end_date, days, total_price, deposit, message)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(listing_id, req.userId, listing.user_id, start_date, end_date, days, total_price, listing.deposit, message || '')

  // Auto-create first chat message
  if (message) {
    db.prepare('INSERT INTO messages (booking_id, sender_id, content) VALUES (?, ?, ?)').run(result.lastInsertRowid, req.userId, message)
  }

  const booking = db.prepare('SELECT * FROM bookings WHERE id = ?').get(result.lastInsertRowid)
  res.status(201).json(enrichBooking(booking))
})

// PATCH /api/bookings/:id/accept
router.patch('/:id/accept', requireAuth, (req, res) => {
  const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id)
  if (!b || b.owner_id !== req.userId) return res.status(403).json({ error: 'Keine Berechtigung' })
  if (b.status !== 'pending') return res.status(400).json({ error: 'Buchung kann nicht mehr angenommen werden' })

  db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run('accepted', req.params.id)

  // Auto message
  const owner = db.prepare('SELECT name FROM users WHERE id = ?').get(req.userId)
  db.prepare('INSERT INTO messages (booking_id, sender_id, content, is_system) VALUES (?, ?, ?, 1)').run(
    req.params.id, req.userId, `✅ ${owner.name} hat deine Buchungsanfrage angenommen! Bitte koordiniere die Übergabe hier.`
  )

  res.json(enrichBooking(db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id)))
})

// PATCH /api/bookings/:id/reject
router.patch('/:id/reject', requireAuth, (req, res) => {
  const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id)
  if (!b || b.owner_id !== req.userId) return res.status(403).json({ error: 'Keine Berechtigung' })
  if (b.status !== 'pending') return res.status(400).json({ error: 'Buchung kann nicht mehr abgelehnt werden' })

  db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run('rejected', req.params.id)

  const owner = db.prepare('SELECT name FROM users WHERE id = ?').get(req.userId)
  db.prepare('INSERT INTO messages (booking_id, sender_id, content, is_system) VALUES (?, ?, ?, 1)').run(
    req.params.id, req.userId, `❌ ${owner.name} hat die Buchungsanfrage leider abgelehnt.`
  )

  res.json(enrichBooking(db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id)))
})

// PATCH /api/bookings/:id/handover - confirm handover (both parties)
router.patch('/:id/handover', requireAuth, (req, res) => {
  const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id)
  if (!b) return res.status(404).json({ error: 'Nicht gefunden' })
  if (b.renter_id !== req.userId && b.owner_id !== req.userId) return res.status(403).json({ error: 'Keine Berechtigung' })
  if (b.status !== 'accepted') return res.status(400).json({ error: 'Buchung muss angenommen sein' })

  db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run('active', req.params.id)

  db.prepare('INSERT INTO messages (booking_id, sender_id, content, is_system) VALUES (?, ?, ?, 1)').run(
    req.params.id, req.userId, '🤝 Übergabe wurde bestätigt! Das Leihverhältnis ist jetzt aktiv.'
  )

  res.json(enrichBooking(db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id)))
})

// PATCH /api/bookings/:id/return - confirm return (both parties)
router.patch('/:id/return', requireAuth, (req, res) => {
  const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id)
  if (!b) return res.status(404).json({ error: 'Nicht gefunden' })
  if (b.renter_id !== req.userId && b.owner_id !== req.userId) return res.status(403).json({ error: 'Keine Berechtigung' })
  if (b.status !== 'active') return res.status(400).json({ error: 'Buchung muss aktiv sein' })

  db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run('completed', req.params.id)

  db.prepare('INSERT INTO messages (booking_id, sender_id, content, is_system) VALUES (?, ?, ?, 1)').run(
    req.params.id, req.userId, '✅ Rückgabe bestätigt! Kaution wird freigegeben. Bitte hinterlasse eine Bewertung.'
  )

  res.json(enrichBooking(db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.id)))
})

module.exports = router
