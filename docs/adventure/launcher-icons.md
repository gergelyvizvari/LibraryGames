# Unified launcher icon family

Greg rejected the mixed old screenshots and four unrelated close-up illustrations on December 3, 2026. He selected **animal character plus a distinctive game prop** for a complete, consistent catalogue.

## Visual contract

- All 51 registered games use the same deep forest-teal background, soft upper-left light, warm painted gouache finish and full-body composition.
- Preserve each game's established character identity and clothing. Use one dominant game-specific prop, with cream, honey-gold and muted coral accents.
- Keep the entire figure and prop within the circular crop. Avoid extreme face close-ups, landscape backgrounds, UI screenshots and cut-off labels. Validate at 64px as well as larger launcher sizes.
- Check anatomy, visible props and game meaning. For example Lights Out uses a bar of five red start lights; Sequence Echo uses the game's frog with bells, rather than the unrelated rabbit from the first trial.
- Existing gameplay graphics, registry thumbnails, progress, favourites and saved slot layouts remain unchanged.

## Files

- Production family: `src/shell/book/art/launcher/family-v2/<game-id>.webp`, 384×384.
- Shared selection: `src/shell/book/launcherArt.ts`, used by both the normal bubble and drag ghost.
- Art brief for every game: `docs/design/launcher-family-v2/animal-manifest.json`.
- Standalone review: [preview](http://localhost:5173/docs/design/launcher-family-v2/preview.html), six featured icons and a full catalogue gallery with small-size inspection.
- Source PNGs remain under Codex generated images, directory `01a23293-5088-7252-a2bc-7ffa238e1a79`. The six object-only images in the design folder are an earlier direction trial, superseded by Greg's animal preference.

The previous four `*-v1.webp` icons remain preserved as superseded assets. They must not be mixed into the new family. Do not describe production deployment as updated: the redesign remains local.

## Verification

Codex reviewed all 51 individual generated icons, including corrected anatomy and legibility of game props. Exact file coverage: 51 images, no missing/extra IDs, 782,186 bytes combined. Claude integrated the family and passed 66 focused tests (60 launcher interaction tests and six asset-coverage tests), followed by a successful build. Every registry ID resolves to the new family, with fallback reserved for future unknown games.

Native browser inspection is separate: the computer-use connection reported a native-pipe startup failure and unavailable browser host during this work. Final in-browser review of the complete family remains unverified; do not infer that acceptance from build/tests alone.
