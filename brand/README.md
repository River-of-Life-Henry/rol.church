# Brand files

**Brand & Theme Guide (PDF for designers):** [`guide/River-of-Life-Brand-Guide.pdf`](guide/River-of-Life-Brand-Guide.pdf),
with machine-readable tokens in `guide/tokens.json`. Source: `guide/build/build.cjs` (`node brand/guide/build/build.cjs`);
the written master guide is `docs/brand-guide.md`.

## Church Center (Planning Center Publishing → Customize)

| Setting | Value |
|---|---|
| Logo, light mode | `church-center/logo-light.png` (transparent, black ring) |
| Logo, dark mode | `church-center/logo-dark.png` (transparent, white rim so the edge shows on a dark header) |
| Theme color, light mode | `#1A7BA8` (site `--color-teal-dark`) |
| Theme color, dark mode | `#1A7BA8`, Auto unchecked (white button text needs ≥4.5:1; brighter teals like `#2D9CCA` / `#39ACC9` fail) |
| App header color | Theme |

Logos are 1024×1024 PNGs built from `public/icon-512.png` with fully transparent corners
(the old upload had a white square behind the circle). Preview: `/preview/social/church-center.html`.
