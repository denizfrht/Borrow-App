const express = require('express')
const db = require('../db/database')
const { requireAuth } = require('../middleware/auth')

const router = express.Router()

// GET /api/reviews/user/:userId  (must come before /:bookingId to avoid conflict)
router.get('/user/:userId', (req, res) => {
  const reviews = db.prepare(`
    SELECT r.*, u.name as reviewer_name, l.title as listing_title
    FROM reviews r
    JOIN users u ON r.from_user_id = u.id
    LEFT JOIN bookings b ON r.booking_id = b.id
    LEFT JOIN listings l ON b.listing_id = l.id
    WHERE r.to_user_id = ?
    ORDER BY r.created_at DESC
  `).all(req.params.userId)

  const stats = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as count FROM reviews WHERE to_user_id = ?').get(req.params.userId)

  res.json({ reviews, avg: stats.avg ? Math.round(stats.avg * 10) / 10 : null, count: stats.count })
})

// GET /api/reviews/listing/:listingId
router.get('/listing/:listingId', (req, res) => {
  const reviews = db.prepare(`
    SELECT r.*, u.name as reviewer_name
    FROM reviews r
    JOIN users u ON r.from_user_id = u.id
    JOIN bookings b ON r.booking_id = b.id
    WHERE b.listing_id = ?
    ORDER BY r.created_at DESC
  `).all(req.params.listingId)

  res.json(reviews)
})

// POST /api/reviews/:bookingId
router.post('/:bookingId', requireAuth, (req, res) => {
  const { rating, comment } = req.body
  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ error: 'Bewertung 1-5 erforderlich' })

  const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.bookingId)
  if (!b) return res.status(404).json({ error: 'Buchung nicht gefunden' })
  if (b.status !== 'completed') return res.status(400).json({ error: 'Buchung muss abgeschlossen sein' })
  if (b.renter_id !== req.userId && b.owner_id !== req.userId) return res.status(403).json({ error: 'Keine Berechtigung' })

  const toUserId = b.renter_id === req.userId ? b.owner_id : b.renter_id

  const existing = db.prepare('SELECT id FROM reviews WHERE booking_id = ? AND from_user_id = ?').get(req.params.bookingId, req.userId)
  if (existing) return res.status(400).json({ error: 'Du hast diese Buchung bereits bewertet' })

  db.prepare('INSERT INTO reviews (booking_id, from_user_id, to_user_id, rating, comment) VALUES (?, ?, ?, ?, ?)').run(
    req.params.bookingId, req.userId, toUserId, rating, comment || ''
  )

  res.json({ message: 'Bewertung gespeichert' })
})

module.exports = router
