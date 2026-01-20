# meet.io

Anonymous chat app with matchmaking (Next.js + Socket.IO + Redis).

## Requirements
- Node.js 18+
- Redis (local or remote)

## Setup
```powershell
# from repo root (c:\laragon\www\meet.io)

# server
cd server
npm install
copy .env.example .env
# edit .env if needed:
# REDIS_URL=redis://localhost:6379
npm run dev

# in another terminal: web
cd ..\web
npm install
npm run dev
```

## URLs
- Web: http://localhost:3000
- Server: http://localhost:4000

## Notes
- Place ambience file at `web/public/audio/bar-ambience.mp3` (optional).
