# 🤝 borrow — MVP

Peer-to-peer Verleihplattform für Stuttgarter Studierende.
Nur für: **Uni Stuttgart · HdM Stuttgart · Uni Hohenheim**

---

## Schnellstart (lokal)

```bash
# 1. Abhängigkeiten installieren
npm run install:all

# 2. Datenbank mit Demo-Daten befüllen
npm run seed

# 3. Frontend + Backend gleichzeitig starten
npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001

---

## Demo-Zugänge

| E-Mail | Passwort |
|---|---|
| anna.mueller@stud.uni-stuttgart.de | demo1234 |
| s123456@hdm-stuttgart.de | demo1234 |
| mia.schneider@uni-hohenheim.de | demo1234 |

> **Hinweis:** Im Demo-Modus wird der E-Mail-Verifizierungscode direkt auf dem Bildschirm angezeigt (kein echter E-Mail-Versand).

---

## Deployment auf Render.com (kostenlos)

1. Repo auf GitHub pushen
2. Auf [render.com](https://render.com) → **New Web Service** → Repo auswählen
3. Einstellungen:
   - **Build Command:** `npm run install:all && npm run build`
   - **Start Command:** `NODE_ENV=production npm start`
   - **Environment Variable:** `JWT_SECRET` → beliebiger langer String

Render baut das React-Frontend und der Express-Server liefert es aus — ein einziger Service, kein separates Hosting nötig.

---

## Projektstruktur

```
borrow-mvp/
├── backend/
│   ├── db/
│   │   ├── database.js     # SQLite Schema
│   │   └── seed.js         # Demo-Daten
│   ├── middleware/
│   │   └── auth.js         # JWT-Middleware
│   ├── routes/
│   │   ├── auth.js         # Register / Verify / Login
│   │   ├── listings.js     # Anzeigen CRUD + Suche
│   │   ├── bookings.js     # Buchungsworkflow
│   │   ├── messages.js     # Chat
│   │   ├── reviews.js      # Bewertungen
│   │   └── users.js        # Nutzerprofil
│   ├── uploads/            # Hochgeladene Fotos (auto-erstellt)
│   ├── data/               # borrow.db (auto-erstellt)
│   └── server.js
└── frontend/
    └── src/
        ├── api/client.js   # Axios-ähnlicher API-Client
        ├── context/        # Auth-Context
        └── pages/
            ├── Login.jsx
            ├── Register.jsx
            ├── Verify.jsx
            ├── Home.jsx
            ├── ListingDetail.jsx
            ├── CreateListing.jsx
            ├── Bookings.jsx
            ├── ChatList.jsx
            ├── Chat.jsx
            └── Profile.jsx
```

---

## Tech Stack

| Bereich | Technologie |
|---|---|
| Frontend | React 18, React Router v6, Vite 5 |
| Backend | Node.js, Express |
| Datenbank | SQLite (better-sqlite3) |
| Auth | JWT (30 Tage), bcryptjs |
| Uploads | Multer (5 MB/Bild, max. 5 Bilder) |
| Deployment | Render.com (kostenlos) |

---

## Features

- ✅ E-Mail-Verifizierung (Hochschul-Domains only)
- ✅ Artikel inserieren mit bis zu 5 Fotos
- ✅ Suche + Filter (Kategorie, Stadtteil, Preis)
- ✅ Buchungsanfragen mit Datum & Preisvorschau
- ✅ Buchungsworkflow: pending → accepted → active → completed
- ✅ In-App-Chat pro Buchung
- ✅ Bewertungssystem nach Abschluss
- ✅ Nutzerprofil mit Anzeigen + Bewertungen
- ❌ Kein Verkauf — nur Verleih
- ❌ Kein Paywall / keine Zahlungsabwicklung (MVP)
