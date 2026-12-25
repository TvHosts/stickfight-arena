# StickFight Arena
## Run
`npm install` then `npm start` (Node 18.11+). On the TV open `http://<your-computer-LAN-IP>:3000` (not localhost, or phones can't join). Phones on the same Wi-Fi scan the QR. `npm run dev` restarts on changes.
## Deploy (Render)
Push to GitHub, create a Web Service, build `npm install`, start `npm start`. Optionally set `PUBLIC_URL`. Use one instance: rooms live in memory. Vercel's serverless model is a poor fit for this long-running game loop.
`.env.example` lists variables; set them in your shell or host.
## Architecture
Phones send only a button bitmask. The server simulates at 60 Hz (`server/engine.js`) and sends state at 30 Hz; the TV only draws it (`client/tv.js`). Characters and arenas are data in `shared/roster.js`. The TV holds a host key and each phone a token, used to reconnect.
