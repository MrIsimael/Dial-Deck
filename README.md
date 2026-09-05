# Dial Deck

A privacy-first, local-first watch collection and wishlist app for horology enthusiasts.

## Overview

Dial Deck is an Expo + React Native app for tracking:

- owned watches in a personal vault
- wishlist targets
- collections and colorways
- movement, battery, wear, service, pricing, and image metadata

All core data is stored locally on-device in SQLite. The app does not require an account or any personal identity data.

## Architecture At A Glance

The active app uses Expo Router as its runtime entry:

```text
expo-router/entry
  -> app/_layout.tsx
     -> initializeDatabase()
     -> WatchProvider
        -> route screens
        -> lib/db.ts
           -> SQLite (dial-deck.db)
```

### Main Layers

- `app/`: Route files for the live app, including tabs, add/edit modal, and watch detail screen
- `context/WatchContext.tsx`: App-facing state and mutation layer used by screens
- `lib/db.ts`: SQLite schema, seed data, migrations, and CRUD operations
- `theme/colors.ts`: Shared semantic colors and UI token helpers
- `components/`: Reusable UI pieces such as the collection creation modal

### Main User Flows

- Vault browsing: view owned watches, search, sort, filter by collection, and log wear
- Wishlist management: track target watches, value, priority, and move acquired pieces into the vault
- Add/edit flow: create or update watch records, including photos and technical details
- Detail view: inspect specs, images, service history, battery status, and edit/delete actions

## Repository Notes

- The active implementation lives under `app/` with Expo Router
- `App.tsx` and `index.ts` are legacy entry files and are not the main runtime path
- `db.ts` at the repo root is a thin compatibility re-export over `lib/db.ts`

## Run

Install dependencies:

```bash
npm install
```

Start the Expo development server:

```bash
npm start
```

Launch a target directly:

```bash
npm run android
npm run ios
npm run web
```

Use Expo Go, a simulator, or an emulator to open the app.

## Data

User watch data is stored on-device in SQLite (`dial-deck.db`). The `watches` table supports owned and wishlist pieces, collections, movement and battery details, pricing, priorities, photos, URLs, notes, and timestamps.

## Documentation

- Full code wiki: [`docs/CODE_WIKI.md`](./docs/CODE_WIKI.md)
