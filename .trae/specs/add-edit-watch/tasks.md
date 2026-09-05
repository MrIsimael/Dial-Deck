# Dial Deck - Add/Edit Watch Entry Implementation Plan

## Task 1: Database Schema Extension & Type Definitions
- **Status**: `pending`
- **Priority**: high
- **Depends On**: None
- **Description**:
  - Update `MovementType` union to include `'Kinetic / Spring Drive / Other'`
  - Update `WatchStatus` union to include `'grail'` alongside `'owned'` and `'wishlist'`
  - Add new type: `BatteryStatus = 'Good' | 'Low' | 'Replaced'`
  - Add fields to `Watch` / `WatchData`: `nickname?: string | null`, `seller?: string | null`, `battery_status?: BatteryStatus | null`, `service_interval_months?: number | null`
  - Update SQLite CREATE TABLE CHECK clauses for movement and status
  - Add `ALTER TABLE` migrations in `initializeDatabase()` with try/catch guards for:
    - `nickname TEXT`
    - `seller TEXT`
    - `battery_status TEXT CHECK (battery_status IN ('Good', 'Low', 'Replaced'))`
    - `service_interval_months REAL DEFAULT 24.0`
  - Update `addWatch()` INSERT to include new columns
  - Update `updateWatch()` UPDATE SET to include new columns
- **Acceptance Criteria Addressed**: AC-1, AC-2, AC-3, AC-9
- **Test Requirements**:
  - `rule` TR-1.1: After calling `initializeDatabase()`, `PRAGMA table_info(watches)` returns rows for `nickname`, `seller`, `battery_status`, `service_interval_months`; verify via `getAllAsync` in a quick script
  - `rule` TR-1.2: Movement CHECK accepts all 5 values including 'Kinetic / Spring Drive / Other'; inserting with status='grail' succeeds without constraint violation
  - `rule` TR-1.3: `addWatch()` with `{nickname:'Daily', seller:'AD NYC', battery_status:'Good', service_interval_months:36}` stores values; `getWatchById` roundtrips them
  - `rubric` TR-1.4: Migration safety; scale 1-3; anchors 1=raw ALTER without try/catch, 2=catch present but defaults missing, 3=catch+guards+PRAGMA idempotency check; threshold >= 3; evidence = source of initializeDatabase
