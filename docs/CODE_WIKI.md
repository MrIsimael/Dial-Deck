# Dial Deck Code Wiki

## 1. Project Summary

Dial Deck is a privacy-first, local-first watch collection tracker built with Expo, React Native, TypeScript, and Expo Router. The app manages two main domains:

- `owned` watches in the user's vault
- `wishlist` watches the user wants to acquire

All primary data is stored on-device in SQLite through `expo-sqlite`. The active runtime entry uses Expo Router, not the legacy `App.tsx` bootstrap path.

## 2. Tech Stack

### Core Runtime

- Expo SDK `57`
- React `19.2.3`
- React Native `0.86.3`
- TypeScript
- Expo Router

### Data and Device Features

- `expo-sqlite` for local persistence
- `expo-notifications` for battery reminder scheduling
- `expo-image-picker` for library and camera image selection
- `expo-web-browser` for opening wishlist URLs

### UI and Styling

- `expo-image` for watch images and SF Symbols
- `lucide-react-native` for iconography
- Shared semantic theme in `theme/colors.ts`
- `nativewind` is configured, but most current UI is implemented with `StyleSheet`

## 3. Active Application Architecture

The current app follows a route-centric architecture:

1. Expo Router resolves the active route tree.
2. `app/_layout.tsx` initializes the database and wraps the app in `WatchProvider`.
3. Route components consume shared state and actions from `useWatchContext()`.
4. `WatchContext` delegates all persistence to `lib/db.ts`.
5. SQLite acts as the source of truth for watches and collections.

### High-Level Flow

```mermaid
flowchart TD
    A[Expo Router Entry] --> B[app/_layout.tsx]
    B --> C[initializeDatabase()]
    B --> D[WatchProvider]
    D --> E[WatchContext state]
    E --> F[app/(tabs)/index.tsx]
    E --> G[app/(tabs)/wishlist.tsx]
    E --> H[app/add-watch.tsx]
    E --> I[app/watch/[id].tsx]
    D --> J[lib/db.ts]
    J --> K[(SQLite: dial-deck.db)]
    F --> D
    G --> D
    H --> D
    I --> D
```

### Navigation Structure

```text
app/
  _layout.tsx            # root stack + provider setup
  add-watch.tsx          # modal create/edit flow
  (tabs)/
    _layout.tsx          # tab navigator
    index.tsx            # vault screen
    wishlist.tsx         # wishlist screen
  watch/
    [id].tsx             # watch detail screen
```

## 4. Repository Layout

| Path | Responsibility |
| --- | --- |
| `app/` | Route files and navigation structure for the active app |
| `components/` | Shared UI pieces such as collection creation modal |
| `context/` | App-facing state container and mutation surface |
| `lib/` | SQLite data layer and notification utilities |
| `theme/` | Shared semantic color tokens |
| `assets/` | App icons and static assets |
| `db.ts` | Thin compatibility re-export of selected DB APIs |
| `App.tsx` | Legacy non-router prototype entry, not the current runtime path |
| `index.ts` | Legacy Expo entry registering `App.tsx`, superseded by Expo Router |

## 5. Runtime Entry Points

### Primary Entry

- `package.json` sets `"main": "expo-router/entry"`, so Expo Router is the real app entry.

### Root Layout

`app/_layout.tsx` is the top-level composition point. It:

- imports `global.css`
- calls `initializeDatabase()` inside `useEffect()`
- wraps the app tree in `WatchProvider`
- defines a root `Stack`
- presents `add-watch` as a modal screen

### Tabs Layout

`app/(tabs)/_layout.tsx` defines the main tab shell. It:

- creates two tabs: `My Vault` and `Wishlist`
- uses `expo-image` with `sf:` sources for native-feeling tab icons
- applies shared colors from `theme/colors.ts`

## 6. Core Modules

### `context/WatchContext.tsx`

This is the app-facing state layer. It centralizes:

- loaded watch lists
- loaded collection list
- refresh behavior
- mutation functions exposed to route components

#### State Managed

- `ownedWatches`
- `wishlistWatches`
- `collections`

#### Important Responsibilities

- loads data from SQLite using `getOwnedWatches()`, `getWishlistWatches()`, and `getCollections()`
- merges built-in seed collections with database-backed collections
- normalizes `images` into a SQLite-safe string representation before writes
- refreshes all relevant lists after every mutation

