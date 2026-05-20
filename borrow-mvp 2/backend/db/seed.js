const db = require('./database')
const bcrypt = require('bcryptjs')

console.log('🌱 Seeding database...')

// Clear existing data
db.exec(`
  DELETE FROM reviews;
  DELETE FROM messages;
  DELETE FROM bookings;
  DELETE FROM listing_photos;
  DELETE FROM listings;
  DELETE FROM verification_codes;
  DELETE FROM users;
`)

const COLORS = ['#58a700', '#1cb0f6', '#ce82ff', '#ff9600', '#ff4b4b']

// Seed users (Stuttgart unis only)
const users = [
  { email: 'anna.mueller@stud.uni-stuttgart.de', name: 'Anna Müller', uni: 'Uni Stuttgart', bio: 'Maschinenbau 5. Semester – hab viel Werkzeug und Outdoor-Equipment.', color: '#58a700' },
  { email: 's123456@hdm-stuttgart.de', name: 'Jonas Weber', uni: 'HdM Stuttgart', bio: 'Mediendesign 3. Semester. Kameraequipment, Licht, alles für Foto & Video.', color: '#1cb0f6' },
  { email: 'mia.schneider@uni-hohenheim.de', name: 'Mia Schneider', uni: 'Uni Hohenheim', bio: 'Agrarwissenschaften, aber hauptsächlich draußen unterwegs. Camping & Sport.', color: '#ce82ff' },
  { email: 'tim.bauer@stud.uni-stuttgart.de', name: 'Tim Bauer', uni: 'Uni Stuttgart', bio: 'E-Technik 6. Sem. Hab Elektronik und Party-Equipment.', color: '#ff9600' },
]

const hash = bcrypt.hashSync('demo1234', 10)

const insertUser = db.prepare(`
  INSERT INTO users (email, name, uni, password_hash, verified, avatar_color, bio)
  VALUES (?, ?, ?, ?, 1, ?, ?)
`)

const userIds = []
for (const u of users) {
  const result = insertUser.run(u.email, u.name, u.uni, hash, u.color, u.bio)
  userIds.push(result.lastInsertRowid)
}

console.log(`✅ ${users.length} users created`)

// Seed listings (Verleih only, Stuttgart districts)
const listings = [
  {
    user_id: userIds[0], title: 'Bohrmaschine Bosch PSB 750', category: 'tools',
    description: 'Leistungsstarke Schlagbohrmaschine von Bosch, 750W, inkl. komplettem Bohrer-Set (Stein, Holz, Metall) und Koffer. Für alle Heimwerkerprojekte im WG-Zimmer.',
    price_per_day: 5, deposit: 30, district: 'Vaihingen'
  },
  {
    user_id: userIds[0], title: 'Zelt 2 Personen Decathlon', category: 'outdoor',
    description: 'Leichtes 2-Personen-Zelt von Quechua, wasserdicht 2000mm HH, Aufbau in 2 Minuten. Perfekt für Festivals und Wanderurlaub. Neuwertig.',
    price_per_day: 8, deposit: 35, district: 'Vaihingen'
  },
  {
    user_id: userIds[1], title: 'Sony Alpha 6400 Kamera', category: 'electronics',
    description: 'Sony Alpha 6400 mit 16-50mm Kit-Objektiv. 24MP, 4K Video, schneller Autofokus. Ideal für Uni-Projekte, Fotokurse, YouTube. Inkl. 2 Akkus und 64GB SD-Karte.',
    price_per_day: 25, deposit: 150, district: 'Stöckach'
  },
  {
    user_id: userIds[1], title: 'Ringlicht + Stativ Set', category: 'electronics',
    description: '18" LED Ringlicht mit Stativ (bis 2m), 3 Farbtemperaturen, dimmbar. Perfekt für Video-Calls, YouTube, TikTok oder Produktfotos.',
    price_per_day: 8, deposit: 25, district: 'Stöckach'
  },
  {
    user_id: userIds[2], title: 'Schlafsack -5°C Nordisk', category: 'outdoor',
    description: 'Mumienschlafsack von Nordisk, warm bis -5°C, ultraleicht (800g), Packsack inklusive. Kaum benutzt, super Zustand.',
    price_per_day: 6, deposit: 40, district: 'Hohenheim'
  },
  {
    user_id: userIds[2], title: 'Raclette-Grill 8 Personen', category: 'kitchen',
    description: 'Klassischer Raclette-Grill für bis zu 8 Personen, alle 8 Pfännchen vorhanden, mit Grillplatte obendrauf. Ideal für WG-Abende.',
    price_per_day: 7, deposit: 25, district: 'Hohenheim'
  },
  {
    user_id: userIds[3], title: 'JBL Charge 5 Bluetooth Box', category: 'party',
    description: 'JBL Charge 5, 40W, 20h Akku, IP67 wasserdicht. Lädt sogar dein Handy auf. Für Partys, Ausflüge, alles.',
    price_per_day: 6, deposit: 30, district: 'Stadtmitte'
  },
  {
    user_id: userIds[3], title: 'Beamer Epson Full HD 3300 Lumen', category: 'party',
    description: 'Epson EB-W52 Full HD Beamer, 3300 Lumen, sehr hell auch tagsüber. Inkl. HDMI-Kabel und Fernbedienung. Perfekt für Filmabende oder Präsentationen.',
    price_per_day: 18, deposit: 60, district: 'Stadtmitte'
  },
  {
    user_id: userIds[0], title: 'Wanderrucksack 60L Osprey', category: 'outdoor',
    description: 'Osprey Atmos AG 65L, Rückenlänge anpassbar, Hüftgurt, alle Taschen. Für längere Touren oder Interrail. Sehr guter Zustand.',
    price_per_day: 7, deposit: 45, district: 'Vaihingen'
  },
  {
    user_id: userIds[1], title: 'Stativ Carbon Manfrotto', category: 'electronics',
    description: 'Manfrotto Carbon-Stativ, bis 2,5m Höhe, max 8kg Traglast, mit Kugelkopf. Kompatibel mit allen Kameras und Smartphones.',
    price_per_day: 5, deposit: 30, district: 'Stöckach'
  },
  {
    user_id: userIds[2], title: 'Eismaschine Eis am Stiel', category: 'kitchen',
    description: 'Eismaschine mit Kompressor, kein Vorfrieren nötig, 1,5L Kapazität. Macht Speiseeis, Sorbet, frozen Yogurt. Für Sommer-WG-Partys.',
    price_per_day: 6, deposit: 20, district: 'Hohenheim'
  },
  {
    user_id: userIds[3], title: 'Akkuschrauber DeWalt 18V', category: 'tools',
    description: 'DeWalt DCD771 18V Akkuschrauber, 2 Akkus, Schnellladegerät, Koffer. 25 Drehmomentstufen, super für alle Montagearbeiten.',
    price_per_day: 6, deposit: 35, district: 'Stadtmitte'
  },
]

