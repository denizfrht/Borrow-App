const express = require('express')
const cors = require('cors')
const path = require('path')
const fs = require('fs')

const app = express()
const PORT = process.env.PORT || 3001
const IS_PROD = process.env.NODE_ENV === 'production'

// CORS (only needed in dev - in prod frontend is served from same origin)
if (!IS_PROD) {
  app.use(cors({ origin: 'http://localhost:5173', credentials: true }))
}

app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Serve uploaded images
const UPLOADS_DIR = path.join(__dirname, 'uploads')
if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true })
app.use('/uploads', express.static(UPLOADS_DIR))

// API Routes
app.use('/api/auth', require('./routes/auth'))
app.use('/api/listings', require('./routes/listings'))
app.use('/api/bookings', require('./routes/bookings'))
app.use('/api/messages', require('./routes/messages'))
app.use('/api/reviews', require('./routes/reviews'))
app.use('/api/users', require('./routes/users'))

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }))

// Serve React frontend in production
if (IS_PROD) {
  const FRONTEND_DIST = path.join(__dirname, '..', 'frontend', 'dist')
  if (fs.existsSync(FRONTEND_DIST)) {
    app.use(express.static(FRONTEND_DIST))
    app.get('*', (req, res) => {
      res.sendFile(path.join(FRONTEND_DIST, 'index.html'))
    })
  }
}

app.listen(PORT, () => {
  console.log(`🤝 Borrow API running on port ${PORT}`)
  console.log(`   Mode: ${IS_PROD ? 'production' : 'development'}`)
})
