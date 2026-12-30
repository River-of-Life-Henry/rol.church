# Church Center pages: API reference

How River of Life's Church Center (https://rolhenry.churchcenter.com) pages are
built and changed: what's where, the Planning Center Publishing API the block
editor uses, every block type's fields and limits, and the script that rebuilds
the pages ([`pco/pages.js`](pco/pages.js)).

> **After any graphic change, upload and save the drafts right away (David, 2026-12-09),** from a
> logged-in Publishing tab: load `pages.js` (from raw.githubusercontent.com), `uploadImage` each
> `https://dev.rol.church/preview/cc-upload/shaped/<name>.webp`, `useImages(newIds)`, `saveAll()`,
> then record the ids here and in `pages.js`.
>
> **Rule: drafts only.** Scripts and Claude save **drafts**. A person publishes, in
> Publishing → Content → Pages → (page) → **Publish**, after checking the draft.
>
> **Went live 2026-12-09** (David: "put the new church center designed pages live"): Next Steps,
> Subscribe, Groups, Events, then Home published; Customize published (menu: Home · Live Stream ·
> Calendar → /pages/events · Groups → /pages/groups · Give → Offering (General) Monthly; theme
> unchanged). Every page, image and link checked live. **Never link a Church Center page to
> rol.church or dev.rol.church** (David, 2026-12-09). Two exceptions: the Subscribe page's
> cards → ca.rol.church (section 5; published 2026-12-10), and the Events page's **Print Calendar**
> card → https://rol.church/print/calendar/this_month/ (David, 2026-12-18; `LINKS.printCalendar`).
> Changed from dev.rol.church to rol.church when the site went live (2026-12-18): saved as a DRAFT
> on the Events page; the published page keeps the dev link until someone publishes that draft.
>
> **Prepare a Place page, 2026-12-18:** PUBLISHED at David's request ("publish the pop revival page -
> just do not link to it yet from the home page"), Link only (not in the menu), draft 8040688 with the
> signup links (Registrations 4109095 / 4109113 / 4109122) and the new kids card (2432981,
> "Every person has a place / Kids Can Help Too"). The **Home** draft with the revival card under Connect
> was PUBLISHED 2026-12-18 at David's request ("get the prepare a place link published for the church center
> home page"): Home now has the Prepare a Place card right under the Connect card (→ /pages/prepare-a-place).
> Republished 2026-12-18 (draft 8040721): "Three ways to help" banner (2432993) + numbered cards 1/2/3
> (2432994-2432996); Vision Sunday, The Work, Celebration and the why tiles removed; last card = Call Pastor
> (248) 933-7080 → tel:+12489337080 (2432997).
> **Events page, 2026-12-18:** Print Calendar card added at the bottom (page version 8040289) and
> **published 2026-12-18** at David's explicit request ("publish ... Church Center Events page"),
> link https://dev.rol.church/print/calendar/this_month/. Checked live: card at the bottom, link
> correct, menu unchanged (Home · Live Stream · Calendar · Groups · Give). Drafts-only still applies
> to everything else.

