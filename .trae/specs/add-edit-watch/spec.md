# Dial Deck - Add/Edit Watch Entry Product Requirements Document

## Overview
- **Summary**: Comprehensive enhancement of the watch add/edit form to support expanded data fields, native filesystem photo storage, battery/service lifecycle tracking, and robust validation/parsing for Hermes JS engine safety.
- **Purpose**: Allow users to fully capture watch collection data with proper data integrity, privacy-first local storage, and proactive maintenance reminders.
- **Target Users**: Watch collectors (hobbyists and enthusiasts) who use Dial Deck to track both owned pieces and acquisition targets.

## Goals
- Support all core watch data fields: brand, model, nickname, movement type (5 categories), status/category (Owned/Wishlist/Grail), purchase data, seller info.
- Persist photos natively via Expo FileSystem in `FileSystem.documentDirectory` for privacy.
- Track battery status (Good/Low/Replaced) and service intervals with configurable month-based local notifications.
- Enforce form validation with safe number/date parsing helpers to prevent NaN and Hermes ISO-8601 crashes.
- Maintain local-first SQLite persistence with zero backend requirement.

## Non-Goals
- Cloud sync or backend integration (out of scope; local-only).
- OCR / automatic watch recognition (out of scope).
- Multi-user accounts or sharing features (out of scope).
- In-app photo editing beyond picker cropping (out of scope).

