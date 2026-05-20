const jwt = require('jsonwebtoken')
const JWT_SECRET = process.env.JWT_SECRET || 'borrow-stuttgart-secret-2026'

function requireAuth(req, res, next) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Nicht eingeloggt' })
  }
  const token = header.slice(7)
  try {
    const payload = jwt.verify(token, JWT_SECRET)
    req.userId = payload.userId
    next()
  } catch {
    return res.status(401).json({ error: 'Token ungültig oder abgelaufen' })
  }
}

module.exports = { requireAuth, JWT_SECRET }