const insertListing = db.prepare(`
  INSERT INTO listings (user_id, title, description, category, price_per_day, deposit, district)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`)

const listingIds = []
for (const l of listings) {
  const result = insertListing.run(l.user_id, l.title, l.description, l.category, l.price_per_day, l.deposit, l.district)
  listingIds.push(result.lastInsertRowid)
}

console.log(`✅ ${listings.length} listings created`)

// Seed one completed booking with review (for demo purposes)
const booking = db.prepare(`
  INSERT INTO bookings (listing_id, renter_id, owner_id, start_date, end_date, days, total_price, deposit, message, status)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`).run(listingIds[0], userIds[1], userIds[0], '2026-05-01', '2026-05-03', 2, 10, 30, 'Hey, brauche die Bohrmaschine kurz für Regalaufhängung!', 'completed')

db.prepare(`INSERT INTO messages (booking_id, sender_id, content) VALUES (?, ?, ?)`).run(booking.lastInsertRowid, userIds[1], 'Hey, brauche die Bohrmaschine kurz für Regalaufhängung!')
db.prepare(`INSERT INTO messages (booking_id, sender_id, content) VALUES (?, ?, ?)`).run(booking.lastInsertRowid, userIds[0], 'Klar, passt super! Treffen uns am 1. Mai am Seminargebäude.')
db.prepare(`INSERT INTO messages (booking_id, sender_id, content) VALUES (?, ?, ?)`).run(booking.lastInsertRowid, userIds[1], 'Perfekt, danke!')

db.prepare(`INSERT INTO reviews (booking_id, from_user_id, to_user_id, rating, comment) VALUES (?, ?, ?, ?, ?)`).run(
  booking.lastInsertRowid, userIds[1], userIds[0], 5, 'Super unkompliziert, Bohrmaschine war top! Gerne wieder.'
)
db.prepare(`INSERT INTO reviews (booking_id, from_user_id, to_user_id, rating, comment) VALUES (?, ?, ?, ?, ?)`).run(
  booking.lastInsertRowid, userIds[0], userIds[1], 5, 'Sehr zuverlässig, pünktlich und hat alles sorgfältig zurückgegeben.'
)

console.log('✅ Demo booking + reviews created')
console.log('')
console.log('🎉 Seed complete! Demo accounts:')
users.forEach(u => console.log(`   ${u.email}  |  Passwort: demo1234`))
