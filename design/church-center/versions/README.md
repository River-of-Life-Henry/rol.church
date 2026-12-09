# Church Center graphics: every version (backup)

Kept for later reference (David, 2026-12-09: "keep all versions as backup"). Nothing here is
deployed (design/ isn't part of the site). The Planning Center image ids for each set are in
`pco/pages.js`, so any set can go back on the drafts:
`ROLCC.useImages(ROLCC.<SET>); await ROLCC.saveAll()` (drafts only).

| Folder | Look | Ids in pages.js | Used |
|---|---|---|---|
| `1-square/` | Square graphics, navy panel (render.cjs) | `IMAGES` (+ size-labeled copies `IMAGES_LABELED`) | Drafts 2026-12-07 to 12-09 |
| `2-shaped-slant-3pct/` | Option 1: whole graphic cut to the slant-box shape, slant 3% | `IMAGES_SHAPED_3PCT` | Drafts 2026-12-09 (first) |
| `3-shaped-slant-4.5pct/` | Option 1, slant 4.5%, sharp slant tips (+ connect-card) | `IMAGES_SHAPED_SHARP_TIPS` | Drafts 2026-12-09 (third) |
| `4-option2-mock-v1/` | Option 2 first try: photo fills a slant-cut shape (6 graphics) | `MOCKS.photoV1` | shape-test page only |
| `5-option3-clear-mock/` | Option 3: no navy, outlined text (6 graphics) | `MOCKS.clear` | shape-test page only |
| `7-shaped-4.5pct-all-corners-rounded/` | **Option 1, slant 4.5%, all four corners rounded, latest photos (chosen)** | `IMAGES_SHAPED` | **Drafts now** |
| `6-option2-final/` | Option 2: rectangular photo with faded edges, slanted navy card | `IMAGES_PHOTO` | Drafts 2026-12-09 (briefly; David went back to option 1) |

`shape-test-page.json`: the blocks of the archived "Shape test (delete me)" page (blob ids).
Planning Center also keeps the archived page itself (Publishing → Pages → Archived).

Regenerate any look from source: `render.cjs` (`STYLE=photo|clear`) + `shape.py`
(`SLANT` in shape.py was 0.03 for set 2, 0.045 since).

`forms/`: People form backups (the Connect Card before its 2026-12-09 redesign).