#### Key Exports

| Export | Purpose |
| --- | --- |
| `WatchProvider` | Provides app-wide watch state and actions |
| `useWatchContext()` | Hook for consuming the provider |
| `WatchCollection` | Re-exported collection type |

#### Key Actions Exposed

| Function | Purpose |
| --- | --- |
| `refreshWatches()` | Reloads owned watches, wishlist watches, and collections |
| `addWatch()` | Adds a watch record |
| `updateWatch()` | Updates an existing watch |
| `moveWatchToVault()` | Converts a wishlist item into an owned watch |
| `logWearToday()` | Increments wear count and updates last-worn timestamp |
| `deleteWatch()` | Removes a watch |
| `logBatteryReplacement()` | Updates battery replacement date |
| `logService()` | Updates service date |
| `createCollection()` | Inserts a new custom collection |
| `assignWatchToCollection()` | Sets `collection_id` on a watch |

### `lib/db.ts`

This is the main persistence layer and the single most important non-UI module in the project.

#### Responsibilities

- opens the SQLite database `dial-deck.db`
- creates the `watches` and `collections` tables
- performs additive schema migrations via `PRAGMA table_info`
- seeds starter collections and starter watches
- exposes all CRUD and domain-specific update functions

#### Database Tables

##### `watches`

Stores:

- ownership status
- watch identity fields like brand, model, and reference
- collection association
- movement and battery metadata
- wishlist pricing and URLs
- owned-watch purchase metadata
- optional image references
- wear/service history
- timestamps

##### `collections`

Stores:

- collection id
- collection name
- optional description
- optional accent color
- creation timestamp

#### Key Types

| Type | Purpose |
| --- | --- |
| `WatchStatus` | Domain status: `owned` or `wishlist` |
| `MovementType` | Movement classification |
| `WatchPriority` | Wishlist priority classification |
| `WatchCollection` | Collection record shape |
| `Watch` | Full watch record returned from storage |
| `WatchData` | Mutable write payload for inserts/updates |

#### Key Functions

| Function | Purpose |
| --- | --- |
| `databasePromise` | Shared async database handle |
| `initializeDatabase()` | Creates schema, migrates columns, seeds initial data |
| `getOwnedWatches()` | Returns owned watches ordered by `created_at DESC` |
| `getWishlistWatches()` | Returns wishlist watches ordered by `created_at DESC` |
| `getWatchById(id)` | Fetches a single watch |
| `getCollections()` | Fetches collections ordered by creation time |
| `addWatch(data)` | Inserts a watch |
| `updateWatch(id, data)` | Updates a watch |
| `moveToVault(id, purchasePrice, purchaseDate)` | Changes wishlist watch into owned watch |
| `logWearToday(id)` | Increments `worn_count` and sets `last_worn` |
| `logBatteryReplacement(id, date?)` | Sets `last_battery_change` |
| `logService(id, date?)` | Sets `last_service_date` |
| `deleteWatch(id)` | Deletes a watch |
| `createCollection(name, description?, color?)` | Creates a collection |
| `assignWatchToCollection(watchId, collectionId)` | Reassigns collection ownership |

#### Notable Implementation Detail

The `images` field is stored in SQLite as text, while route components often treat it as an array. The context and form/detail routes include parsing and serialization logic to bridge this mismatch.

### `theme/colors.ts`

This module is the shared semantic design token layer.

#### Responsibilities

- exposes platform-aware semantic colors using native iOS and Android system color APIs
- provides a fixed accent palette for collections
- provides domain palettes for battery health and wishlist priority badges

#### Exports

| Export | Purpose |
| --- | --- |
| `colors` | Semantic app surfaces, labels, fills, separators |
| `accent` | Collection accent palette |
| `battery` | Battery status badge colors |
| `priority` | Wishlist priority badge colors |

### `lib/notifications.ts`

This module is a focused utility for battery reminders.

#### Responsibilities

- configures notification presentation behavior
- calculates reminder timing from battery age and estimated lifespan
- requests permissions if needed
- creates an Android notification channel when running on Android
- schedules a date-based local notification

#### Key Function

| Function | Purpose |
| --- | --- |
| `scheduleBatteryReminder(watch)` | Schedules a reminder 30 days before estimated battery expiry |

