# Dial Deck

A privacy-first, local-first watch collection and wishlist app for horology enthusiasts.

## Run

```bash
npm start
```

Use Expo Go or an Android emulator to open the development build. The current screen includes the collection dashboard and a local add-watch flow.

## Data

User watch data is stored on-device in SQLite (`dial-deck.db`). The `watches` table supports owned and wishlist pieces, collections, movement and battery details, pricing, priorities, photos, URLs, notes, and timestamps. No account, email, phone number, or other PII is required.
