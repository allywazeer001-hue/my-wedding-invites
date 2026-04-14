# Invitation Manager — Setup Guide

## 1. Install Dependencies

```bash
npm install
```

## 2. Configure Environment Variables

Copy `.env.local.example` to `.env.local` and fill in your credentials:

```bash
cp .env.local.example .env.local
```

### Firebase Setup
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project
3. Enable **Firestore Database** (production mode)
4. Enable **Firebase Storage**
5. Go to Project Settings → General → Your apps → Add Web App
6. Copy the config values into `.env.local`

**Firebase Storage CORS** — run this to allow card image delivery to WhatsApp:
```bash
# Install gsutil, then:
gsutil cors set cors.json gs://YOUR_BUCKET_NAME
```
Create `cors.json`:
```json
[{ "origin": ["*"], "method": ["GET"], "maxAgeSeconds": 3600 }]
```

### Google Sheets Setup
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a project → Enable **Google Sheets API**
3. Create a **Service Account** → Download the JSON key
4. Copy `client_email` and `private_key` from the JSON into `.env.local`
5. **Share your Google Sheet** with the service account email (view access)

**Sheet format:**
| Name       | Phone          | ID (optional) |
|------------|----------------|---------------|
| Alice Smith | +27811234567  | VIP001        |

### SMS — Africa's Talking
1. Register at [africastalking.com](https://africastalking.com)
2. Create an API key
3. Fill in `AT_API_KEY`, `AT_USERNAME`, `AT_SENDER_ID`

### SMS — Twilio (alternative)
1. Register at [twilio.com](https://twilio.com)
2. Fill in `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`
3. Set `SMS_PROVIDER=twilio` in `.env.local`

### WhatsApp Cloud API (Meta)
1. Go to [developers.facebook.com](https://developers.facebook.com/)
2. Create a Meta App → Add **WhatsApp** product
3. Set up a test phone number
4. Get your **Phone Number ID** and **Permanent Token**
5. Fill in `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_ID`

> **Important:** WhatsApp recipients must have **opted in** (messaged you first) unless you use an approved template. For events, send a template first or use the 24-hour session window.

## 3. Run Development Server

```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000)

## 4. Build & Deploy

```bash
npm run build
npm start
```

### Deploy to Vercel (recommended)
```bash
npx vercel --prod
```
Set all environment variables in the Vercel dashboard.

## 5. PWA / Mobile App

The app is a **Progressive Web App (PWA)**. To install on mobile:
- Open the deployed URL in Chrome/Safari on your phone
- Tap **"Add to Home Screen"**
- It will behave like a native app with offline support

## 6. Workflow

1. **Create an Event** → Dashboard → New Event
2. **Import Guests** → Event → Guests → Import from Sheets
3. **Design a Card** → Event → Cards → drag QR + Name, upload background
4. **Generate Cards** → Cards page → "Generate All Cards" button
5. **Send Messages** → Guests page → "Send Messages"
   - Choose SMS or WhatsApp
   - Select a message template
   - For WhatsApp: attach each guest's card automatically
6. **Scan QR at Door** → Event → Scan QR (open on phone)

## Firestore Security Rules

For production, update Firestore rules at Firebase Console:
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      // TODO: Add proper auth rules before going live
      allow read, write: if true;
    }
  }
}
```
