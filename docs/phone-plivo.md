# Church phone number (Plivo)

The church's main number, **(309) 364-3165** (`+13093643165`), is held in Plivo (David, 2026-12-21).

| What | Value |
|---|---|
| Log in | https://cx.plivo.com/login, with the **email** and password (the old username login is gone) |
| Email | david@phonelivestreaming.com |
| Username (old) | henryat |
| Password | in David's 1Password, **never in this repo** (it is public) |

- **Texting works** (checked 2026-12-21: SMS on, 10DLC campaign active, every text in the last 90 days delivered).
- **What answers it:** the Plivo flow "ROL Main". Its replacement, which records everything in Planning Center, is built but not
  live: [`phone/README.md`](../phone/README.md).
- **Never commit** passwords, the Auth Token or API keys. If code needs them, use GitHub secrets.
- The number shown on the site comes from `CHURCH.phone` in `src/config/church.ts`.
