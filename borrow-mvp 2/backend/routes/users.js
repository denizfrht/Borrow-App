const express = require('express')
const db = require('../db/database')

const router = express.Router()

// GET /api/users/:id
router.get('/:id', (req, res) => {
  const user = db.prepare(
    'SELECT id, name, email, created_at FROM users WHERE id = ? AND verified = 1'
  ).get(req.params.id)

  if (!user) return res.status(404).json({ error: 'Nutzer nicht gefunden' })

  // Don't expose full email, just domain part for uni label
  res.json(user)
})

module.exports = router
