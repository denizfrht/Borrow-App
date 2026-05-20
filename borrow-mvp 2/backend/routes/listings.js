const express = require('express')
const multer = require('multer')
const path = require('path')
const fs = require('fs')
const db = require('../db/database')
const { requireAuth } = require('../middleware/auth')

const router = express.Router()

// Multer setup
const UPLOADS_DIR = path.join(__dirname, '..', 'uploads')
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true })

const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`)
  }
})

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true)
    else cb(new Error('Nur Bilder erlaubt'))
  }
})

function enrichListing(listing) {
  const photos = db.prepare('SELECT filename FROM listing_photos WHERE listing_id = ? ORDER BY order_index').all(listing.id)
  const owner = db.prepare('SELECT id, name, email, uni, verified FROM users WHERE id = ?').get(listing.user_id)
  const reviews = db.prepare('SELECT AVG(rating) as avg, COUNT(*) as count FROM reviews WHERE to_user_id = ?').get(listing.user_id)
  return {
    ...listing,
    owner_id: listing.user_id,
    owner_name: owner?.name,
    photos: photos.map(p => `/uploads/${p.filename}`),
    rating: reviews.avg ? Math.round(reviews.avg * 10) / 10 : null,
    review_count: reviews.count
  }
}

// GET /api/listings
router.get('/', (req, res) => {
  const { search, category, district, min_price, max_price, owner_id } = req.query

  let sql = 'SELECT * FROM listings WHERE 1=1'
  const params = []

  // When browsing publicly, only show available listings (unless filtering by owner)
  if (!owner_id) {
    sql += ' AND available = 1'
  }

  if (owner_id) {
    sql += ' AND user_id = ?'
    params.push(Number(owner_id))
  }
  if (search) {
    sql += ' AND (title LIKE ? OR description LIKE ?)'
    params.push(`%${search}%`, `%${search}%`)
  }
  if (category && category !== 'all') {
    sql += ' AND category = ?'
    params.push(category)
  }
  if (district) {
    sql += ' AND district = ?'
    params.push(district)
  }
  if (min_price) {
    sql += ' AND price_per_day >= ?'
    params.push(Number(min_price))
  }
  if (max_price) {
    sql += ' AND price_per_day <= ?'
    params.push(Number(max_price))
  }

  sql += ' ORDER BY created_at DESC'

  const listings = db.prepare(sql).all(...params)
  res.json(listings.map(enrichListing))
})

// GET /api/listings/:id
router.get('/:id', (req, res) => {
  const listing = db.prepare('SELECT * FROM listings WHERE id = ?').get(req.params.id)
  if (!listing) return res.status(404).json({ error: 'Anzeige nicht gefunden' })
  res.json(enrichListing(listing))
})

// POST /api/listings
router.post('/', requireAuth, upload.array('photos', 5), (req, res) => {
  const { title, description, category, price_per_day, district } = req.body

  if (!title || !category || !price_per_day || !district) {
    return res.status(400).json({ error: 'Titel, Kategorie, Preis und Stadtteil sind erforderlich' })
  }
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'Mindestens 1 Foto erforderlich' })
  }

  const result = db.prepare(`
    INSERT INTO listings (user_id, title, description, category, price_per_day, deposit, district)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(req.userId, title.trim(), (description || '').trim(), category, Number(price_per_day), 0, district)

  const listingId = result.lastInsertRowid

  const insertPhoto = db.prepare('INSERT INTO listing_photos (listing_id, filename, order_index) VALUES (?, ?, ?)')
  req.files.forEach((file, i) => insertPhoto.run(listingId, file.filename, i))

  const listing = db.prepare('SELECT * FROM listings WHERE id = ?').get(listingId)
  res.status(201).json(enrichListing(listing))
})

// PATCH /api/listings/:id
router.patch('/:id', requireAuth, (req, res) => {
  const listing = db.prepare('SELECT * FROM listings WHERE id = ?').get(req.params.id)
  if (!listing) return res.status(404).json({ error: 'Nicht gefunden' })
  if (listing.user_id !== req.userId) return res.status(403).json({ error: 'Keine Berechtigung' })

  const { title, description, price_per_day, deposit, district, available } = req.body

  db.prepare(`
    UPDATE listings SET
      title = COALESCE(?, title),
      description = COALESCE(?, description),
      price_per_day = COALESCE(?, price_per_day),
      deposit = COALESCE(?, deposit),
      district = COALESCE(?, district),
      available = COALESCE(?, available)
    WHERE id = ?
  `).run(title, description, price_per_day, deposit, district, available, req.params.id)

  res.json(enrichListing(db.prepare('SELECT * FROM listings WHERE id = ?').get(req.params.id)))
})

// DELETE /api/listings/:id
router.delete('/:id', requireAuth, (req, res) => {
  const listing = db.prepare('SELECT * FROM listings WHERE id = ?').get(req.params.id)
  if (!listing) return res.status(404).json({ error: 'Nicht gefunden' })
  if (listing.user_id !== req.userId) return res.status(403).json({ error: 'Keine Berechtigung' })

  const active = db.prepare(`SELECT id FROM bookings WHERE listing_id = ? AND status IN ('pending','accepted','active')`).get(req.params.id)
  if (active) return res.status(400).json({ error: 'Anzeige hat noch aktive Buchungen' })

  // Delete photos from disk
  const photos = db.prepare('SELECT filename FROM listing_photos WHERE listing_id = ?').all(req.params.id)
  photos.forEach(p => {
    const filePath = path.join(UPLOADS_DIR, p.filename)
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
  })

  db.prepare('DELETE FROM listings WHERE id = ?').run(req.params.id)
  res.json({ message: 'Anzeige gelöscht' })
})

// GET /api/listings/user/:userId
router.get('/user/:userId', (req, res) => {
  const listings = db.prepare('SELECT * FROM listings WHERE user_id = ? ORDER BY created_at DESC').all(req.params.userId)
  res.json(listings.map(enrichListing))
})

module.exports = router