Note: this module exists, but the current main UI flow appears to focus primarily on logging battery changes rather than showing a dedicated reminder management screen.

## 7. Route Modules

### `app/(tabs)/index.tsx` - Vault Screen

This is the main owned-watch dashboard.

#### Responsibilities

- renders the owned collection grid
- supports collection filtering
- supports search by brand, model, reference, and colorway
- supports sorting by recent, battery status, wear count, and brand
- lets the user log "wear today"
- opens the collection creation modal
- navigates to watch details and add-watch modal

#### Important Local Helpers

| Symbol | Purpose |
| --- | --- |
| `batteryMonthsLeft(watch)` | Calculates remaining battery months for quartz/solar watches |
| `WatchCard` | Route-local card component for owned watches |

#### Context Dependencies

- `ownedWatches`
- `collections`
- `createCollection()`
- `logWearToday()`
- `refreshWatches()`

### `app/(tabs)/wishlist.tsx` - Wishlist Screen

This route manages wishlist browsing and acquisition flow.

#### Responsibilities

- renders wishlist cards
- filters by wishlist priority
- computes total wishlist value
- opens external listing URLs with `expo-web-browser`
- converts a wishlist item into an owned watch through the acquisition flow

#### Important Local Helpers

| Symbol | Purpose |
| --- | --- |
| `priorityCfg()` | Maps priority values to themed UI colors |
| `PriorityBadge` | Displays wishlist priority badge |
| `FilterPill` | Displays selectable priority filter |
| `WishlistCard` | Route-local wishlist card UI |

#### Context Dependencies

- `wishlistWatches`
- `moveWatchToVault()`

### `app/add-watch.tsx` - Add/Edit Modal

This route is the main create/edit form for both owned and wishlist items.

#### Responsibilities

- supports create and edit modes via optional query param `id`
- loads existing watch data into form state for edit mode
- collects ownership, technical, pricing, and image data
- supports photo library and camera capture
- adapts visible fields based on movement type and watch status
- persists changes through the context layer

#### Important Local Helpers

| Symbol | Purpose |
| --- | --- |
| `FormField` | Shared labeled form field wrapper |
| `dateToYMD()` | Normalizes `Date` objects to `YYYY-MM-DD` |
| `choosePhotos()` | Opens media library selection |
| `capturePhoto()` | Opens camera capture |
| `handleSubmit()` | Builds payload and delegates add/update action |

#### Context Dependencies

- `ownedWatches`
- `wishlistWatches`
- `collections`
- `addWatch()`
- `updateWatch()`

### `app/watch/[id].tsx` - Watch Detail Screen

This route renders full watch detail information.

#### Responsibilities

- resolves a watch by route id
- renders image gallery and hero view
- shows collection metadata and technical specs
- displays battery or service health cues depending on movement type
- logs wear, battery replacement, and service actions
- supports edit and delete flows

#### Important Local Helpers

| Symbol | Purpose |
| --- | --- |
| `formatLastWorn()` | Produces human-readable wear date text |
| `calculateBatteryHealth()` | Computes battery percentage and remaining months |
| `SpecCard` | Route-local technical spec card UI |

#### Context Dependencies

- `ownedWatches`
- `wishlistWatches`
- `collections`
- `logWearToday()`
- `deleteWatch()`
- `logBatteryReplacement()`
- `logService()`

## 8. Shared UI Components

### `components/CreateCollectionModal.tsx`

Reusable bottom-sheet style modal for creating collections.

#### Responsibilities

- collects collection name, description, and accent color
- validates non-empty collection name
- delegates persistence to a passed `onCreate` callback
- resets local form state after successful creation

#### Key Exports

| Export | Purpose |
| --- | --- |
| `CreateCollectionModal` | Collection creation modal component |
| `COLOR_PRESETS` | Built-in collection color options |

### `components/WatchListScreen.tsx`

This appears to be an older or transitional component. It is not part of the main Expo Router route flow and seems superseded by the richer route-local implementations in the tab screens.

## 9. Dependency Relationships

### Main Dependency Map

