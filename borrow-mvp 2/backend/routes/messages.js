const express = require('express')
const db = require('../db/database')
const { requireAuth } = require('../middleware/auth')

const router = express.Router()

// GET /api/messages - all chats overview (must come before /:bookingId)
router.get('/', requireAuth, (req, res) => {
  const bookings = db.prepare(`
    SELECT b.*,
      l.title as listing_title,
      renter.name as renter_name,
      owner.name as owner_name,
      (SELECT content FROM messages WHERE booking_id = b.id ORDER BY created_at DESC LIMIT 1) as last_message,
      (SELECT created_at FROM messages WHERE booking_id = b.id ORDER BY created_at DESC LIMIT 1) as last_message_at,
      (SELECT COUNT(*) FROM messages WHERE booking_id = b.id AND sender_id != ? AND read = 0) as unread_count
    FROM bookings b
    JOIN listings l ON b.listing_id = l.id
    JOIN users renter ON b.renter_id = renter.id
    JOIN users owner ON b.owner_id = owner.id
    WHERE (b.renter_id = ? OR b.owner_id = ?)
      AND EXISTS (SELECT 1 FROM messages WHERE booking_id = b.id)
    ORDER BY last_message_at DESC
  `).all(req.userId, req.userId, req.userId)

  res.json(bookings)
})

// GET /api/messages/:bookingId
router.get('/:bookingId', requireAuth, (req, res) => {
  const b = db.prepare(`
    SELECT b.*, l.title as listing_title, l.id as listing_id,
      renter.name as renter_name, owner.name as owner_name
    FROM bookings b
    JOIN listings l ON b.listing_id = l.id
    JOIN users renter ON b.renter_id = renter.id
    JOIN users owner ON b.owner_id = owner.id
    WHERE b.id = ?
  `).get(req.params.bookingId)

  if (!b) return res.status(404).json({ error: 'Buchung nicht gefunden' })
  if (b.renter_id !== req.userId && b.owner_id !== req.userId)
    return res.status(403).json({ error: 'Keine Berechtigung' })

  // Mark messages as read
  db.prepare('UPDATE messages SET read = 1 WHERE booking_id = ? AND sender_id != ?')
    .run(req.params.bookingId, req.userId)

  const messages = db.prepare(`
    SELECT m.*, u.name as sender_name
    FROM messages m
    JOIN users u ON m.sender_id = u.id
    WHERE m.booking_id = ?
    ORDER BY m.created_at ASC
  `).all(req.params.bookingId)

  res.json({ booking: b, messages })
})

// POST /api/messages/:bookingId
router.post('/:bookingId', requireAuth, (req, res) => {
  const { content } = req.body
  if (!content?.trim()) return res.status(400).json({ error: 'Nachricht darf nicht leer sein' })

  const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(req.params.bookingId)
  if (!b) return res.status(404).json({ error: 'Buchung nicht gefunden' })
  if (b.renter_id !== req.userId && b.owner_id !== req.userId)
    return res.status(403).json({ error: 'Keine Berechtigung' })

  const result = db.prepare(
    'INSERT INTO messages (booking_id, sender_id, content) VALUES (?, ?, ?)'
  ).run(req.params.bookingId, req.userId, content.trim())

  const message = db.prepare(`
    SELECT m.*, u.name as sender_name
    FROM messages m JOIN users u ON m.sender_id = u.id
    WHERE m.id = ?
  `).get(result.lastInsertRowid)

  res.status(201).json(message)
})

module.exports = router
