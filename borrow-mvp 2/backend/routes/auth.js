const express = require('express')
const bcrypt = require('bcryptjs')
const jwt = require('jsonwebtoken')
const db = require('../db/database')
const { requireAuth, JWT_SECRET } = require('../middleware/auth')

const router = express.Router()

const ALLOWED_DOMAINS = [
  'uni-stuttgart.de',
  'stud.uni-stuttgart.de',
  'hdm-stuttgart.de',
  's.hdm-stuttgart.de',
  'uni-hohenheim.de',
  'student.uni-hohenheim.de',
]

const UNI_NAMES = {
  'uni-stuttgart.de': 'Uni Stuttgart',
  'stud.uni-stuttgart.de': 'Uni Stuttgart',
  'hdm-stuttgart.de': 'HdM Stuttgart',
  's.hdm-stuttgart.de': 'HdM Stuttgart',
  'uni-hohenheim.de': 'Uni Hohenheim',
  'student.uni-hohenheim.de': 'Uni Hohenheim',
}

const AVATAR_COLORS = ['#58a700', '#1cb0f6', '#ce82ff', '#ff9600', '#e91e8c']

function getUniFromEmail(email) {
  const domain = email.split('@')[1]?.toLowerCase()
  return { domain, uni: UNI_NAMES[domain] || null }
}

function generateCode() {
  return String(Math.floor(100000 + Math.random() * 900000))
}

// POST /api/auth/register
router.post('/register', (req, res) => {
  const { email, name, password } = req.body
  if (!email || !name || !password) return res.status(400).json({ error: 'Alle Felder erforderlich' })
  if (password.length < 8) return res.status(400).json({ error: 'Passwort mindestens 8 Zeichen' })

  const { domain, uni } = getUniFromEmail(email.toLowerCase())
  if (!uni) {
    return res.status(400).json({
      error: 'Nur Hochschul-E-Mails erlaubt: @uni-stuttgart.de, @hdm-stuttgart.de oder @uni-hohenheim.de'
    })
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase())
  if (existing) return res.status(400).json({ error: 'Diese E-Mail ist bereits registriert' })

  const passwordHash = bcrypt.hashSync(password, 10)
  const color = AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)]

  const result = db.prepare(`
    INSERT INTO users (email, name, uni, password_hash, verified, avatar_color)
    VALUES (?, ?, ?, ?, 0, ?)
  `).run(email.toLowerCase(), name.trim(), uni, passwordHash, color)

  // Generate verification code
  const code = generateCode()
  db.prepare('DELETE FROM verification_codes WHERE email = ?').run(email.toLowerCase())
  db.prepare('INSERT INTO verification_codes (email, code) VALUES (?, ?)').run(email.toLowerCase(), code)

  // In production: send email with code. For demo: return code in response
  res.json({
    message: 'Registrierung erfolgreich. Bitte bestätige deine E-Mail.',
    demo_code: code, // DEMO ONLY - in production this would be sent via email
    email: email.toLowerCase()
  })
})

// POST /api/auth/verify
router.post('/verify', (req, res) => {
  const { email, code } = req.body
  if (!email || !code) return res.status(400).json({ error: 'E-Mail und Code erforderlich' })

  const entry = db.prepare(`
    SELECT * FROM verification_codes
    WHERE email = ? AND code = ?
    AND created_at > datetime('now', '-15 minutes')
  `).get(email.toLowerCase(), code)

  if (!entry) return res.status(400).json({ error: 'Code ungültig oder abgelaufen' })

  db.prepare('UPDATE users SET verified = 1 WHERE email = ?').run(email.toLowerCase())
  db.prepare('DELETE FROM verification_codes WHERE email = ?').run(email.toLowerCase())

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase())
  const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' })

  res.json({ token, user: safeUser(user) })
})

// POST /api/auth/login
router.post('/login', (req, res) => {
  const { email, password } = req.body
  if (!email || !password) return res.status(400).json({ error: 'E-Mail und Passwort erforderlich' })

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase())
  if (!user) return res.status(401).json({ error: 'E-Mail oder Passwort falsch' })
  if (!user.verified) return res.status(401).json({ error: 'Bitte bestätige zuerst deine E-Mail' })

  const valid = bcrypt.compareSync(password, user.password_hash)
  if (!valid) return res.status(401).json({ error: 'E-Mail oder Passwort falsch' })

  const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '30d' })
  res.json({ token, user: safeUser(user) })
})

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId)
  if (!user) return res.status(404).json({ error: 'User nicht gefunden' })
  res.json(safeUser(user))
})

// PATCH /api/auth/profile
router.patch('/profile', requireAuth, (req, res) => {
  const { bio } = req.body
  db.prepare('UPDATE users SET bio = ? WHERE id = ?').run(bio || '', req.userId)
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.userId)
  res.json(safeUser(user))
})

function safeUser(u) {
  const { password_hash, ...safe } = u
  return safe
}

module.exports = router
