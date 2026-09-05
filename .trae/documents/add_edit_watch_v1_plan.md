# Add/Edit Watch Entry (v1 Simplified) Implementation Plan

## Repository Research
**Current state**: The project is an Expo 57 + TypeScript watch collection tracker with:
- SQLite DB layer in [lib/db.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/lib/db.ts) containing 4 movement types (`Quartz | Automatic | Manual | Solar`), 2 statuses (`owned | wishlist`), 4 priorities (`Low | Medium | High | Grail`), and a set of existing columns.
- Existing add/edit form at [app/add-watch.tsx](file:///c:/Users/Isimael/Programming/Dial%20Deck/app/add-watch.tsx) supporting photo library/camera pick (up to 6), brand/model/reference, collection assignment, technical specs, movement dropdown, battery swap date, and Vault vs Wishlist split financial fields. It already persists images as JSON arrays but uses temporary picker URIs directly.
- Purchase price / target price are parsed inline (basic strip regex) but no shared parse helper.
- `priority = 'Grail'` already exists in DB type and priority palette exists in [theme/colors.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/theme/colors.ts). Grail is just rendered as one of the priority pills in wishlist mode today.
- Design system guidelines: `boxShadow`, `borderCurve: 'continuous'`, `expo-image` with blurhash, `contentInsetAdjustmentBehavior="automatic"`, `@/` alias.
- Dependencies already installed: `expo-file-system@57`, `expo-image-picker@57`, `expo-notifications@57`, `expo-sqlite@57`.

**User's v1 scope (per selection)**:
  1. **Fields — Medium set**: Brand, Model, **Nickname**, Reference, **Purchase Date**, 3-photos-max, **basic battery date** + Seller field (inferred from original spec Medium set: "Nickname, Reference #, Purchase Date, 3 photos max, basic battery date")
  2. **Photos**: Copy picked files into `FileSystem.documentDirectory/watch-photos/` (not cache URIs)
  3. **Notifications**: Skip entirely for v1 — no scheduling calls
  4. **Grail**: Keep existing `priority = 'Grail'` behavior (no new status enum); show a visual badge if priority=Grail

Additional carry-overs from original spec still valuable in v1:
- 5th movement type `'Kinetic / Spring Drive / Other'` (tiny enum change, big UX value for collectors)
- Safe parse helpers for price (no NaN) and dates (Hermes strict mode safe) — low cost to add now; prevents data bugs
- Battery Status Good/Low/Replaced chips — user selected "basic battery date" but the status selector is 3 chips so still a candidate? No — medium scoped to "basic battery date" only. Keep to the answer: date picker only, no status chip row in v1.

## Files and Modules
- [lib/db.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/lib/db.ts): Add `nickname TEXT`, `seller TEXT` columns via migration + types. Extend `MovementType` to 5 values. Update addWatch/updateWatch INSERT/UPDATE lists. Cap images array at 3 (enforced in form, DB layer may leave as TEXT for flexibility).
- [lib/parse.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/lib/parse.ts) **NEW**: `parsePriceNumber`, `parseDateString` helpers (Hermes-safe).
- [lib/filesystem.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/lib/filesystem.ts) **NEW**: `WATCH_PHOTOS_DIR`, `ensureWatchPhotosDir()`, `persistImage()`, `deletePersistedImage()`.
- [lib/notifications.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/lib/notifications.ts): Swap raw `new Date(last_battery_change)` to `parseDateString` for safety; do NOT hook it up on form save (skip scheduling in v1 per scope).
- [app/add-watch.tsx](file:///c:/Users/Isimael/Programming/Dial%20Deck/app/add-watch.tsx): Add Nickname field, Seller field, 5-entry movement dropdown, photo count capped at 3, filesystem persist on submit, safe parse helpers, prefill new fields in edit mode useEffect.
- [app/watch/[id].tsx](file:///c:/Users/Isimael/Programming/Dial%20Deck/app/watch/%5Bid%5D.tsx): Show nickname, seller values with `selectable`.
- [components/WatchListScreen.tsx](file:///c:/Users/Isimael/Programming/Dial%20Deck/components/WatchListScreen.tsx): Render "GRAIL" badge using `priority.grail` palette when `priority === 'Grail'`.

## Implementation Steps

### Step 1: Safe parsing helpers (new lib/parse.ts)
Create pure helpers with no React deps:
- `parsePriceNumber(input: unknown): number | null` — strips `/[^0-9.]/g`, empty/NaN → `null`, otherwise finite number
- `parseDateString(input: unknown): Date | null` — try `new Date(String(input))` inside try/catch; validate with `!Number.isNaN(d.getTime())`; returns `null` on any failure

### Step 2: Filesystem photo helpers (new lib/filesystem.ts)
- Define `WATCH_PHOTOS_DIR = 'watch-photos/'`
- `ensureWatchPhotosDir()` → `FileSystem.documentDirectory + WATCH_PHOTOS_DIR` with `makeDirectoryAsync(..., {intermediates: true})` wrapped in try/catch for idempotency
- `persistImage(sourceUri)` → copy to `${docDir}${WATCH_PHOTOS_DIR}img-${Date.now()}-${random6}.jpg`; return the full absolute `file://` URI of the destination
- `deletePersistedImage(absUri)` → prefix check + safe `deleteAsync` catch

### Step 3: DB types + idempotent migrations (lib/db.ts)
- Types: add `| 'Kinetic / Spring Drive / Other'` to MovementType
- Types: add `nickname?: string | null`, `seller?: string | null` to Watch/WatchData
- CREATE TABLE: update CHECK for movement enum; add new nullable columns with defaults; leave priority=Grail alone (already correct)
- In `initializeDatabase`: `PRAGMA table_info(watches)` then guarded `ALTER TABLE ADD COLUMN nickname TEXT`, same for `seller TEXT` — use try/catch pattern already used at lines 98–116
- `addWatch()` INSERT: include `nickname`, `seller` params in SQL values tuple
- `updateWatch()` UPDATE SET: include `nickname = ?`, `seller = ?`
- `parseDateString` import is NOT needed inside db.ts (dates stored as strings YYYY-MM-DD from picker; parse helper lives in form/notifications)

### Step 4: Form updates (app/add-watch.tsx)
In dependency order:
1. Imports: bring in `parsePriceNumber`, `parseDateString`, `ensureWatchPhotosDir`, `persistImage`, `deletePersistedImage`; update MOVEMENTS const to 5-value array including new kinetic option; cap `selectionLimit` in ImagePicker from 6 → 3
2. State: add `nickname`, `seller` strings (default '')
3. Edit mode `useEffect` that hydrates existingWatch: set `nickname` and `seller` from stored values
4. JSX: insert "NICKNAME / CUSTOM NAME" FormField after Model field; insert "SELLER / RETAILER" optional FormField after Purchase Price field (Vault section) / after Target Price field (Wishlist section)
5. Movement dropdown options length is now 5
6. `handleSubmit` changes:
   - Required Brand/Model guard unchanged
   - Replace inline price strip with `parsePriceNumber(purchasePrice)` and `parsePriceNumber(targetPrice)`
   - Parse dates through `parseDateString` — if valid, store `.toISOString().slice(0,10)` (YYYY-MM-DD); else empty value stays null
   - Before DB write: call `await ensureWatchPhotosDir()`; iterate `imageUris`; for any URI whose prefix does NOT match `FileSystem.documentDirectory + WATCH_PHOTOS_DIR`, call `await persistImage(uri)` and replace; URIs already in the watch-photos dir pass through untouched (edit resave safety)
   - Cap resulting `images` array length to 3
   - Build payload containing `nickname: nickname.trim() || null` and `seller: seller.trim() || null`
   - Skip any notification scheduling calls (v1 scope)
7. Photo strip removal handler: call `deletePersistedImage(uri)` after filtering array (best effort, swallow errors)

### Step 5: Detail screen updates (app/watch/[id].tsx)
- Read `watch.nickname` — if present, render it above brand line as bold larger text with `selectable`
- Read `watch.seller` — if present, render a row "Purchased from: {seller}" under Purchase Price, `selectable`

### Step 6: Grail visual badge (components/WatchListScreen.tsx)
- Where priority is rendered OR on each row card: when `watch.priority === 'Grail'`, overlay a small pill/badge using `priority.grail.bg` / `.text` colors with text "GRAIL" (1-2 px border radius with `borderCurve: 'continuous'`)
- No DB or tab changes needed — grail already lives in wishlist query via existing priority field

### Step 7: Notification module date safety (lib/notifications.ts)
- Change `new Date(watch.last_battery_change)` line 25 → `parseDateString(watch.last_battery_change)`, return null if null result (guards Hermes strict ISO issues)
- Scheduler still exists as dormant utility; no calls from the form per v1 scope

## Dependencies and Considerations
- Expo 57 APIs used exactly as-is: `expo-file-system@57` `copyAsync`, `makeDirectoryAsync`, `deleteAsync`; `expo-image-picker@57` `launchImageLibraryAsync` with `selectionLimit=3`
- SQLite schema migrations for existing users must be idempotent (existing `PRAGMA` check pattern + `catch()` guardrails)
- Photo cap enforced in picker UI AND submit handler (belt + suspenders against programmatic arrays longer than 3)
- No npm install required — all packages already in `package.json`
- `@/` path alias already configured; may use it in new imports if unambiguous, or relative paths matching existing code style (current form uses relative paths like `'../lib/db'` → stick with that for consistency)

## Validation
- Typecheck: `npx tsc --noEmit` in project root must pass (0 errors)
- Runtime smoke: open app → tap "+ Add Watch" → fill form with nickname "Daily", seller "Chrono24", movement "Kinetic / Spring Drive / Other", pick 1 photo, submit → confirm new row appears in Vault or Wishlist list with nickname rendered on detail screen and seller present
- DB round-trip: edit that same watch → all prefilled fields are populated; seller and nickname match input
- Price parse: type "$1,299.99 USD" → stored value is `1299.99`; type "abc" → stored `NULL` (not NaN) — verify in detail readback or via manual DB select in debug
- Photo persistence: after save, confirm images array URIs all start with `FileSystem.documentDirectory + 'watch-photos/'` (inspect state via console.log or debugger breakpoint)
- Photo cap: attempt multi-select of 4 — picker blocks it (limit 3)
- Hermes-safe date: manually write `last_battery_change = "01/31/2024"` via temporary test code and confirm `parseDateString` returns a Date with `getTime()` finite, not NaN

## Risks
- **Cache purges before copy**: Between ImagePicker return and `persistImage` call, OS could purge temp files → mitigate with immediate copy in same promise chain; fall back to using original URI if copy fails (user still sees photo in form)
- **Migration fails on ancient DB versions**: If `ALTER TABLE ADD COLUMN` somehow errors, the `.catch(() => undefined)` wrapper prevents app crash; field stays NULL-capable at runtime
- **Photo cap bypassed via edit mode**: User could have 6 legacy images from pre-cap. Submit handler trims array to 3 on save. Risk: silent data loss of 4th-6th legacy photos. Mitigation: only cap on NEW submissions; allow existing >3 to pass through by checking if they are already persisted docs. Implement in Step 4 submit logic: `if (hasNewUnsavedPhotos || images.length <= 3) { ... } else { slice to 3 but warn via console }`.
