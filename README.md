# Vaani

*Vaani* (वाणी) means voice.

Weavers, potters and other makers in India sell more and more online, but a good listing needs typing, and usually English. So most listings go up as a photo and a price. The things that make a handmade piece worth buying, what it's made of, how it was made, how long it took, never reach the buyer.

Yet these same makers describe their work out loud to every customer who walks in. Vaani lets them do just that. Take one photo, talk about the piece for half a minute, and Vaani writes the listing in English and Hindi, ready for WhatsApp or a marketplace like Meesho.

## Try it

```bash
docker compose up --build
```

Open http://localhost:3000. No keys or `.env` needed.

No microphone, or no Hindi? Click **Try a sample**. It uses a sample photo and plays a sample answer at every step.

For your own voice, use Chrome. Without Docker:

```bash
npm install
npm run build && npm start   # http://localhost:3000
npm test
```

## How it works

1. **Take a photo.** Just one.
2. **Talk.** Hold the mic and describe the piece the way you'd tell a customer. The words show up as you speak.
3. **Answer what's missing.** If the product, material, technique, colour or price wasn't clear, Vaani asks for it by voice, one thing at a time. If a price sounds off (₹250 for a silk sari), it asks which one you meant.
4. **Listen and confirm.** Vaani reads the listing back. Say yes, or just say what to change.
5. **Post.** WhatsApp opens with the photo and text. Meesho shows a preview.

A few things it's careful about:

- It never adds anything the maker didn't say. If something is missing, it asks.
- Spoken numbers become digits: "ढाई हज़ार" is ₹2,500.
- Craft words keep their name in English, with the meaning in brackets: *booti (small woven motif)*.
- It copes with noisy rooms. Unclear answers get one retry, then it switches to short questions.
- No network? The photo and recording are saved on the phone and finished later.

## Speech by Wispr Flow

Speech recognition runs on the [Wispr Flow API](https://api-docs.wisprflow.ai/). Put your key in `.env` as `WISPR_API_KEY` (see `.env.example`).

The browser records each answer and the server sends it to Wispr, along with a list of about 100 craft words so they come back spelled right. The key stays on the server. Without a key, the browser's own speech recognition is used, so the app still works.

The rest is ours: a small Hindi parser in `src/lib/` reads the facts out of what was said and writes the listing. No paid AI model, no per-listing cost beyond the transcription. Replies are spoken by the phone's built-in Hindi voice. Listings are saved on the device, with no login.

## Where things are

```
server/index.js        serves the app, talks to Wispr Flow
shared/glossary.json   craft words and their common mishearings
src/flow/flow.ts       the conversation, step by step
src/lib/capture.ts     microphone and recording
src/lib/listing.ts     reads the facts, writes the listing
src/screens/           home, the listing studio, saved listings
```

Built with React, Vite, Tailwind and Express.

## Still to do

- Test Hindi with a live Wispr key (Hindi isn't listed in Wispr's public docs yet).
- Post straight to Meesho instead of showing a preview.
- More Indian languages.
- Sync listings across devices.
