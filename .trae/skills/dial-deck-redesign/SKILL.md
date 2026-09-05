---
name: "dial-deck-redesign"
description: "Plans consistent native redesigns for Dial Deck. Invoke when auditing or redesigning screens to match the target visual style with responsive Expo layouts."
---

# Dial Deck Redesign

Use this skill when the goal is to redesign Dial Deck screens to match the target visual direction while keeping the app consistent across phones, larger devices, and web-sized layouts. This skill is planning-focused: it defines the workflow, design rules, responsive behavior, and screen-by-screen redesign process. It does not directly change application code unless the user explicitly asks for implementation in a later step.

This skill should be used alongside:

- `expo-design-system` for tokens, component extraction rules, and a single source of truth
- `expo-native-ui` for native-feeling layout, platform semantics, safe areas, responsiveness, and control styling

## When To Invoke

Invoke this skill when:

- the user wants a full visual redesign of the Dial Deck app
- the user shares reference designs and asks for the app to follow that style
- the user wants a screen-by-screen redesign workflow before implementation
- the user wants consistency rules for spacing, typography, surfaces, and responsiveness
- the user wants design audit output without code edits

Do not use this skill for:

- backend or database changes
- isolated bug fixes unrelated to visual design
- one-off styling tweaks without a broader redesign workflow

## Goal

Create a repeatable redesign workflow that transforms each screen into the target style while preserving:

- a single visual system
- strong native mobile ergonomics
- responsive behavior across narrow phones, large phones, tablets, and web
- reusable patterns instead of page-by-page drift

## Target Style Summary

The reference style can be summarized as:

- soft, warm, editorial surfaces with light neutral backgrounds
- dark anchored navigation or action bars for contrast
- large rounded cards with continuous corners
- image-first composition with bold focal media
- compact capsule controls, chips, and segmented actions
- restrained accent color usage, especially warm peach or apricot highlights
- high contrast typography with minimal clutter
- layered layouts that feel premium, playful, and native rather than dashboard-heavy

Use those traits as design intent, not as a literal clone.

## Design Principles

### 1. One System

Every screen must use the same design language:

- one semantic color model
- one spacing scale
- one radius scale
- one elevation model
- one typography ramp
- one control vocabulary

If a screen introduces a visual rule that does not exist elsewhere, treat that as drift and either:

- absorb it into the system, or
- reject it

### 2. Native First

Prefer layouts and interaction patterns that feel at home on iOS and Android:

- clear hierarchy
- large touch targets
- safe-area aware scrolling
- compact but readable information density
- bottom actions where they are natural
- cards and sheets instead of cramped, dense panels

### 3. Media Leads

The reference direction is highly visual. Wherever a screen has imagery, hero content, collection imagery, or watch photography:

- let the image lead the composition
- reduce chrome around it
- use overlays sparingly
- keep text placement intentional and legible

### 4. Calm Density

Do not overload the user with too many equal-weight panels. Use:

- fewer simultaneous sections
- clearer grouping
- strong primary action
- deliberate whitespace

## Responsive Design Rules

Use these layout bands when planning redesigns:

### Compact Phones

Typical width: small devices

- single-column layout only
- hero cards span nearly full width
- keep filters horizontally scrollable
- prioritize primary metrics and hide secondary data behind progressive disclosure
- use bottom sheets or modals for dense actions

### Standard Phones

Typical width: most devices

- single-column main flow
- two-up card grids only when cards remain readable and tappable
- keep section spacing generous
- navigation and actions stay thumb-friendly

### Large Phones / Fold Inner Portrait

- allow larger hero media
- allow two-column stat or metadata blocks
- increase side padding, not content density first
- keep reading line lengths controlled

### Tablets / Landscape

- use split layouts when helpful, not automatically
- pair hero/media with metadata or action rail
- avoid stretching a phone screen into empty space
- constrain content width and center major sections
- use secondary columns for filters, supporting stats, or related collections

### Web / Large Windows

- center the main content frame
- preserve touch-first card sizing
- avoid turning the app into a spreadsheet
- use max-width containers and sectional columns

## Required Design Tokens

When planning or later implementing, the system should define these token families:

- semantic surfaces
- semantic text colors
- accent colors
- spacing scale
- radius scale
- shadow or boxShadow scale
- typography variants
- chip and pill variants
- card variants
- button variants
- motion timings

Never redesign screens with ad hoc values outside this system.

## Core UI Vocabulary

The redesign should reuse a small set of primitives:

