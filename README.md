# JavaGoat / PostAutomation

JavaGoat is an Express-based social-media automation dashboard with Firebase Authentication, Firebase Realtime Database, AI-assisted post generation, news/RSS workflows, branded image rendering, scheduling, and an image editor.

## Requirements

- Node.js 20+
- A Firebase project with Authentication and Realtime Database enabled
- Firebase Admin service-account credentials
- API credentials for any social platforms you want to connect
- Gemini API keys for AI post generation

## Run locally

```bash
npm install
cp .env.example .env
# Fill in the values in .env
npm start
```

Open <http://localhost:3000>.

## Required environment variables

- `FIREBASE_DATABASE_URL`
- Either `FIREBASE_SERVICE_ACCOUNT` (JSON) or the three split Firebase service-account variables
- `APP_SECRET`: a long random value used to encrypt stored platform credentials

Optional variables include `PUBLIC_URL`, `CRON_SECRET`, and `DEFAULT_TZ`.

Never commit `.env`, Firebase service-account JSON, platform access tokens, or API keys. The Firebase web configuration in the frontend identifies the client project; it is not a substitute for server-side Admin credentials.

## Vercel

This project includes `vercel.json` with a daily cron route. Import the repository into Vercel, set the environment variables in the Vercel project settings, and deploy with Node.js 20. For reliable 24/7 scheduling, configure an external cron service to call `/api/cron` every five minutes using the `CRON_SECRET` value, because Vercel cron frequency and plan limits vary.

## Supported platforms

Facebook Pages, Instagram Business/Creator accounts, X/Twitter, Pinterest, Telegram, and LinkedIn.
