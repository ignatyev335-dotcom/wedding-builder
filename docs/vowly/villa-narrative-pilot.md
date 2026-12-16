# Villa Toscana: independent invitation composition

**Scope:** a preview-branch pilot for the second artwork board. The envelope,
portrait reveal, greeting, date spread and RSVP are new authored scenes.
The legacy Villa tail is passed through as named slots until its chapters are
redesigned. This does not claim that all eight artboards have been implemented.

## Visual and data boundaries

- `invitation-preview.tsx` selects the authored renderer by `currentTheme`.
  It supplies the existing editor and published data, visibility, guest
  context, and legacy chapter nodes. No database or publication API is added.
- `villa-narrative-invitation.tsx` owns the Villa document and scene sequence,
  with the same stable DOM chapter keys used by the editor's scroll navigation.
  The legacy slots retain their own styling; it doesn't leak into the pilot scenes.
- `VillaNarrativeOpening` uses the same component in SSR, builder and guest
  view. All names, copy, dates and links are live HTML. Raster layers are
  decorative only. The original guest photos are never baked into the artwork.
- `villa-narrative-order.ts` pairs the calendar and timer only when the timer
  is the first visible sortable chapter. Otherwise it respects the saved
  chapter order. Disabled/empty slots don't reserve space.
- The RSVP skin wraps the existing questionnaire, validation, personalization,
  submission and confirmation. Rehearsal does not write responses. Keep the
  API, authorization and response persistence shared with the existing product.

## Premium edition

VillaProgram and VillaAlbum provide the illustrated programme and interactive
photo stack. The venue, transfer, dress code, wishes, FAQ and sign-off use the
Villa chapter stylesheet and retain the editor's existing controls and IDs.
Demo images belong to the catalogue only and are excluded from guest snapshots.
Test at 320–1440 px, with long text, missing images, reduced motion and
RU/EN/ZH; review the mobile and desktop screenshots rather than the build alone.
