# Recipes

Step-by-step for common changes. Each ends with: build, check, commit, push
(see [conventions.md → Verify, then ship](conventions.md#8-verify-then-ship)).

- [Add a page](#add-a-page)
- [Add a section to a page](#add-a-section-to-a-page)
- [Add a button](#add-a-button)
- [Add a Planning Center form](#add-a-planning-center-form)
- [Add an icon](#add-an-icon)
- [Add a photo](#add-a-photo)
- [Change service times, phone or links](#change-service-times-phone-or-links)
- [Add or change a menu item](#add-or-change-a-menu-item)
- [Show events somewhere](#show-events-somewhere)
- [Make a new component](#make-a-new-component)
- [Add a global style](#add-a-global-style)
- [Track a click](#track-a-click)
- [Change what an event shows](#change-what-an-event-shows)

## Add a page

1. Create `src/pages/<path>.astro` (URL = path; `index.astro` for a folder root).
2. Start from this skeleton:
   ```astro
   ---
   /**
    * <Page name> (/<url>)
    *
    * What this page is for and anything unusual about it.
    */
   import Base from '../layouts/Base.astro';
   import PageHero from '../components/shared/PageHero.astro';
   import Section from '../components/ui/Section.astro';
   import SectionIntro from '../components/ui/SectionIntro.astro';
   import { PAGE_HERO } from '../utils/pagePhotos';
   ---

   <Base title="Short Title" description="150–160 characters: what's here, River of Life, Henry, IL.">
     <PageHero title="Short Title" image={PAGE_HERO.something} />
     <Section>
       <SectionIntro title="Heading">Lead paragraph.</SectionIntro>
       <!-- components: PhotoPair, CardGrid, ActionCard, SignupSection, EventsFeed… -->
     </Section>
   </Base>
   ```
3. Add its header photo to `PAGE_HERO` in `utils/pagePhotos.ts` and pass it as
   the share image: `<Base … image={PAGE_HERO.x}>`. Link to other pages with
   trailing slashes (`/about/`).
4. Link to it (menu, footer or another page).
5. Add it to `public/llms.txt` if it answers a question people ask.
6. Document it in [architecture.md → Pages](architecture.md#pages).

## Add a section to a page

Reach for, in order: `SectionIntro` (heading + lead), `PhotoPair` (two
photos), `CardGrid` (simple text cards), `ActionCard` (card + button),
`SignupSection` (closing form button), `EventsFeed` (events). If none fits and
you'll need it on another page, [make a component](#make-a-new-component);
if it truly is page-only, write it in the page with scoped styles, slanted
(`slant-box` / `slant-section`).

## Add a button

```astro
import Button from '../components/ui/Button.astro';

<Button href="/next-steps/visit" icon="calendarNote">Plan Your Visit</Button>
<Button form="volunteer" size="cta" icon="heart">Sign Up to Volunteer</Button>
```

Never hand-write `<a class="btn …">` with an inline SVG. Sizes, colors and
modal behavior are props ([components.md → Button](components.md#button)).

## Add a Planning Center form

1. In Planning Center People, make the form and copy its id from the URL
   (`…/people/forms/<id>`).
2. Add it to `FORMS` in `src/config/church.ts`: `myForm: '1234567'`.
3. Use it: `<Button form="myForm" …>`, `<SignupSection form="myForm" …>`,
   `<ActionCard form="myForm" …>` or `formUrl('myForm')`. It opens in the
   Church Center modal on every page (the script is global).

## Add an icon

1. Find a Material icon (24×24 viewBox) and copy its `<path …/>`.
2. Add it to `ICONS` in `src/utils/icons.ts` (alphabetical):
   `myIcon: "<path d=\"…\"/>",`
3. Use `<Icon name="myIcon" size={18} />`. The name is type-checked.

## Add a photo

1. Find a recent (last 3 years), real, smiling people photo among the synced
   Facebook photos in `public/hero/fb_<YYYYMMDD>_….jpg` (each has a `.webp`).
   `src/data/facebook_photo_scores.json` lists people/smiling counts; sort by
   `smiling` and look at the candidates.
2. Add a named entry to `PHOTOS` in `src/utils/pagePhotos.ts` with a comment
   saying what it shows.
3. Use it: `PAGE_HERO.<page>`, `<PhotoPair photos={[…]} />` or
   `<Photo src={PHOTOS.name} alt="…" />`. Write a real `alt`.
4. Update the face data (macOS): `python3 scripts/update-photo-faces.py`
   (new photos only; `--all` after re-crops). Every photo then keeps its faces
   in frame on its own (`FaceFrame`, docs/components.md); the build fails
   (`check-faces.mjs`) for a photo without face data. Share cards and social
   graphics frame on the same data.
5. `PHOTO_FOCUS` (`PageHero` position) is only for a photo with no detectable
   faces.
6. If the photo FILE already cuts someone off (the build lists these), it can't
   be fixed with CSS: run the daily sync with `fb_recrop = 1` (re-downloads and
   re-crops them so every face fits), then `--all` face data.

## Change service times, phone or links

Edit `src/config/church.ts` (`SERVICE_TIMES`, `CHURCH`, `SOCIAL`, `FORMS`,
`GIVING_URL`). For service times also see the checklist in
[config-and-data.md](config-and-data.md#srcconfigchurchts-church-facts).

## Add or change a menu item

The menu is in `src/components/layout/Header.astro` (`.nav-menu`). Groups ▾ is
generated from `groups.json`. Keep it short (it must fit at 1025px+, above the lg breakpoint); use a
dropdown for related pages. Mobile uses the same list.

## Show events somewhere

Always `EventsFeed`:

```astro
<EventsFeed />                                           <!-- all upcoming -->
<EventsFeed group={group} title="Upcoming Events" emptyText={null} />
```

Need a different filter or look? Add a prop to `EventsFeed`/`EventCard`;
don't render events another way.

## Make a new component

1. Decide the folder: `ui/` (generic shape), `shared/` (River of Life widget),
   `layout/` (every page), `home/` (home only).
2. Skeleton:
   ```astro
   ---
   /**
    * Name — one line on what it is.
    *
    *   <Name title="…" />              (typical use)
    *
    * Props:
    *   title - …
    */
   interface Props {
     title: string;
     /** Other attributes, including the caller's style scope */
     [attr: string]: unknown;
   }

   const { title, ...attrs } = Astro.props;
   ---

   <div class="name slant-box" {...attrs}>
     <h3>{title}</h3>
     <slot />
   </div>

   <style>
     .name { … }   /* tokens only: var(--color-…) */
   </style>
   ```
3. Replace every copy of the markup it replaces.
4. Document it in [components.md](components.md) (props table + example + where used).
5. Run the screenshot diff on the pages that use it.

## Add a global style

Only when two or more components/pages need it. Put it in the matching
`src/styles/*.css` file with a comment, add a token in `tokens.css` for any new
color/size, and document it in [styles.md](styles.md). Prefer a component
(with scoped styles) over a global class when the markup repeats too.

## Track a click

```astro
<script>
  import { track } from '../utils/analytics';
  document.querySelector('.thing')?.addEventListener('click', () =>
    track('thing_click', { event_category: 'engagement', event_label: 'Thing' }));
</script>
```

Usually nothing to write: every click, hover, scroll, section, button
impression, timer, toggle, copy and form is already tracked
(`src/utils/interactions.ts`). To give a click its own event name, no script
needed: `<a data-track="thing_click" data-track-label="Thing">`. Catalog and
switches: [analytics.md](analytics.md).

## Change what an event shows

Events come from Planning Center Calendar (synced every 6 hours):

| Want | Do in Planning Center |
|---|---|
| Show on the website | Event on the River of Life calendar, approved, visible in Church Center, no tag containing "hidden", within 6 weeks (12 if featured) |
| Featured (big navy card, hello bar, detail page) | Mark it Featured; give it a description and a header image |
| Group shown on the card / on the group page | Event → Connections → connect the group |
| Photo on the card | Event header image (else the group's photo) |
| Location | The instance's location; the church shows as "River of Life - Henry" |
| Register button | A registration (signup) connected to the event |

The daily PCO calendar alert text flags events missing any of these.
