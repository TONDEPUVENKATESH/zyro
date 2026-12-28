# ZYRO

Say it. Zyro does it.

By Zyronix. Contact: zyronixlabs@gmail.com

## Run locally (frontend + database server)
```powershell
npm install
npm run dev:all
```
Open http://localhost:5173

- Email + password (eye show/hide), account saved in server/data.json with hashed password
- Mobile number + 6-box OTP (local test OTP shown on screen + server terminal; add MSG91/Twilio keys for real SMS)
- Continue with Gmail (add GOOGLE_CLIENT_ID/SECRET, see server/.env.example)
- Continue with Apple, Guest