- **Notes**: Migration order is critical - ALTER must use `PRAGMA table_info` precondition checks matching existing pattern in [lib/db.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/lib/db.ts#L98-L116)

## Task 2: Safe Parsing Helpers (Date + Number)
- **Status**: `pending`
- **Priority**: high
- **Depends On**: None
- **Description**:
  - Create helper module `lib/parse.ts` exporting:
    - `parseDateString(input: unknown): Date | null` - never throws; tries ISO, slash formats, dash formats; returns Date only when `!isNaN(getTime())`; wraps all `new Date(...)` in try/catch for Hermes safety
    - `parsePriceNumber(input: unknown): number | null` - when string, strips chars matching `/[^0-9.]/g`; handles empty string → null; validates with `Number.isFinite`; returns `null` when NaN or non-finite
    - `formatPriceInput(input: string): string` - optional live formatter for text input that preserves cursor position conventions
  - Ensure `parseDateString` is used in notifications module wherever `new Date(last_battery_change)` is called
- **Acceptance Criteria Addressed**: AC-7, AC-8
- **Test Requirements**:
  - `rule` TR-2.1: `parseDateString('2024-01-31')` returns Date with getMonth()===0 and getDate()===31; `parseDateString('01/31/2024')` returns same; `parseDateString('invalid')` returns null; `parseDateString(null)` returns null; none throw
  - `rule` TR-2.2: `parsePriceNumber('$1,299.99 USD')` returns `1299.99`; `parsePriceNumber('abc')` returns `null`; `parsePriceNumber('')` returns `null`; `parsePriceNumber('0')` returns `0`; `parsePriceNumber(null)` returns `null`
  - `rule` TR-2.3: Notification scheduler in [lib/notifications.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/lib/notifications.ts) imports and uses `parseDateString` instead of raw `new Date(...)` for battery date
- **Notes**: Export helpers as pure functions with no React dependencies for easy reuse across DB, form, and notifications layers

## Task 3: Service Notification Scheduler + Filesystem Photo Helpers
- **Status**: `pending`
- **Priority**: high
- **Depends On**: Task 2
- **Description**:
  - Extend [lib/notifications.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/lib/notifications.ts):
    - Add `SERVICE_CHANNEL_ID = 'service-reminders'`
    - Add `scheduleServiceReminder(watch: Pick<Watch,'brand'|'model_name'|'last_service_date'|'service_interval_months'>): Promise<string | null>` following the battery reminder pattern (permission check, channel setup, DATE trigger)
    - Body format: `"Service Reminder: Your {brand} {model_name} is due for a {interval}-month service check."`
    - Fire exactly N months after `last_service_date` (use `dayjs`-free approach with `setMonth`)
  - Create `lib/filesystem.ts`:
    - Export `WATCH_PHOTOS_DIR = 'watch-photos/'`
    - Export `ensureWatchPhotosDir(): Promise<string>` - calls `FileSystem.makeDirectoryAsync` with `{ intermediates: true }` under `FileSystem.documentDirectory`
    - Export `persistImage(sourceUri: string): Promise<string>` - generates UUID-like filename `img-${Date.now()}-${rand6}.jpg`, calls `FileSystem.copyAsync` source → doc dir path, returns the full absolute `FileSystem.documentDirectory + subpath` URI
    - Export `deletePersistedImage(absoluteUri: string): Promise<void>` - safely deletes with try/catch if path belongs to our photos dir prefix
- **Acceptance Criteria Addressed**: AC-4, AC-5
- **Test Requirements**:
  - `rule` TR-3.1: `scheduleServiceReminder` with last_service_date a valid future + interval produces a scheduled notification via `getAllScheduledNotificationsAsync` (mock-friendly call site)
  - `rule` TR-3.2: `persistImage('file://tmp/xyz.jpg')` returns URI starting with `FileSystem.documentDirectory + 'watch-photos/img-'` and ending `.jpg`; `FileSystem.getInfoAsync` confirms file exists at destination
  - `rule` TR-3.3: `ensureWatchPhotosDir` succeeds on repeated calls (idempotent)
- **Notes**: Avoid `FileSystem.deleteAsync` on unknown paths; guard with prefix check to prevent accidental data loss

## Task 4: Add/Edit Form UI Expansion
- **Status**: `pending`
- **Priority**: high
- **Depends On**: Task 1, Task 2, Task 3
- **Description**:
  - Rework [app/add-watch.tsx](file:///c:/Users/Isimael/Programming/Dial%20Deck/app/add-watch.tsx) (preserve existing good patterns):
    - Status segment: 3 pills instead of 2 — "Vault Watch" (owned), "Wishlist Target" (wishlist), "Grail" (grail). Grail styling uses purple/violet accent from theme.
    - After Model field, insert "NICKNAME / CUSTOM NAME" (optional, no star).
    - Movement dropdown: replace `MOVEMENTS` const with 5 entries including `'Kinetic / Spring Drive / Other'`; when selected, show battery OR service fields appropriately (Kinetic may benefit from battery section, Spring Drive from service).
    - Under Financial section:
      - Add "SELLER / RETAILER" text input, optional, placeholder "e.g. Tourneau, Chrono24 Seller, AD NYC"
      - Purchase Price + Target Price inputs use `parsePriceNumber` on submit and may call `formatPriceInput` live
    - Battery section (when Quartz/Solar/Kinetic):
      - Replace single "Last Battery Swap" with 2 controls:
        - BATTERY STATUS segmented control (Good / Low / Replaced) rendered with semantic chip colors using `battery` palette from [theme/colors.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/theme/colors.ts)
        - LAST BATTERY SWAP DATE — only editable when status !== Replaced OR always editable
    - Service section (when Automatic/Manual/Spring Drive/always shown as "Maintenance"):
      - LAST SERVICE DATE — date picker (reuse DateTimePicker pattern)
      - SERVICE INTERVAL — number stepper / text input with common presets chips: 12m, 24m, 36m, 48m, 60m; stored as `service_interval_months`
  - Edit mode `useEffect`: populate new fields: nickname, seller, battery_status, service_interval_months, last_service_date
- **Acceptance Criteria Addressed**: AC-1, AC-2, AC-3, AC-10, AC-11
- **Test Requirements**:
  - `rule` TR-4.1: Form renders 3 status segments. Pressing "Grail" sets `status='grail'` state; target price + priority sections still shown (since Grail is a high-priority target, inherits wishlist-like financial fields)
  - `rule` TR-4.2: Battery status segmented control has 3 chips with colors matching battery palette (visual inspection via render tree style values)
  - `rule` TR-4.3: Opening existing watch with id=starter-3 via `?id=starter-3` pre-fills nickname/seller (blank if null), battery_status (null→default 'Good'), service_interval_months (null→default 24)
  - `rubric` TR-4.4: Visual alignment to native design system; scale 1-5; anchors 1=bare inputs, 3=colors mostly correct but 1-2 legacy shadow props remain, 5=all styles use colors theme, `boxShadow` on save button, `borderCurve:'continuous'` on ALL borderRadius > 8, `contentInsetAdjustmentBehavior="automatic"` on ScrollView; threshold >= 4; evidence = styles object source
- **Notes**: Maintain 2-column layout pattern; insert Seller under Purchase Price / Target Price accordingly. Ensure keyboard persistence and scroll behavior preserved.

## Task 5: Form Submit, Photo Persistence, and Notification Wiring
- **Status**: `pending`
- **Priority**: high
- **Depends On**: Task 4
- **Description**:
  - In `handleSubmit`:
    - Use `parsePriceNumber` for both purchase and target price; ensure result is `number | null` (never NaN)
    - Use `parseDateString` for purchaseDate, batteryDate, serviceDate before storing; fall back to raw string YYYY-MM-DD if the source is already valid (since picker already gives valid format) — helper guard to ensure string stored is YYYY-MM-DD
    - Call `ensureWatchPhotosDir` before saving photos; iterate new `imageUris` that still point to temp/cache (not yet matching document dir prefix); call `persistImage` on each to obtain permanent URIs
    - Maintain existing order; first URI = cover by convention (images[0])
    - Build payload with nickname, seller, battery_status, service_interval_months, last_service_date fields
    - After `addWatch` or `updateWatch` resolves:
      - `if (status !== 'wishlist')` call battery scheduler when appropriate; always call service scheduler when `last_service_date && service_interval_months`
      - On update, also consider cancelling prior scheduled notifications for same watch to avoid duplicates (best-effort, can defer but at minimum call schedulers)
  - For image removal badge: on removing an image that was already persisted, call `deletePersistedImage` (best-effort, don't block save on failure)
  - On save: ensure Brand & Model trimmed validation still blocks submit
  - Load existing persisted images correctly in edit mode (they already have doc dir prefix; do NOT re-persist existing persisted images)
- **Acceptance Criteria Addressed**: AC-4, AC-5, AC-7, AC-8
- **Test Requirements**:
  - `rule` TR-5.1: Submitting form with Brand/Model empty shows Alert and does not call addWatch (spy on context call)
  - `rule` TR-5.2: Submitting with new photo from ImagePicker results in `images` array in DB containing URIs that start with `FileSystem.documentDirectory + 'watch-photos/'`; file exists at each path
  - `rule` TR-5.3: Submitting with Purchase Price="$1,299.99 USD" stores `1299.99` not NaN; submitting with "abc" stores NULL
  - `rule` TR-5.4: After saving watch with battery_status='Low' and last battery date, scheduler functions from [lib/notifications.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/lib/notifications.ts) are called with correct watch data (verify by mock/spy pattern or log in manual test)
- **Notes**: Distinguish new (cache:// / temporary) URIs from already-persisted (documentDirectory) URIs to avoid duplicating files on edit resave. Check prefix `FileSystem.documentDirectory + WATCH_PHOTOS_DIR`.

## Task 6: Wishlist/Grail List Screens Render Grail Status
- **Status**: `pending`
- **Priority**: medium
- **Depends On**: Task 1
- **Description**:
  - Update [lib/db.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/lib/db.ts) `getWishlistWatches` to include `status IN ('wishlist','grail')` OR introduce `getGrailWatches` and keep them separate — per spec, Grail is its own category but the existing tab structure has only Wishlist tab. Recommended: show Grail watches in Wishlist tab but with visual distinction (violet border/ribbon).
  - Update [app/(tabs)/wishlist.tsx](file:///c:/Users/Isimael/Programming/Dial%20Deck/app/(tabs)/wishlist.tsx) and [components/WatchListScreen.tsx](file:///c:/Users/Isimael/Programming/Dial%20Deck/components/WatchListScreen.tsx) to render `status==='grail'` rows with `priority.grail` palette badge "GRAIL".
  - Add `getGrailWatches()` function to DB layer (optional but clean).
- **Acceptance Criteria Addressed**: AC-1
- **Test Requirements**:
  - `rule` TR-6.1: Watch with status='grail' appears in Wishlist tab list with distinct badge (GRAIL) using `priority.grail.bg` / `.text` colors
  - `rule` TR-6.2: Grail watch does NOT appear in Vault (Owned) list
- **Notes**: Keep Vault (index tab) pure owned; keep Wishlist tab as combined Wishlist + Grail with visual filter. If user later wants dedicated Grail tab a follow-up task can add it.

## Task 7: Watch Detail Screen Shows New Fields
- **Status**: `pending`
- **Priority**: medium
- **Depends On**: Task 1
- **Description**:
  - Update [app/watch/[id].tsx](file:///c:/Users/Isimael/Programming/Dial%20Deck/app/watch/%5Bid%5D.tsx) to render:
    - Nickname above brand/model (h2 bold) if present, e.g., "Daily Driver"
    - Seller/Retailer in the purchase section
    - Battery Status chip in battery section using battery palette
    - Service interval + last service date row ("Last serviced: 2024-03-01 · Every 24 months")
  - Ensure `selectable={true}` on all rendered data points (nickname, seller, reference, price values).
- **Acceptance Criteria Addressed**: AC-2, AC-3
- **Test Requirements**:
  - `rule` TR-7.1: Watch with nickname="Daily", seller="Tourneau", battery_status="Low", service_interval_months=24 renders each value visibly with correct colors (Low = warning palette)
  - `rule` TR-7.2: Tapping + holding nickname/seller value allows system copy menu (selectable prop verified in rendered Text props)
- **Notes**: Detail view work is light — just surfacing the new columns. Use the same `boxShadow` + `borderCurve` guardrails on any new cards.