## Background & Context
- Existing SQLite schema in [lib/db.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/lib/db.ts) supports partial fields but is missing: `nickname`, `seller`, `battery_status`, `service_interval_months`, `grail` as distinct status.
- Current form in [app/add-watch.tsx](file:///c:/Users/Isimael/Programming/Dial%20Deck/app/add-watch.tsx) uses ImagePicker URIs directly without filesystem persistence.
- Movement enum currently has 4 values; spec requires 5 (add Kinetic/Spring Drive/Other).
- Battery notifications exist in [lib/notifications.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/lib/notifications.ts) but service notifications are missing.
- Semantic color system via [theme/colors.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/theme/colors.ts) and design tokens must be preserved.
- `@/` path alias configured in `tsconfig.json` / `babel.config.js`.

## Functional Requirements
- **FR-1 Core Watch Details**: Form accepts Brand (required), Model (required), Nickname (optional), Movement Type (Automatic/Manual/Quartz/Solar/Kinetic-Other), and Status (Owned/Wishlist/Grail).
- **FR-2 Financial Data**: Purchase Price, Target Price, Purchase Date, and Seller/Retailer fields are captured and persisted.
- **FR-3 Battery & Service**: Battery Status (Good/Low/Replaced), Last Battery Date, and Service Interval (months) are stored. Service interval triggers local notification.
- **FR-4 Media Management**: Photos picked from library or camera are copied to `FileSystem.documentDirectory/watch-photos/` with unique filenames. First photo defaults as cover (index 0 = cover). Multi-photo strip with thumbnails and remove badges.
- **FR-5 Form Validation**: Brand and Model are non-empty before submit. Price inputs strip non-numeric chars and validate as finite numbers. Dates use safe parsing helper.
- **FR-6 Edit Mode**: Existing watch records can be edited via `?id=` search param. All fields pre-populate; edits update in place.
- **FR-7 Notification Scheduling**: On save/update, battery reminder and service reminder notifications are rescheduled via `expo-notifications`.

## Non-Functional Requirements
- **NFR-1 Hermes Safety**: All `Date` parsing wraps non-standard date strings in a `parseDateString` helper that never throws.
- **NFR-2 Privacy**: No photos are uploaded; all reside in app sandbox via `expo-file-system`.
- **NFR-3 UX Performance**: Photo strip renders with `expo-image` blurhash placeholders and 200ms transitions.
- **NFR-4 Type Safety**: All new fields added to TypeScript types `Watch` and `WatchData`, with SQLite migrations.
- **NFR-5 Design Consistency**: All UI follows [theme/colors.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/theme/colors.ts), uses `boxShadow`, `borderCurve: 'continuous'`, and `contentInsetAdjustmentBehavior="automatic"`.

## Constraints
- **Technical**: Expo SDK 57 APIs only (`expo-file-system@57`, `expo-image-picker@57`, `expo-notifications@57`, `expo-sqlite@57`, `expo-image@57`).
- **Business**: 100% local storage; no network calls allowed for watch/media data.
- **Dependencies**: Existing packages in [package.json](file:///c:/Users/Isimael/Programming/Dial%20Deck/package.json); no new npm packages.

## Assumptions
- `FileSystem.documentDirectory` is the canonical photo storage path.
- SQLite ALTER TABLE migrations handle users upgrading from the prior schema.
- Cover photo is implicitly `images[0]`; no separate `isCover` boolean is stored (index-based convention is acceptable given user requirement language: "First photo in the array defaults to isCover = true").
- Grail is represented as a distinct `status = 'grail'` in the DB, separate from `wishlist`.

## Acceptance Criteria

### AC-1: Extended Movement & Status Types
- **Type**: `rule`
- **Given**: The add/edit form is open
- **When**: The user taps Movement Type dropdown
- **Then**: Options Automatic, Manual Wind, Quartz, Solar, Kinetic / Spring Drive / Other are presented
- **And**: Status segment shows three choices: Vault Watch (Owned), Wishlist Target, Grail
- **Pass Condition**: SQLite CHECK constraint includes new movement/status values; UI shows all 5 movements and 3 statuses
- **Evidence**: Source inspection of [lib/db.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/lib/db.ts) CHECK clauses and [app/add-watch.tsx](file:///c:/Users/Isimael/Programming/Dial%20Deck/app/add-watch.tsx) status segments

### AC-2: Nickname & Seller Fields Persist
- **Type**: `rule`
- **Given**: Edit or add mode
- **When**: User enters "Daily Driver" in Nickname and "AD NYC" in Seller
- **And**: Submits the form
- **Then**: Reloading the watch detail screen shows both values
- **Pass Condition**: New columns `nickname TEXT` and `seller TEXT` exist; roundtrip read/write succeeds
- **Evidence**: DB migration logs + watch detail readback

### AC-3: Battery Status Enum
- **Type**: `rule`
- **Given**: A quartz/solar watch is being edited
- **When**: User selects Battery Status
- **Then**: Options Good, Low, Replaced are selectable, stored as `battery_status TEXT`, and rendered with corresponding semantic colors from `battery` palette in [theme/colors.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/theme/colors.ts)
- **Pass Condition**: Battery status column + UI segment with color coding match palette
- **Evidence**: DB column + UI render

### AC-4: Service Interval Reminders
- **Type**: `rule`
- **Given**: A mechanical watch with service interval 24 months and last service date 2023-01-01
- **When**: The form is saved
- **Then**: `expo-notifications` schedules a local notification 24 months after last service date (or N months before if approaching), with title "Service Due" and body mentioning watch brand+model
- **Pass Condition**: `scheduleServiceReminder` function in [lib/notifications.ts](file:///c:/Users/Isimael/Programming/Dial%20Deck/lib/notifications.ts) called on save; `Notifications.getAllScheduledNotificationsAsync()` returns matching entry in test
- **Evidence**: Notification scheduler code + call site in submit handler

### AC-5: Native Filesystem Photo Storage
- **Type**: `rule`
- **Given**: User selects a photo via library or camera
- **When**: Form is saved
- **Then**: The source image file is copied into `FileSystem.documentDirectory + 'watch-photos/' + {uuid}.jpg`; the stored `images` JSON array references these filesystem URIs; deleting the source does not break the watch record
- **Pass Condition**: `images` array URIs all start with `FileSystem.documentDirectory`; `expo-file-system` copy operation present
- **Evidence**: Save handler calls `FileSystem.copyAsync`; stored URIs match pattern

### AC-6: Photo Strip with Cover Badge
- **Type**: `rule`
- **Given**: Watch has 3+ stored images
- **When**: The photo strip renders
- **Then**: First image displays a "COVER" badge; tapping X removes any image; removing index 0 promotes the next image to cover (shifts array)
- **Pass Condition**: Cover badge on index 0, remove badge on all, array shift on delete of index 0
- **Evidence**: Render snapshot + state update after deletion

### AC-7: Safe Price Parsing (No NaN)
- **Type**: `rule`
- **Given**: User types "$1,299.99 USD" or "abc" in Purchase Price
- **When**: handleSubmit runs
- **Then**: "$1,299.99 USD" parses to `1299.99` (finite number) and is stored; "abc" parses to `null` and is NOT stored as NaN; Alert not shown for empty optional; Alert IS shown for required Brand/Model empty
- **Pass Condition**: DB never holds NaN; `Number.isFinite` guard + strip regex applied
- **Evidence**: Submit handler code + DB values after test inputs

### AC-8: Safe Date Parsing (Hermes Safe)
- **Type**: `rule`
- **Given**: Date string "2024-01-31" (YYYY-MM-DD, valid), "01/31/2024" (locale format), or "invalid"
- **When**: `parseDateString(value)` is called
- **Then**: Valid inputs return a valid `Date` object (getTime not NaN); "invalid" returns `null`; no uncaught exceptions thrown (Hermes strict ISO mode)
- **Pass Condition**: Helper function exists, wraps construction in try/catch, returns Date | null
- **Evidence**: Helper source + edge case call results

### AC-9: SQLite Migration Idempotency
- **Type**: `rule`
- **Given**: App launches on existing install with old schema
- **When**: `initializeDatabase()` runs
- **Then**: New columns `nickname`, `seller`, `battery_status`, `service_interval_months` are added via `ALTER TABLE ... ADD COLUMN` if missing; no crash on duplicate column attempts
- **Pass Condition**: `PRAGMA table_info(watches)` contains all new columns after init; catch() guards on ALTER
- **Evidence**: Migration code in initializeDatabase + PRAGMA output

### AC-10: Edit Mode Pre-Populates All Fields
- **Type**: `rule`
- **Given**: Existing watch with id=starter-3 is opened via `/add-watch?id=starter-3`
- **When**: The form mounts
- **Then**: Brand=Casio, Model=G-Shock GA-2100, Movement=Quartz, Battery date=2025-06-01, and all other persisted fields are pre-set in form state
- **Pass Condition**: `useEffect` dependency on `existingWatch` sets every field; visual inspection of pre-filled form
- **Evidence**: Form mount effect + UI state inspection

### AC-11: UX Design Fidelity
- **Type**: `rubric`
- **Dimension**: Native design alignment with semantic colors, shadows, and rounded corners
- **Scale**: 1-5
- **Anchors**: 1 = mismatched colors, legacy `shadow*` props, missing continuous curve; 3 = most colors correct but 1-2 legacy props; 5 = 100% uses `colors` theme, `boxShadow` everywhere, `borderCurve: 'continuous'` on all rounded containers, `contentInsetAdjustmentBehavior="automatic"` on scroll
- **Pass Threshold**: >= 4
- **Evidence**: Static analysis of [app/add-watch.tsx](file:///c:/Users/Isimael/Programming/Dial%20Deck/app/add-watch.tsx) styles

### AC-12: Performance & Image Rendering
- **Type**: `rubric`
- **Dimension**: Photo rendering smoothness with expo-image
- **Scale**: 1-5
- **Anchors**: 1 = raw `<Image>` used, no placeholders; 3 = expo-image used but blurhash missing on some tiles; 5 = all thumbnails + hero use `ExpoImage` with `placeholder={blurhash}`, `transition={200}`, `contentFit="cover"`
- **Pass Threshold**: >= 4
- **Evidence**: Photo strip and detail view render code

## Open Questions
- [ ] Should Grail be a distinct `status` value or remain a `priority` on wishlist? (Current plan: distinct status per user spec section "Status / Category" listing it as own item)
- [ ] Service interval notification timing: should reminder fire exactly at interval end, or N months before? (Default plan: exactly at interval end, matching the battery 30-day-before pattern only for battery)