```text
package.json
  -> expo-router entry
  -> app/_layout.tsx
      -> initializeDatabase() from db.ts
      -> WatchProvider from context/WatchContext.tsx
          -> lib/db.ts
          -> route components via useWatchContext()

app/(tabs)/index.tsx
  -> CreateCollectionModal
  -> WatchContext
  -> theme/colors.ts

app/(tabs)/wishlist.tsx
  -> WatchContext
  -> expo-web-browser
  -> theme/colors.ts

app/add-watch.tsx
  -> WatchContext
  -> expo-image-picker
  -> datetime picker
  -> theme/colors.ts

app/watch/[id].tsx
  -> WatchContext
  -> expo-image
  -> theme/colors.ts

lib/notifications.ts
  -> expo-notifications
  -> Watch shape from lib/db.ts
```

### Architectural Pattern

The dependency direction is mostly one-way:

- route modules depend on context
- context depends on DB helpers
- DB helpers depend on SQLite
- theme is depended on by UI modules but does not depend on app state

This keeps persistence concerns out of the UI and makes the route files mostly consumers of a shared domain API.

## 10. Data Model Notes

### Watch Lifecycle

Typical flow:

1. A watch is created in `app/add-watch.tsx`.
2. The form delegates to `WatchContext`.
3. `WatchContext` serializes any image array and calls `lib/db.ts`.
4. SQLite persists the row.
5. `WatchContext` refreshes in-memory lists.
6. Screens re-render from provider state.

### Wishlist-to-Vault Conversion

When the user acquires a watch:

1. `wishlist.tsx` opens an acquisition modal.
2. The screen calls `moveWatchToVault(id, purchasePrice, purchaseDate)`.
3. `WatchContext` delegates to `moveToVault()` in `lib/db.ts`.
4. The record status changes from `wishlist` to `owned`.

### Collections

Collections exist in both:

- built-in seed form inside `WatchContext`
- persisted form inside the `collections` SQLite table

`refreshWatches()` merges these into a single collection list for the UI.

## 11. Configuration and Tooling

### `app.json`

Important app config:

- app name and slug
- portrait orientation
- light UI mode
- iOS tablet support
- Android adaptive icon assets
- Expo plugins for router, SQLite, notifications, image picker-related UI support, and image rendering

### `tsconfig.json`

Important settings:

- extends Expo base TypeScript config
- enables `strict` mode
- configures the `@/` path alias

### `babel.config.js`

Important settings:

- uses `babel-preset-expo`
- enables `nativewind/babel`
- configures module-resolver alias `@ -> ./`

## 12. Legacy and Transitional Files

These files are present but not on the active runtime path:

| File | Status |
| --- | --- |
| `App.tsx` | Legacy prototype-style UI that writes directly to SQLite |
| `index.ts` | Registers `App.tsx` using `registerRootComponent()` |
| `db.ts` | Compatibility re-export shim over `lib/db.ts` |
| `components/WatchListScreen.tsx` | Appears older or unused in the current route flow |

These files are useful context for repository history, but documentation and future changes should generally treat Expo Router files under `app/` as the authoritative implementation.

## 13. How To Run The Project

### Prerequisites

- Node.js installed
- npm available
- Expo-compatible simulator, emulator, or Expo Go

### Install Dependencies

```bash
npm install
```

### Start Development Server

```bash
npm start
```

### Launch Targets

```bash
npm run android
npm run ios
npm run web
```

### Notes

- The repository uses npm because `package-lock.json` is present.
- There is no `eas.json`, so EAS build profiles are not currently configured in the repo.
- User data is stored locally in SQLite on the device.

## 14. Suggested Orientation For New Contributors

If you are new to the codebase, read files in this order:

1. `package.json`
2. `app/_layout.tsx`
3. `context/WatchContext.tsx`
4. `lib/db.ts`
5. `app/(tabs)/index.tsx`
6. `app/add-watch.tsx`
7. `app/watch/[id].tsx`
8. `theme/colors.ts`

This sequence gives the fastest path to understanding the runtime entry, state model, persistence layer, and major user flows.

## 15. Key Takeaways

- The active app is an Expo Router application, not the legacy `App.tsx` entry.
- `WatchContext` is the app's operational state boundary.
- `lib/db.ts` is the core persistence and migration module.
- The UI is route-centric, with most presentation logic living directly in route files.
- SQLite is the single source of truth for watch and collection data.
- Theme tokens are centralized in `theme/colors.ts`.