> **Prepare a Place Revival, 2026-12-18 (drafts only, David):** new page `prepare-a-place`
> (https://rolhenry.churchcenter.com/pages/prepare-a-place, "Prepare a Place Revival", Link only, not in the
> menu; draft version 8040614, never published) and a Home card `home-revival.jpg` right under the Connect
> Card (Home draft 8040615 = the published Home 7990478 + that one block). Signup cards link to
> `/registrations` until the real signups exist: **TODO** swap `LINKS.revivalWork`, `LINKS.revivalMeals`,
> `LINKS.revivalPrep` in `pages.js` (done 2026-12-18: Registrations 4109095 / 4109113 / 4109122, draft 8040654), then `saveDraft('prepare-a-place')`. Take the Home card off after
> Jan 10, 2027. Celebration Sunday is Sun Jan 10 (Pastor's plan said "January 9th", a Saturday).
> Live Home and menu checked unchanged after saving.

Researched and built 2026-12-07 by watching the block editor's own requests.
Planning Center does **not** document this API (its public API at
api.planningcenteronline.com has no Church Center pages), so it can change
without notice. If a call starts failing, open the block editor, watch DevTools →
Network while you click Save draft, and update this file.

---

## 1. What is live, what is draft (2026-12-07)

| Page | Slug / URL | State | Built by |
|---|---|---|---|
| Home | `home` → https://rolhenry.churchcenter.com/home | Published (old) + **new draft: images only** | `pages.js` → `home` |
| Next Steps | `next-steps` → /pages/next-steps | **Draft** (new), images only: header, Plan Your Visit, Foundations, Baptism, Volunteer, Service times, Find us, Contact us | `next-steps` |
| Subscribe To ROL Calendar | `subscribe-to-rol-calendar` → /pages/subscribe-to-rol-calendar | **Draft**, images only: header + one card each for iPhone & iPad, Google, Outlook, Other apps, See all events | `subscribe-to-rol-calendar` |
| Events | `events` → /pages/events | **Published** (2026-12-09, in the menu as Calendar): `events-subscribe.jpg` (→ Subscribe page) → Registrations ("Sign Up") → `events-groups.jpg` (→ Groups page) → CalendarEvents ("Upcoming Events", list, next 6, each recurring event once) → `see-all-events.jpg` (→ /calendar). **Published 2026-12-18** with `print-calendar.jpg` at the very bottom (→ the website's printable month; link moved from dev.rol.church to https://rol.church/print/calendar/this_month/ in a draft after launch, not yet published) | `events` |
| Groups | `groups` → /pages/groups | **Draft** (new 2026-12-08), images only: header, one photo card per open group (Kids, Youth, Hyphen, Ladies, Men, Sages → that group's Church Center page), See all groups (→ /groups), Contact us. Linked from Home's Groups tile, the Events page's "Events by Group" card and the menu (drafts) | `groups` (cards: `GROUPS`) |
| Prepare a Place Revival | `prepare-a-place` → /pages/prepare-a-place | **Draft** (2026-12-18), Link only, images only: `pap-header`, signup cards (`pap-work-shift`, `pap-meal`, `pap-prep` → `LINKS.revival*`, TODO real signups), day banners (`pap-vision-sunday`, `pap-work-days` → work signup, `pap-prayer-night`, `pap-celebration`), why tiles (Collection 2×2, no links: `pap-why-vision/unity/prayer/sacrifice`), `pap-projects`, `pap-kids`, `pap-contact` (→ contact form). Linked from Home's `home-revival.jpg` card (Home draft, under the Connect Card) | `prepare-a-place` |
| Live Stream | `live-stream` | Published, in the menu, **empty and redirects to /home** (not YouTube) | by hand: fix or remove it from the menu |

**Archived 2026-12-07** (Pages → Active ▾ → Archived to restore; their URLs redirect to Home):
Watch Live (the tile links straight to YouTube instead), New Here? Plan Your Visit
(folded into Next Steps), Prepare a Place: Chillicothe.

**Every page we build is graphics only** (David, 2026-12-07): Home, Next Steps,
Subscribe, and any new page in the menu or linked from Home. Only Image blocks
(and Home's tile Collection): no Text, Button, Calendar, Registrations,
Location or Contact blocks. Words go into a graphic (`graphics.json` →
`render.cjs`); a page only links out to Planning Center's own pages and forms
(Calendar, Groups, Give, Signups, People forms), Google Maps, YouTube or the
calendar subscribe links. New content = a new branded graphic.
**Exception, Events (David, 2026-12-08):** our own calendar page keeps Planning Center's live
**Registrations** and **CalendarEvents** blocks (they can't be pictures); its buttons are graphics.
| Give, Groups, Signups, Calendar, Me, Check-In, Announcements | built-in | Published | Planning Center |

Customize (done 2026-12-07, live): theme `#1A7BA8` light and dark, app header
"Theme", logos `brand/church-center/logo-light.png` / `logo-dark.png`.

### Current drafts use option 1, slant 4.5% (2026-12-09)

All five drafts (**Home, Next Steps, Subscribe, Events, Groups**) use **option 1**: each graphic
cut to the website's slant-box shape (slant 4.5%, all four corners rounded, transparent outside). Blob ids:
`IMAGES_SHAPED` in `pages.js` (the default set; re-uploaded 2026-12-09 with clear space inside the slant, 2414636-2414671; the set before is `IMAGES_SHAPED_TIGHT`; Watch Live re-uploaded the same day with a cleaner pulpit frame, 2416497; Give tile 2416514 and Connect Card 2416515 with new photos, saved to the Home and Next Steps drafts; then all six tiles with one 150px title size and David's Watch Live photo, 2416523-2416528, Home draft). No size labels, so the drafts are ready to publish.
2026-12-11: `group-hyphen` re-uploaded with a new photo, 2419579 (was 2419213): Groups **draft**, waiting to be published.
David tried option 2 (feathered photo + slanted card, `IMAGES_PHOTO`) and went back to this.

Every set is kept as a backup, files in `versions/` (see `versions/README.md`), ids in
`pages.js`: `IMAGES_SHAPED_TIGHT`, `IMAGES_SHAPED_SHARP_TIPS`, `IMAGES_PHOTO`, `IMAGES_SHAPED_3PCT`, `IMAGES` (square), `MOCKS`. The "shape-test"
comparison page is **archived** (restorable in Publishing; its blocks are in
`versions/shape-test-page.json`). Planning Center's API refuses to delete a page (403);
archiving is the editor's Actions → Archive.

**Draft check (2026-12-09):** published Home is still the old layout (none of our images);
Next Steps, Subscribe and Groups have never been published; `/pages/events` has a published
version from when the page was created (2026-12-08): only Planning Center's Upcoming Events list,
linked from nothing published; archiving it would also archive the draft, so it stays. The
archived shape-test page redirects to /home. People forms have no drafts: the Connect Card
form's changes are live at its URL, but no published page links to it yet.

### Connect Card (2026-12-09)

Home and Next Steps show a **Connect Card** card (`connect-card.jpg`: "Here today? Say hi!" /
Connect Card / "Fill it out") instead of Plan Your Visit: people on Church Center are usually
already at church, so the card is for everyone in the room, guests and regulars (the name and
copy follow common church practice: Planning Center's own docs, Church Answers, Subsplash, Tithe.ly).
It opens People form **1048900 "Connect Card"**, redesigned through the People API:

| # | Field | Type | Notes |
|---|---|---|---|
| | Name, email | (automatic) | |
| 0 | Mobile phone | phone | optional |
| 1 | Is this your first time at River of Life? | workflow dropdown | required: Yes, it's my first time! / I've been a few times / I call River of Life home |
| 2 | Who's with you today? | household | optional |
| 3 | I'd like to… | checkboxes | Learn more about Jesus, Talk with Pastor Andrew, Be baptized, Take the Foundations Class, Join a Bible study or group, Serve on a team, Update my contact info |
| 4 | How can we pray for you? | paragraph | questions or comments too |
| 5 | Keep my prayer request private | checkbox | "share it with the pastor only" |
| 6 | First time? How did you hear about us? | checkboxes | Friend or family, Drove by, Facebook, Online search, Other |
| 7 | Address | address | optional |

The old version is in `versions/forms/connect-card-1048900-before-2026-12-09.json`.
**People API notes (forms):** form `description` and a field's `label`, `description`,
`required`, `field_type` can be PATCHed; `sequence` can't (422), but a NEW field takes
`sequence` and is inserted there (no sequence = shown FIRST), so to move a field: delete +
recreate. `options` can't be sent with a new field (422): create it as `text`, POST each option
to `/fields/{id}/options`, then PATCH `field_type` to `checkboxes` / `workflow_dropdown`.
The plain Plan Your Visit form (1102408) is unchanged (the website still uses it).

The older **size-labeled review copies** (square, a dark label in the top-right corner
like "1920 × 1080 px · 16:9 / home-header.jpg") are `IMAGES_LABELED`; the square clean
ones are `IMAGES`. Never publish a labeled draft.

To make labeled copies again (e.g. after changing graphics):
`python3 design/church-center/label-sizes.py <folder>` (reads `out/`, writes the
copies; originals untouched) → on any publishing.planningcenteronline.com page, add a
file input (`document.body.append(Object.assign(document.createElement('input'),{type:'file',multiple:true,id:'f'}))`),
pick the copies, then `await ROLCC.uploadFiles(document.getElementById('f'))` →
put the returned ids in `IMAGES_LABELED` → `ROLCC.useImages(ROLCC.IMAGES_LABELED); await ROLCC.saveAll()`.

### Menu (Customize → Navigation), 2026-12-07

**Hard rule (David, 2026-12-08): nothing new reaches current visitors without the preview.**
Edit the menu freely, but save it only with **Publish ▾ → Save draft** (never Save & Publish,
which also publishes the theme and anything else pending). New pages stay drafts and never go
into the live menu. Drafts are seen only in draft preview (block editor → Preview, or
Customize → Publish ▾ → Preview draft). After any change, check the live state is unchanged:
`church_center_menus?filter=current_published` and
`pages?filter=current_published&where[slug]=<slug>` (empty = never published).

The menu's **Calendar** item points to `/pages/events` and **Groups** to `/pages/groups`
(2026-12-08), both in the Customize draft (Publish ▾ → Save draft; the live menu still has
`/calendar` and `/groups`).
The menu is Church Center's only "Calendar" link (it is the tab bar on phones); the website's
footer "Subscribe to Calendar" opens the subscribe options, not Church Center.

The menu's **Give** item now points to `/giving/to/offering-general?recurring=monthly`
(Offering (General) + Monthly), saved as a **Customize draft**: press **Publish** in
Customize to make it live. (Customize's Publish also publishes anything else pending there.)

### To go live (by a person)

0. Check no draft has labeled review images (they use `IMAGES_SHAPED`; above).
1. Open each draft in the block editor (`https://publishing.planningcenteronline.com/pages/block-editor/<slug>`), check it, then **Publish**.
   Publish Next Steps and Subscribe **before** Home: Home links to them.
2. On both set visibility to **Link only** (the dropdown next to Save draft).
3. **Manage navigation** (Content → Pages, or Customize → Navigation):
   Home · Events (Calendar) · Give · Groups · More (Next Steps, Subscribe to
   Calendar, Signups, Facebook Group). Keep "Live Stream" (it points to YouTube) or
   drop it: the Watch Live tile already links to YouTube.
4. Check https://rolhenry.churchcenter.com on a phone, light and dark.

---

## 2. Making a change

| Change | How |
|---|---|
| Words, links, order of blocks | Edit `PAGES` in `pco/pages.js` → run it (below) → check the draft → Publish |
| A graphic | Edit `graphics.json` → `node design/church-center/render.cjs` (see README) → `sh design/social/build.sh` → deploy (push to main) → in the console `await ROLCC.uploadImage('https://dev.rol.church/preview/social/img/<file>.jpg')` → put the returned `id` in `IMAGES` → run the page |
| A new page | Add an entry to `PAGES` (new slug creates the page as a draft) → run → set visibility and navigation in Publishing |
| Small one-off edit | Fine to do in the block editor; then copy the change into `pages.js` so the next script run doesn't undo it |
| Theme, logo, menu | Publishing → Customize (not in the script) |

**Running the script**

1. Log in at https://publishing.planningcenteronline.com.
2. DevTools → Console → paste all of `design/church-center/pco/pages.js` → Enter.
3. `await ROLCC.saveDraft('home')` (one page) or `await ROLCC.saveAll()` (all).
4. Reload the block editor for that page: it shows the new draft ("You have unpublished changes").

If the block editor for that page is open with unsaved edits, close it first (its
Save would overwrite the script's draft with its own copy).

### Rebuild from scratch (everything, in order)

Everything on Church Center can be re-created from this folder. Nothing lives only
in Planning Center.

| Piece | Source of truth | Rebuilt by |
|---|---|---|
| The words, photos, sizes and kinds of every graphic | `graphics.json` | `render.cjs` → `out/*.jpg` |
| Photos | `public/hero/fb_<YYYYMMDD>_….jpg` (committed; synced from Facebook) and `photos/` (`stream_20261206_pulpit.jpg`, `map_20261207_henry.jpg`) | `photos/map_*` by `make-map.py` |
| Face framing | `faces.json` | `swift faces.swift` (macOS, Apple Vision) |
| Brand: colors, icons, fonts | `src/styles/tokens.css`, `src/utils/icons.ts`, Google Fonts (Montserrat, Dancing Script) | read live by `render.cjs` |
| Which blocks each page has, in what order, alt text and links | `PAGES` in `pco/pages.js` | `ROLCC.saveAll()` |
| Uploaded image ids | `IMAGES` (clean) / `IMAGES_LABELED` (size-labeled review copies) in `pco/pages.js` | `ROLCC.uploadImage(url)` / `ROLCC.uploadFiles(input)` |
| Theme color, header, logos | Section 1 → "Customize" and `brand/church-center/logo-{light,dark}.png` | by hand in Customize |
| Menu (navigation) | Section 1 → "Menu" and "To go live" | by hand in Customize |

Steps (from the repo root, on a Mac):

1. **Map (only if the church moved or the map is lost):** `python3 design/church-center/make-map.py 20261207`
   → `photos/map_20261207_henry.jpg`. If you use a new date, update `find-us.photo` in
   `graphics.json` and add the file to `faces.json` as `{"faces": [], "w": 1840, "h": 1440}`.
2. **Faces (only for a new photo):** `faces.swift` prints JSON for the photos you give it
   and does not merge, so run it to a temp file and merge that into `faces.json`. Keys are
   repo-relative paths (`public/hero/fb_….jpg`); write with `indent=1, sort_keys=True`:
   ```bash
   swift design/church-center/faces.swift public/hero/fb_NEW.jpg > /tmp/new-faces.json
   python3 -c "import json;f='design/church-center/faces.json';d=json.load(open(f));d.update(json.load(open('/tmp/new-faces.json')));json.dump(d,open(f,'w'),indent=1,sort_keys=True)"
   ```
   `render.cjs` warns about any photo missing from `faces.json`.
3. **Render:** `NODE_PATH=tools/visual-diff/node_modules node design/church-center/render.cjs`
   (every graphic and the mockups; `ONLY=tile-give.jpg …` for one). Needs `npm install`
   in `tools/visual-diff` and a Chrome. Check `out/`. A full render can change unrelated
   graphics slightly (font/photo updates): `git checkout` the ones you didn't mean to change.
4. **Upload**, either way:
   - **From the website:** `sh design/social/build.sh` (copies `out/` into
     `public/preview/social/img/`), push to main, wait for the deploy, then in the console
     `await ROLCC.uploadImage('https://dev.rol.church/preview/social/img/<file>.jpg')`.
   - **From local files, no deploy:** on any publishing.planningcenteronline.com page, add a
     file input, pick the files, then upload them (this is how the labeled copies went up):
     ```js
     document.body.append(Object.assign(document.createElement('input'), { type: 'file', multiple: true, id: 'f' }))
     // choose the JPGs in the input that appears top-left, then:
     await ROLCC.uploadFiles(document.getElementById('f'))   // → { 'tile-give.jpg': 2409xxx, … }
     ```
   Put the returned ids in `IMAGES` in `pages.js`.
5. **Save the pages as drafts:** load `pages.js` (below), then `await ROLCC.saveAll()`.
   Home, Next Steps and Subscribe are re-created in full, and a missing slug creates the page.
   Check with `await ROLCC.api.draft('home')`.
6. **Customize** (by hand): theme `#1A7BA8` for light and dark mode, Auto off, App header
   "Theme", the two logos, the menu (Give →
   `/giving/to/offering-general?recurring=monthly`).
7. **A person publishes:** Next Steps and Subscribe (Link only), then Home, then Customize.

**Loading `pages.js` into the console.** Paste the whole file into DevTools → Console. Or,
without pasting (how Claude does it through Chrome): add a file input, pick
`design/church-center/pco/pages.js`, then run it:
```js
document.body.append(Object.assign(document.createElement('input'), { type: 'file', id: 'js' }))
// choose pages.js, then:
(0, eval)(await document.getElementById('js').files[0].text())   // → window.ROLCC
```

---

## 3. API

All calls run **inside a logged-in browser tab on publishing.planningcenteronline.com**
(session cookies). Every write needs the header `X-CSRF-Token` from
`<meta name="csrf-token">`, plus `Content-Type: application/json` and
`Accept: application/json`. JSON:API format.

Base: `https://publishing.planningcenteronline.com/~api/publishing/v2/`

### Pages

Every save makes a **new page version** (its own id). The "page" is all the
versions that share a slug.

| Call | What |
|---|---|
| `GET pages?per_page=100` | Every version of every page (id, `attributes.slug/title/blocks/version`) |
| `GET pages?filter=current_draft&where[slug]=home` | The current draft (or the published version if there's no newer draft) |
| `GET pages?filter=current_published&where[slug]=home` | The live version (empty array if never published) |
| `GET pages?filter=current_published_home` | The live start page |
| `GET pages/<id>` | One version |
| `POST pages?include=draft_page_restrictions` | **Save a draft** (below). A new slug creates a new page (Draft, no visibility yet) |

Save a draft:

```json
POST /~api/publishing/v2/pages?include=draft_page_restrictions
{ "data": { "type": "Page", "attributes": {
    "slug": "home",
    "title": "Home",
    "blocks": [ { "id": "<uuid>", "type": "Image", "attributes": { … } }, … ]
} } }
→ 201 { "data": { "id": "7957492", "attributes": { "version": "draft", … } } }
→ 422 { "errors": [ { "detail": "Text is too long (maximum is 22 characters)",
                     "source": { "parameter": "<block id>:text" } } ] }
```

`blocks` is the **whole page**, top to bottom (send every block, not a diff).
Block ids are any UUID (`crypto.randomUUID()`); keep an existing block's id to
keep it, a new id adds one.

Publishing, visibility (In navigation / Link only) and navigation are done in
the UI and are not used by the script. (Visibility lives on
`GET abstract_pages`; navigation on `GET church_center_menus`.)

Other endpoints seen (read-only for us): `theme_settings`, `block_type_enablements`,
`church_center_menus`, `abstract_pages`, `create_organization_token`.

### Images (uploads)

Rails ActiveStorage direct upload, then reference the blob id in a block.

1. `POST https://publishing.planningcenteronline.com/rails/active_storage/direct_uploads`
   ```json
   { "blob": { "filename": "tile-give.jpg", "content_type": "image/jpeg",
               "byte_size": 196470, "checksum": "<base64 MD5 of the bytes>" } }
   → { "id": 2409348, "signed_id": "…", "direct_upload": { "url": "https://publishing-production-attachments.s3.amazonaws.com/…", "headers": { … } } }
   ```
2. `PUT direct_upload.url` with `direct_upload.headers` and the raw bytes → 200.
3. `GET ~api/publishing/v2/files/<id>` → `attributes.variants.{original,large,medium,small}`
   (signed URLs), `image_srcset`, `image_sizes`.
4. In a block: `active_storage_blob_id: <id>`, plus `src` (a variant URL),
   `srcset` (first 3 entries of `image_srcset`: 640w, 960w, 2000w) and `sizes`
   (`image_sizes`). The signed URLs expire; Church Center re-signs from the blob
   id when it renders, so stored ones going stale is fine.

`pages.js` → `ROLCC.uploadImage(url)` does all of this (it computes the MD5 in
the browser). The image URL must be readable from the page (dev.rol.church
sends `Access-Control-Allow-Origin: *`). Limits: JPG/PNG/GIF/WebP/HEIC, 10 MB.

Uploaded so far (`IMAGES` in `pages.js`):

| File | Blob id | Size |
|---|---|---|
| home-header.jpg (v3, 2026-12-09: pastor's family, centered; gap before the address) | 2414190 | 1920×1080 |
| plan-your-visit.jpg | 2409351 | 1600×600 |
| tile-watch-live.jpg | 2409360 | 1080×1080 |
| tile-events.jpg | 2409356 | 1080×1080 |
| tile-groups.jpg | 2409357 | 1080×1080 |
| tile-give.jpg | 2409348 | 1080×1080 |
| tile-prayer.jpg | 2409359 | 1080×1080 |
| tile-next-steps.jpg | 2409358 | 1080×1080 |
| subscribe-calendar.jpg (v2, 2026-12-09: boys at the bounce house) | 2414167 | 1920×720 |
| google-review.jpg (v2, 2026-12-09: chili cook-off winners) | 2414170 | 1920×720 |
| next-steps-header.jpg (v1, replaced) | 2409350 | 1600×900 |
| step-foundations.jpg | 2409353 | 1600×600 |
| step-baptism.jpg | 2409352 | 1600×600 |
| step-volunteer.jpg | 2409354 | 1600×600 |
| find-us.jpg | 2409364 | 1600×600 |
| next-steps-header.jpg (v2, with the sentence) | 2409365 | 1600×900 |
| service-times.jpg | 2409366 | 1600×600 |
| contact-us.jpg | 2409367 | 1600×600 |
| subscribe-header.jpg (v2, 2026-12-09: two moms and a baby) | 2414177 | 1920×1080 |
| subscribe-apple.jpg | 2409369 | 1600×333 |
| subscribe-google.jpg | 2409370 | 1600×333 |
| subscribe-outlook.jpg | 2409371 | 1600×333 |
| subscribe-other.jpg | 2409372 | 1600×333 |
| see-all-events.jpg | 2409373 | 1600×333 |

The v2 images (2026-12-09) were uploaded full size from
`https://dev.rol.church/preview/cc-upload/<file>` (clean) and `<file>-labeled.jpg`, and
swapped into the drafts in place (`public/preview/cc-upload/` is outside `design/social/build.sh`, which rebuilds `/preview/social/` from scratch) (the rest of each draft untouched): Home (header, subscribe,
review), Subscribe (header), Groups (Kids card, clean id 2414179). David asked not to
appear in any Church Center photo: check new photos for him before using them.

The Size column is Planning Center's `large` variant. The originals are the `graphics.json`
sizes: headers 1920×1080, banners 1920×720, tiles 1080×1080 and choice cards 1920×480.

**Size-labeled review copies** (`IMAGES_LABELED`, made by `label-sizes.py`, uploaded
2026-12-07; the current drafts use these until someone restores the clean ones):
home-header 2414191 (v3), plan-your-visit 2409593, tile-watch-live 2409610, tile-events 2409605,
tile-groups 2409607, tile-give 2409606, tile-prayer 2409609, tile-next-steps 2409608,
subscribe-calendar 2414168 (v2), find-us 2409589, google-review 2414171 (v2), next-steps-header 2409592,
step-foundations 2409597, step-baptism 2409596, step-volunteer 2409598, service-times 2409595,
contact-us 2409588, subscribe-header 2414178 (v2), subscribe-apple 2409599, subscribe-google 2409601,
subscribe-outlook 2409604, subscribe-other 2409603, see-all-events 2409594,
events-subscribe 2411918, events-groups 2411919, groups-header 2412363, group-kids 2414180 (v2, Birth to 11),
group-youth 2412365, group-hyphen 2412366, group-ladies 2412367, group-men 2412368,
group-sages 2412594, groups-see-all 2412370.

Clean Events cards (2026-12-08): `events-subscribe.jpg` 2411913, `events-groups.jpg` 2411914.
`print-calendar.jpg` (2026-12-18, Print Calendar, `choice` card with the `print` icon): shaped 2432853
(`IMAGES_SHAPED`), uploaded from `https://dev.rol.church/preview/cc-upload/shaped/print-calendar.webp`.
Service times (2026-12-19, David: below the calendar on the Events page, **no link**, publish when done): `regular-services.jpg`
(`kind: "services"`), from `https://dev.rol.church/preview/cc-upload/shaped/regular-services.webp`. Goes right below CalendarEvents,
above `see-all-events.jpg`. Shaped 2433998 (`IMAGES_SHAPED`); **published 2026-12-19** (page version 8042847).
Gotcha: `group-hyphen.jpg` 2419579 and `plan-your-visit.jpg` in `IMAGES_SHAPED` are 404 in Planning Center; delete both from the
map (`useImages`) before `saveDraft`, or `loadImages` throws. The live Groups page uses `IMAGES_SHAPED_BTN_MIXED`, which is fine.
Prepare a Place Revival (2026-12-18, `IMAGES_SHAPED`, from `https://dev.rol.church/preview/cc-upload/shaped/<name>.webp`):
home-revival 2432941, pap-header 2432942, pap-work-shift 2432943, pap-meal 2432944, pap-prep 2432946,
pap-vision-sunday 2432947, pap-work-days 2432948, pap-prayer-night 2432949, pap-celebration 2432950,
pap-why-vision 2432951, pap-why-unity 2432952, pap-why-prayer 2432953, pap-why-sacrifice 2432954,
pap-projects 2432955, pap-kids 2432956, pap-contact 2432957. A Collection item with an empty `link_url`
is accepted (the why tiles have no link).
Clean Groups page (2026-12-08): `groups-header.jpg` 2412355, `group-kids.jpg` 2412356,
`group-youth.jpg` 2412357, `group-hyphen.jpg` 2412358, `group-ladies.jpg` 2412359,
`group-men.jpg` 2412360, `group-sages.jpg` 2412593, `groups-see-all.jpg` 2412362.

**Giving block** (tested 2026-12-08, not used): `alignment, headline, headline_enabled, fund_id`
(required; Offering (General) = 5952), `size, style, text` (button text, required),
`suggested_amounts, suggested_amounts_enabled, suggested_amounts_other_enabled`. It is only a
headline + button (+ amount buttons) linking to `/giving/to/<fund_id>`: it can't embed the
giving form or preselect Monthly. A test draft page `give` exists (never published).

**Uploaded images are deleted when no saved version uses them any more.** Saving a draft
without an image (e.g. the calendar-only version) made the first labeled Events cards
(2411915, 2411916) return 404. If `loadImages` fails with "reading 'attributes'", re-upload
that image and update its id here and in `pages.js`.
**2026-12-18:** `plan-your-visit.jpg` (2419203) is gone (404), so `saveDraft`/`saveAll` fail until it is
re-uploaded. Workaround used for the Prepare a Place draft (8040654): `const m = { ...ROLCC.IMAGES_SHAPED };
delete m['plan-your-visit.jpg']; ROLCC.useImages(m);` then `saveDraft('prepare-a-place')` (that page doesn't use it).
Re-upload it before saving any page that does (Home / Next Steps).

### Customize (theme and logos)

Done in the UI (Customize → Theme; Church Center logo → Edit → drop file → Update logo).
Logo changes go live at once; theme colors need **Save & Publish** at the top.

---

## 4. Block types

What the server accepts (`attributes`). Limits are the server's 422 messages.

**Image**: full column width, never cropped. The only block our pages use (plus Home's tile Collection).

Graphic kinds (`render.cjs`, sizes in `graphics.json`): `header` 1920×1080 (logo,
script, title, lines + photo), `banner` 1920×720 (script, title, optional
`lines`, optional pill `button` + photo), `tile` 1080×1080, `choice` 1920×480
(option card: gold icon circle, title, script line, arrow; no photo), `cover`
(social headers).
```json
{ "active_storage_blob_id": 2409355, "src": "…", "srcset": "…", "sizes": "…",
  "alt": "Never miss a thing: …", "link_url": "https://…", "link_url_enabled": true, "link_target": "_self" }
```

**Text**: limited HTML: `div`, `h1`, `strong`, `em`, `br`, `a`. `text_align`: `left|center|right`.
```json
{ "content": "<div><h1><strong>Title</strong></h1><div>Body<br>…</div></div>", "text_align": "center" }
```
Church Center strips links that aren't http(s) (e.g. `webcal:`) when it renders.

**Button**: `text` **max 22 characters** (an emoji counts as 2); `link_url` must
be http(s) (`webcal:` → "Url is not a supported link"); `size`: `medium|large`;
`style`: `filled|outline`; `position`: `center`; `link_target`: `_self|_blank`.
```json
{ "text": "Subscribe to Calendar", "link_url": "https://rolhenry.churchcenter.com/pages/subscribe-to-rol-calendar",
  "size": "large", "style": "filled", "position": "center", "link_target": "_self" }
```

**Collection**: cards/tiles. `layout_type`: `stack` (1 column), `grid`
(**columns_desktop must be 2**), `custom` (any, we use 3 desktop / 2 mobile).
`layout_style`: `card|full`. `image_constraint_enabled: true` crops images to
16:9; we turn it off for square tiles. Each item:
```json
{ "active_storage_blob_id": 2409360, "src": "…", "srcset": "…", "sizes": "…",
  "alt": "Watch Live: Sundays and Wednesdays", "link_url": "https://…", "link_target": "_self",
  "title": "", "body": "", "button_text": "", "position": null }
```
Block: `{ id (same as block id), items, layout_style, layout_type, columns_desktop,
columns_mobile, image_enabled, image_constraint_enabled, image_scale_up_enabled,
title_enabled, body_enabled, button_enabled, items_position, button_size,
button_style, button_position }`.

**SectionHeader**: background photo + headline + button. Crops differently per
device, so we don't use it for branded graphics. Fields: `active_storage_blob_id,
background_image_enabled, callout_text, callout_text_enabled, callout_button_enabled,
callout_button_text, callout_link_url, callout_position, callout_text_alignment,
callout_text_color (light|dark), height (regular|tall), mobile_full_bleed_enabled`.

**Divider**: `{}`.

**CalendarEvents** (Calendar): `headline, headline_enabled, headline_alignment, layout,
limit_by (count|days), limit_count, limit_days, only_featured, only_next_instance,
campus_tag_id, category_tag_id, view_all_enabled`. `layout`: `list|gallery`.
**At most 6 events:** the API stores a larger `limit_count` as 6, the editor offers 1–6, and
with `limit_by: days` Church Center still fetches only 6. "View all" goes to `/calendar`.
`only_next_instance: true` lists a recurring event once.

**Iframe**: only `url` is kept (no height or width; extra fields are dropped), so it renders
as a small 300×150 box. `/calendar?embed=true` (Church Center's calendar without its header;
framing is allowed on the same site) looked right on its own but unusable in the block.

**Registrations** (Signups): `headline, headline_enabled, headline_alignment, limit_by,
limit_count, limit_days, event_times_scope, only_featured, campus_tag_id,
category_tag_id, view_all_enabled`. Also at most 6 (`limit_count` is stored as 6).

**Location**: `street, city, state, zip, country, displayed_address, latitude, longitude,
location_type, google_map_enabled, google_maps_directions_url, google_static_map_url`.
`pages.js` copies the existing one from Home (`keep('home','Location')`).

**Contact**: `{ items: [ { type: phone|email|website, label, content, icon } ] }`
(icons: `general.phone`, `general.envelope`, `churchCenter.globe`). Copied from Home.

Also available in the editor (not used yet): Event schedule, Podcast, Social,
Video, Announcements, Giving, Sermons. To learn one's fields, add it in the
editor, Save draft, then `GET pages?filter=current_draft&where[slug]=<slug>`.

---

## 5. Links used

| What | URL |
|---|---|
| Custom page | `https://rolhenry.churchcenter.com/pages/<slug>` |
| Calendar / Groups / Signups | `/calendar`, `/groups`, `/registrations` |
| Give (**always this one**) | `/giving/to/offering-general?recurring=monthly`: Offering (General) fund + Monthly preselected (`LINKS.give`; same as the website's `GIVING_URL`). `/giving/to/<fund-slug>` picks the fund, `?recurring=monthly` Monthly, `?recurring=true` Weekly, `?default_amount=25` the amount. Used by the Home Give tile and the menu's Give item |
| People form | `/people/forms/<id>`: visit 1102408, contact 1102449, prayer 1112381, foundations 1102413, baptism 1102414, volunteer 1102447 (`FORMS` in `src/config/church.ts`) |
| Calendar feed | `FEED_PATH` in `src/utils/calendar.ts` (Google: `calendar.google.com/calendar/r?cid=<webcal url, encoded>`; Outlook: `outlook.live.com/calendar/0/addfromweb?url=…`) |
| Printable calendar (Events → Print Calendar card) | https://rol.church/print/calendar/this_month/ (`LINKS.printCalendar`): forwards to the current month, Central time. (dev.rol.church until launch, 2026-12-18) |
| YouTube | https://www.youtube.com/@rol-henry (`/videos` for past services) |
| Google review | https://g.page/r/CdJKOcIPSdp8EAE/review |
| Directions (Find us) | https://www.google.com/maps/dir/?api=1&destination=425+University+Ave%2C+Henry%2C+IL+61537 |

**Apple Calendar:** no Church Center page links to the website (rol.church or dev.rol.church;
David, 2026-12-09). Church Center won't link to `webcal:` (the Publishing API answers 422 "Url is
not a supported link"; Text links are stripped), and an iPhone only subscribes through `webcal:`
(an https feed link imports the events once). So the iPhone, Google and
"Other apps" cards link to **https://ca.rol.church** (`CAL.apple`, `CAL.google`, `CAL.other`; David,
2026-12-10), a tiny page that opens Planning Center's own feed. The website's Add to Calendar menu
uses the same links, so both work the same way. It is not the website: see `infra/CLAUDE.md`
"ca.rol.church". Published 2026-12-10 (Subscribe page). The Outlook card links straight to Outlook.

---

## 6. Gotchas

- **Be gentle**: Planning Center rate-limits the church's login if one machine
  sends too many requests. `saveAll()` pauses between pages; don't loop uploads.
- **An open editor tab can undo a script run.** It keeps its own copy of the
  page; clicking its Save draft posts that copy as the newest draft.
- **Clicking the block palette adds a block** at the end of the page (easy to do
  by accident); delete it before saving.
- **The Find us map** (`photos/map_20261207_henry.jpg`) is OpenStreetMap tiles
  (z16, © OpenStreetMap contributors, credited on the image) muted toward the brand
  teal, with a gold pin holding the round logo at 41.1059831, -89.3740874 (the
  coordinates Planning Center's Location block had). It's a `banner` graphic with
  `lines` (address). Rebuild the map only if the church moves; OSM's tile policy
  allows light one-off use like this, not bulk downloads.
- The old page versions are never deleted; the Pages list shows only the current one.

---

## Group header images (Planning Center Groups, 2026-12-11)

Every group (9, the private ones too) has a branded header: `graphics.json` kind `group` →
`out/header-<slug>.jpg` (1920×1080 JPG, not cut to the slant shape). Planning Center makes two copies:

| Copy | Size | Where | What shows |
|---|---|---|---|
| `medium` | 720×405 | Group cards (272-366px wide), group page (320-434px), admin list | The whole 16:9 picture |
| `thumbnail` | 200×200 | Church Center → Groups (64px **circle**) | Only the circle in the center |

**No people in them** (David, 2026-12-11: "I do not want faces in the group headers"): brand artwork with
a gold icon per group (`icon`; Youth has the Current Youth Ministries `mark`).

So the icon, name and script line sit inside the centered circle (`auditGroup` in
`render.cjs` fails the render otherwise); name and script are the same size on every group.

**Upload.** The public API can't write `header_image` (not in its assignable fields), so run this in a
logged-in groups.planningcenteronline.com tab. It saves at once (no draft):

```js
const f = new FormData();
f.append('group[header_image]', new File([blob], 'header-kids.jpg', { type: 'image/jpeg' }));
await fetch('/groups/<group id>/header_image', { method: 'PUT', body: f,
  headers: { 'X-CSRF-Token': document.querySelector('meta[name="csrf-token"]').content } });
```

With `Accept: application/json` it answers 500 but still saves: check the group list. Files are staged
in `public/preview/cc-upload/groups/`. Group ids: `src/data/groups.json` (Sages 2414413). The old Youth ("Current
Youth Ministries" logo) and Ladies ("Pursue") pictures are in `versions/group-headers-before/`.

**Prepare a Place Revival** (group 3332509, private, added 2026-12-30): `header-prepare-a-place.jpg`, flame icon like `home-revival.jpg`, "Revival 2027" like `pap-header.jpg`. The public API refuses `description` too ("cannot be assigned"), so the image and the description both need the browser.

The website does not use these (the name would show twice): it uses each group's plain photo,
`groupHeaderPhoto()` in `src/utils/groups.ts`.


**2026-12-18 Men's breakfast "every few months":** `group-men.jpg` re-rendered and uploaded (blob **2433288**); Groups page published (draft 8041318 = live blocks, `IMAGES_SHAPED_BTN_MIXED` — the live Groups page's image set — with only the Men card changed). Note: the live Groups page uses `IMAGES_SHAPED_BTN_MIXED`, not `IMAGES_SHAPED`; save Groups drafts with that set or every card image changes.

**2026-12-18:** Events draft 8041226 **published** (Print Calendar card → https://rol.church/print/calendar/this_month/). The hand-made Publishing "Give" draft (7967497, never published, unlinked) was **archived** at David's request (Planning Center has no page delete). Giving stays on the built-in /giving page.

**2026-12-21 (Prepare a Place: weekday on every date):**
- New images: home-revival 2436669, pap-header 2436670, pap-work-days 2436671 (not on a page), pap-prep 2436672. Home (8049798)
  and Prepare a Place (8049799) published. Signup banners `event-pap-work-shifts.jpg` / `event-pap-meals.jpg` replaced.
- **Work Shifts signup (4109095) rebuilt like Meals:** Planning Center prints date/time checkboxes itself ("Jan 4, 2027 1:00pm",
  no weekday, no label option). So: ONE all-day range (Jan 3-9) + 19 selections named "Mon, Jan 4 · 9 AM–1 PM", capacity 10 each.
- Registrations gotchas: the public API is **read-only** for signups, times and selections. A time with a registration (even a
  canceled one) can't be removed, and "Enable split registrations" locks. In Edit capacities the last field is the
  **whole-signup** total: leave it empty. Check the saved dates through the API after editing (typed dates can garble).
- Deploy not needed to upload: `uploadImage` also works from `https://raw.githubusercontent.com/River-of-Life-Henry/rol.church/<sha>/public/preview/cc-upload/shaped/<file>.webp`.
