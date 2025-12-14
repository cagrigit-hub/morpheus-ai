---
name: Morpheus AI Frontend
overview: Build a Matrix-themed frontend with shadcn/ui for the Morpheus AI dream interpretation app, implementing the /dream and /interpret/choice routes.
todos:
  - id: setup-shadcn
    content: Install and configure shadcn/ui with required components (button, input, textarea, card)
    status: pending
  - id: add-backend-query
    content: Add getInterpretationByDreamId query to convex/interpretation.ts
    status: pending
  - id: create-dream-route
    content: Create /dream page with dream creation form
    status: pending
  - id: create-choice-route
    content: Create /interpret/choice/[dreamId] page with pill selection UI
    status: pending
  - id: update-middleware
    content: Update middleware.ts to protect /dream and /interpret routes
    status: pending
  - id: matrix-styling
    content: Apply Matrix-themed styling (dark theme, green accents, pill colors)
    status: pending
---

# Morpheus AI Frontend Plan

## Overview

Build a Matrix-themed frontend for the dream interpretation app with two main routes:

- `/dream` - Create a new dream
- `/interpret/choice/[dreamId]` - Choose between red pill and blue pill interpretation

## Tech Stack

- **Framework**: Next.js 15 (App Router) - already set up
- **Styling**: Tailwind CSS + shadcn/ui
- **Auth**: Clerk (already configured)
- **Backend**: Convex (already configured)

## Backend Additions Required

Add a query in `convex/interpretation.ts` to fetch interpretation by dreamId:

```typescript
export const getInterpretationByDreamId = query({
  args: { dreamId: v.id("dream") },
  handler: async (ctx, args) => {
    const interpretation = await ctx.db
      .query("interpretation")
      .withIndex("by_dream_id", (q) => q.eq("dreamId", args.dreamId))
      .first();
    return interpretation;
  },
});
```

## Route Structure

```
app/
  page.tsx                      # Redirect to /dream or landing
  dream/
    page.tsx                    # Dream creation form
  interpret/
    choice/
      [dreamId]/
        page.tsx                # Red/Blue pill choice page
```

## Component Structure

```
components/
  ui/                           # shadcn/ui components
    button.tsx
    input.tsx
    textarea.tsx
    card.tsx
  dream-form.tsx                # Dream input form
  pill-choice.tsx               # Red/Blue pill selection
```

## Route Details

### 1. `/dream` - Dream Creation

**Features:**

- Form with title and content fields
- Validates user is authenticated
- Checks if user already has a dream today (via `isUserHasDreamOfToday`)
- On submit: creates dream, creates interpretation, redirects to choice page

**Key Convex calls:**

- `useQuery(api.dream.isUserHasDreamOfToday)`
- `useMutation(api.dream.createDream)`
- `useMutation(api.interpretation.createInterpretation)`

### 2. `/interpret/choice/[dreamId]` - Pill Choice

**Features:**

- Matrix-themed UI with animated red and blue pills
- Shows interpretation preview or keeps it mysterious
- On pill click: calls `chooseInterpretation` mutation
- Shows success state after choice

**Key Convex calls:**

- `useQuery(api.interpretation.getInterpretationByDreamId, { dreamId })`
- `useMutation(api.interpretation.chooseInterpretation)`

## UI Theme (Matrix-inspired)

- Dark background (`#0a0a0a` or `#0d1117`)
- Green accent for text/highlights (`#00ff41`)
- Red pill: `#ff0000` / Blue pill: `#0066ff`
- Monospace font for "code" elements
- Subtle animations (glow effects, fade-ins)

## Implementation Steps

1. Install and configure shadcn/ui
2. Add the backend query for interpretation
3. Create the `/dream` route with form
4. Create the `/interpret/choice/[dreamId]` route
5. Update middleware to protect routes
6. Style with Matrix theme