- hero card
- image card
- stat capsule
- segmented filter row
- primary action pill
- secondary icon button
- floating bottom action bar
- detail sheet section
- metadata grid card
- empty state panel

If a screen needs a new primitive, define why it cannot be expressed with the existing vocabulary.

## Screen Redesign Workflow

Follow this exact workflow for every page.

### Step 1. Audit The Existing Screen

For each screen, identify:

- primary user goal
- current hierarchy problems
- repeated visual drift
- cluttered sections
- poor spacing or density
- weak responsive behavior
- controls that do not fit the target style

Output format:

```md
Screen:
Primary goal:
Current strengths:
Current design issues:
Responsive issues:
Must-preserve behaviors:
```

### Step 2. Reframe The Screen

Define the new screen structure in content order:

1. primary hero area
2. secondary context
3. main actions
4. supporting details
5. overflow or secondary controls

Every section must have a clear role. If a section has no role, remove or merge it.

### Step 3. Map To System Primitives

For each section, decide which primitive it uses:

- hero card
- image carousel
- metric row
- chip bar
- floating action cluster
- detail block
- list card

If no primitive fits, propose one reusable addition to the system.

### Step 4. Define Responsive Behavior

For that same screen, state:

- compact phone layout
- standard phone layout
- large device layout
- max content width
- what collapses, stacks, or becomes a split layout

Output format:

```md
Responsive plan:
- Compact:
- Standard:
- Large:
- Tablet/Web:
```

### Step 5. Write The Redesign Spec

Produce a concise redesign brief:

```md
Screen:
Visual intent:
Layout structure:
Primary components:
Key interactions:
Responsive rules:
Design risks:
```

## Page-Specific Guidance For Dial Deck

Use these priorities for the main current app surfaces.

### Vault Screen

Goal:

- make the collection feel premium and image-led
- elevate hero pieces, featured collections, and browsing flow
- reduce dashboard-like clutter

Preferred direction:

- top hero or featured watch/collection block
- horizontally scrollable collection chips or collection cards
- card grid/list that adapts by width
- compact stat capsules instead of dense summary panels
- floating or anchored primary add action

### Wishlist Screen

Goal:

- make wishlist items feel aspirational and collectible
- highlight priority, target price, and acquisition intent

Preferred direction:

- hero summary with total wishlist value and counts
- visual cards for grail and high-priority items
- filter chips with strong selected state
- more editorial card treatment than plain list rows

### Add / Edit Screen

Goal:

- turn the form into a guided premium entry flow
- prevent form fatigue

Preferred direction:

- grouped sections
- strong media upload area at the top
- progressive disclosure by watch type and status
- section cards instead of a long flat form
- sticky or anchored primary save action when appropriate

### Watch Detail Screen

Goal:

- make the watch feel like a product profile or collection showcase
- present specs, history, and actions cleanly

Preferred direction:

- strong image hero or carousel
- headline watch identity block
- stat capsules for reference, movement, wear, battery, or service data
- grouped detail sections
- clear edit, log wear, and maintenance actions

## Consistency Checklist

Before approving a redesign plan for any screen, verify:

- the screen clearly belongs to the same app as every other screen
- spacing rhythm matches the system
- controls repeat consistent sizing and shape
- accent colors are restrained and intentional
- large media uses consistent corner treatment
- typography roles are reused consistently
- safe areas are respected
- the layout has a clear compact-phone behavior
- the layout does not become awkward on wide screens

## Deliverable Format

When using this skill for redesign planning, return work in this order:

1. overall style translation from the reference
2. global design system rules
3. screen-by-screen redesign workflow
4. responsive behavior by breakpoint
5. per-screen redesign brief
6. implementation order recommendation

## Implementation Order

When turning the plan into later execution, use this order:

1. define or confirm token system
2. define reusable primitives
3. redesign the highest-traffic screen first
4. redesign detail and entry flows next
5. redesign secondary screens
6. polish responsive edge cases

## Guardrails

- do not directly edit code unless the user explicitly asks for implementation
- do not create a different visual language for each page
- do not sacrifice usability for style mimicry
- do not overfit to a single device size
- do not turn data-heavy screens into decorative layouts that hide key information

## Example Invocation

Use this skill for prompts like:

- "Redesign the vault screen to match this visual direction."
- "Create a screen-by-screen redesign workflow for the app."
- "Audit the current pages and produce a responsive redesign plan."
- "Keep the app consistent with this warm, rounded, premium mobile style."
