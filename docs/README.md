# rol.church developer docs

Everything you need to edit and build the River of Life website: what each
piece is, where it lives, how to use it and the rules that keep the site
consistent. Start here, then jump to the guide you need.

| Guide | Read it when you want to… |
|---|---|
| [conventions.md](conventions.md) | Know the house rules: components first, nothing hardcoded, nothing square, how to verify a change. **Read this first.** |
| [architecture.md](architecture.md) | Understand how the site is put together: folders, data flow from Planning Center, build and deploy. |
| [components.md](components.md) | Find and use a component: every component, its props, examples and where it is used. |
| [styles.md](styles.md) | Style something: design tokens, global classes (buttons, sections, slants), scoped styles and how styles reach child components. |
| [config-and-data.md](config-and-data.md) | Change a fact (phone, service times, forms, links, photos) or understand the synced JSON data. |
| [recipes.md](recipes.md) | Do a common task step by step: add a page, a button, an icon, a form, a photo, a section, a nav item… |
| [mobile.md](mobile.md) | Keep the site thumb-friendly: tap-target and text-size standards, `--tap`, `.tap-target`, the phone audit |
| [analytics.md](analytics.md) | See who uses the site and when: GA4, Clarity and Meta Pixel IDs, access, what's tracked, and how to query each (Claude's MCP tools or by hand) |
| [`phone-plivo.md`](phone-plivo.md) | The church phone number: where it is held (Plivo) and how to log in |
| [brand-guide.md](brand-guide.md) | Make anything look like River of Life: logo, colors (with contrast proofs), type, slants, photos, buttons, pop-ups, Church Center and social specs, DO/DON'T lists, a machine-readable summary for AI |
| [printable-calendar.md](printable-calendar.md) | Print the month calendar (`/print/calendar/`), or change the monthly email that sends Pastor next month's calendar (public + red "what's missing" copy) two weeks before month end |
| [social-calendar.md](social-calendar.md) | The monthly Facebook calendar graphics (`/social/calendar/next_month/`): download them, change a design or its photos |
| [alerts.md](alerts.md) | Know what the failure texts and emails mean, change who gets them, or see why content can't block a deploy |
| [visual-testing.md](visual-testing.md) | Prove a change didn't break how the site looks (screenshot every page, pixel-diff before/after). |

Research and plans:

| Doc | |
|---|---|
| [research/seo.md](research/seo.md) | SEO and AI search: what matters, what's implemented (schema graph, share images, llms.txt, build checks), decisions needed, launch checklist |
| [research/first-time-visitors.md](research/first-time-visitors.md) | What first-time guests look for before a visit, and how the site answers each one |
| [research/conversion.md](research/conversion.md) | Turning visitors into next steps: what has evidence and what doesn't, button wording, what changed, what needs a decision |
| [research/exit-intent-popup.md](research/exit-intent-popup.md) | The desktop prayer pop-up: evidence, rules, how it's measured; the Back button rule |
| [research/live-page.md](research/live-page.md) | How to make /live convert: prayer prompt (yes, non-modal, at the altar time), viewer counts (no; host presence instead), check-in, reminders, measurement |
| [../design/worship-photos/README.md](../design/worship-photos/README.md) | Worship photo library: 29 hand-reviewed Facebook photos (park tent revival, sanctuary, preaching, prayer, Pastoral Installation), each with description, event, preacher notes, FB link and "usable until" date; how they were found (FB export workflow → Rekognition labels → score → eye review) |
| [../design/church-center/API.md](../design/church-center/API.md) | Church Center (rolhenry.churchcenter.com): what's live vs draft, **rebuild from scratch** (graphics → upload → pages → Customize), the Publishing API (pages, uploads), every block type's fields and limits. Pages as code: `design/church-center/pco/pages.js`; graphics: `design/church-center/README.md` (`graphics.json` fields, `render.cjs`, `make-map.py`, `label-sizes.py`) |

Also see:

- [`../CLAUDE.md`](../CLAUDE.md): project context, rules that must not regress, gotchas and history.
- [`../scripts/SCRIPTS.md`](../scripts/SCRIPTS.md): the Ruby sync scripts (Planning Center, Facebook, Cloudflare).
- [`../infra/CLAUDE.md`](../infra/CLAUDE.md): domains, the CloudFront redirect and certificates.

## The five-minute version

```bash
npm install
npm run dev          # http://localhost:4321, hot reload
npm run build        # production build into dist/ + asset check
npm run preview      # serve dist/ (http://localhost:4321)
```

- Pages live in `src/pages/` (file = URL). Every page wraps its content in
  `<Base>` (`src/layouts/Base.astro`) and usually starts with `<PageHero>`.
- Build pages out of components (`src/components/ui/` for generic building
  blocks, `src/components/shared/` for site widgets). Don't copy markup or CSS
  between pages: if you need it twice, make or extend a component.
- Facts (phone, address, service times, forms, links) come from
  `src/config/church.ts` and `src/utils/locations.ts`. Never type them into a page.
- Icons come from `src/utils/icons.ts` via `<Icon name="…" />`. Never paste an `<svg>`.
- Every box and full-width colored section is slanted (`slant-box`,
  `slant-section`); every page header has a slanted bottom edge.
- Push to `main` deploys to https://dev.rol.church in about two minutes; a git tag deploys https://rol.church (`infra/site/README.md`).
