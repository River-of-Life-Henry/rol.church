# Worship photo library (Facebook page, Dec 2023 – Dec 2026)

Hand-reviewed photos of **lively Pentecostal worship** at River of Life, pulled from the church
Facebook page for the home page and other "who we are" spots. Requested by David on 2026-12-09:
sanctuary with rows of chairs, praise service, preaching, worship in the church, worship in the park.
The photos are **candidates to place by hand**: nothing here is wired into the site.

| File | What |
|---|---|
| `photos/NN_YYYY-MM-DD_slug.jpg` | 29 photos, ranked newest → oldest. NN is the rank; the date is the Facebook post date. Full size from Facebook (1024–2048 px long side), untouched. |
| `photos.json` | One record per photo: description, event, category, notes (who is preaching, caveats), Facebook id / link / post time / album / caption, size, orientation, `site_usable_until`, and the AWS Rekognition labels and person count used to find it. |
| `contact-sheet.jpg` | All 29 on one page for a quick look. |
| `tools/classify.py`, `tools/score.py` | The AI shortlist steps (below), to re-run on a new export. |

## How they were found

1. **Export every Facebook photo.** `gh workflow run fb-photo-export.yml` runs
   `scripts/export_facebook_photos.py` with the repo's `FB_PAGE_ID` / `FB_PAGE_ACCESS_TOKEN`
   secrets (the token is not available locally). It pages through Graph API
   `/{page}/photos?type=uploaded`, saves a ≥1280 px copy of each photo as
   `photos/<YYYYMMDD>_<photo id>.jpg`, and writes `index.json` (id, created_time, album, caption,
   link, full_url, size). Download it with `gh run download <run id> -n facebook-photos`
   (kept 7 days). Run 48451637907 (2026-12-09) exported **3,766 photos, 2011-11-16 → 2026-12-04**.
2. **Label them with AI.** `python3 tools/classify.py <export dir>` sends every photo to AWS
   Rekognition `DetectLabels` (profile `rol`, us-east-1, 60 labels, ≥55% confidence) and caches
   the result in `labels.json`. Cost for all 3,766: about $4.
3. **Score them.** `python3 tools/score.py <export dir>` adds weights for worship labels (Church,
   Altar, Prayer, Concert, Singing +3; Stage, Music, Microphone, Guitar, Drum, Piano, Audience,
   Speech, Lecture, Auditorium, Projection Screen +2; Crowd, Hall, Bench +1), subtracts for
   flyers/food (Poster, Advertisement −3; Publication, Food, Meal −2), +1 for a crowd of 3+ people,
   and tags Park/Tent/Grass/Outdoors photos as outdoor. Score ≥ 4 → 449 candidates.
4. **Look at every one by eye.** The label score only shortlists. **All 506 photos posted since
   2023-12-09 were reviewed on contact sheets** (not just the 449), newest first, and these 29 were
   picked for real worship/preaching/prayer action, visible people, and image quality. Captions
   were then read to name guest preachers correctly.

Not reviewed: the 397 AI candidates from **before Dec 2023**. The site can't use them: the build
(`scripts/check-photos.mjs`) fails on any photo of people older than 3 years.

## The picks

`site_usable_until` = post date + 3 years (the site's photo-age rule).

| # | File | Date | Event | Category | Size | Description | FB | Usable until |
|---|---|---|---|---|---|---|---|---|
| 01 | [01_2026-07-26_park-worship-hands-raised.jpg](photos/01_2026-07-26_park-worship-hands-raised.jpg) | 2026-07-26 | Tent revival in the park (Henry) | park | 1536×2048 | Worship under the tent: a woman in the foreground with both hands raised, congregation standing in rows of folding chairs, white tent and gazebo behind. **Note:** Best single 'lively worship outdoors' shot. Face turned away (back of head), so use as a supporting image, not a hero needing faces. | [FB](https://www.facebook.com/photo.php?fbid=1316186837342909&set=a.480199607608307&type=3) | 2029-07-26 |
| 02 | [02_2026-07-26_park-preaching-gazebo.jpg](photos/02_2026-07-26_park-preaching-gazebo.jpg) | 2026-07-26 | Tent revival in the park (Henry) | park | 1536×2048 | Preacher in a navy blazer preaching from the gazebo pulpit, drum kit beside him. **Note:** Visiting/guest preacher (not Pastor Andrew); the caption does not name him. | [FB](https://www.facebook.com/photo.php?fbid=1316186920676234&set=a.480199607608307&type=3) | 2029-07-26 |
| 03 | [03_2026-07-26_park-preaching-under-tent.jpg](photos/03_2026-07-26_park-preaching-under-tent.jpg) | 2026-07-26 | Tent revival in the park (Henry) | park | 1536×2048 | Preacher walking the aisle under the tent with microphone, holding up a bottle; congregation seated on both sides. **Note:** Action shot, good energy. | [FB](https://www.facebook.com/photo.php?fbid=1316186417342951&set=a.480199607608307&type=3) | 2029-07-26 |
| 04 | [04_2026-07-26_park-altar-prayer.jpg](photos/04_2026-07-26_park-altar-prayer.jpg) | 2026-07-26 | Tent revival in the park (Henry) | park | 1536×2048 | Altar call: men laying hands and praying over people at the front, children close by. **Note:** Shows Pentecostal altar prayer. | [FB](https://www.facebook.com/photo.php?fbid=1316186824009577&set=a.480199607608307&type=3) | 2029-07-26 |
| 05 | [05_2026-07-26_park-prayer.jpg](photos/05_2026-07-26_park-prayer.jpg) | 2026-07-26 | Tent revival in the park (Henry) | park | 1536×2048 | Women praying over a seated man, hands on his shoulders, in front of the gazebo. | [FB](https://www.facebook.com/photo.php?fbid=1316186784009581&set=a.480199607608307&type=3) | 2029-07-26 |
| 06 | [06_2026-07-26_park-kneeling-prayer.jpg](photos/06_2026-07-26_park-kneeling-prayer.jpg) | 2026-07-26 | Tent revival in the park (Henry) | park | 1536×2048 | Man kneeling in prayer on the gazebo steps while another stands beside him. | [FB](https://www.facebook.com/photo.php?fbid=1316186584009601&set=a.480199607608307&type=3) | 2029-07-26 |
| 07 | [07_2026-07-26_park-singers.jpg](photos/07_2026-07-26_park-singers.jpg) | 2026-07-26 | Tent revival in the park (Henry) | park | 1536×2048 | Singers leading worship at the front of the gazebo with keyboard; people standing. | [FB](https://www.facebook.com/photo.php?fbid=1316186870676239&set=a.480199607608307&type=3) | 2029-07-26 |
| 08 | [08_2026-07-26_park-congregation.jpg](photos/08_2026-07-26_park-congregation.jpg) | 2026-07-26 | Tent revival in the park (Henry) | park | 1536×2048 | Congregation in folding chairs under the tent, seen from behind/side. **Note:** Mostly backs of heads. | [FB](https://www.facebook.com/photo.php?fbid=1316186887342904&set=a.480199607608307&type=3) | 2029-07-26 |
| 09 | [09_2026-05-11_sanctuary-rows-dominion.jpg](photos/09_2026-05-11_sanctuary-rows-dominion.jpg) | 2026-05-11 | Sunday service | sanctuary | 1086×1448 | Rows of chairs in the current (navy-walled) sanctuary facing the stage; a woman in red at the pulpit with the 'Dominion' sermon slide on screen. **Note:** Best 'sanctuary with rows of chairs' photo in the current room. | [FB](https://www.facebook.com/photo.php?fbid=1252947663666827&set=a.480199607608307&type=3) | 2029-05-11 |
| 10 | [10_2026-02-01_sanctuary-preaching-god-came-down.jpg](photos/10_2026-02-01_sanctuary-preaching-god-came-down.jpg) | 2026-02-01 | Winter Revival (last service) | preaching | 1536×1024 | Sermon graphic 'God Came Down' with a preacher composited at the pulpit. **Note:** Preacher is Bishop Coltharp (per the Facebook caption), not Pastor Andrew. This is a promotional sermon graphic with him composited in, not a straight photo; the site's no-slides/graphics rule means use it only for social/promo. | [FB](https://www.facebook.com/photo.php?fbid=1175433614751566&set=a.480199607608307&type=3) | 2029-02-01 |
| 11 | [11_2026-02-01_sanctuary-altar-prayer.jpg](photos/11_2026-02-01_sanctuary-altar-prayer.jpg) | 2026-02-01 | Winter Revival | prayer | 1024×1536 | A man in a suit kneeling/sitting in prayer on the altar steps, current sanctuary. **Note:** Facebook caption on this post names Pastor Titus Johnson as that night's preacher. Quiet altar moment. | [FB](https://www.facebook.com/photo.php?fbid=1175433161418278&set=a.480199607608307&type=3) | 2029-02-01 |
| 12 | [12_2025-08-24_sanctuary-pastor-preaching-even-there.jpg](photos/12_2025-08-24_sanctuary-pastor-preaching-even-there.jpg) | 2025-08-24 | Youth revival | preaching | 1724×2048 | Preacher at the pulpit with 'Even There' on the screen, current sanctuary, wide shot showing the stage steps. **Note:** Preacher is Bro. Kyle Thayer (per the caption), a guest; NOT Pastor Andrew. | [FB](https://www.facebook.com/photo.php?fbid=1051138493847746&set=a.480199607608307&type=3) | 2028-08-24 |
| 13 | [13_2025-05-05_sanctuary-kids-revival-worship.jpg](photos/13_2025-05-05_sanctuary-kids-revival-worship.jpg) | 2025-05-05 | Children's revival | worship | 1536×2048 | Kids' revival: a boy and a girl with arms raised in worship on the open sanctuary floor. **Note:** From the May 2025 children's revival. | [FB](https://www.facebook.com/photo.php?fbid=969171615377768&set=a.480199607608307&type=3) | 2028-05-05 |
| 14 | [14_2025-05-05_sanctuary-kids-revival.jpg](photos/14_2025-05-05_sanctuary-kids-revival.jpg) | 2025-05-05 | Children's revival | worship | 1536×2048 | Kids' revival skit: a man in camping/army gear with a boy holding a paper, on the sanctuary floor. **Note:** More skit than worship; lower priority. | [FB](https://www.facebook.com/photo.php?fbid=969171578711105&set=a.480199607608307&type=3) | 2028-05-05 |
| 15 | [15_2024-12-17_sanctuary-christmas-program.jpg](photos/15_2024-12-17_sanctuary-christmas-program.jpg) | 2024-12-17 | Children & youth Christmas program | sanctuary | 2048×1536 | Children's Christmas program on the stage, 'The Greatest…' slide behind them. **Note:** Event photo; sanctuary stage. | [FB](https://www.facebook.com/photo.php?fbid=872285245066406&set=a.480199607608307&type=3) | 2027-12-17 |
| 16 | [16_2024-08-13_sanctuary-rows-vbs.jpg](photos/16_2024-08-13_sanctuary-rows-vbs.jpg) | 2024-08-13 | VBS (ocean theme) | sanctuary | 2048×1536 | VBS (ocean theme) night: full rows of chairs facing the decorated stage. **Note:** Shows the room full of people. | [FB](https://www.facebook.com/photo.php?fbid=787735313521400&set=a.480199607608307&type=3) | 2027-08-13 |
| 17 | [17_2024-05-21_installation-singer-hand-raised.jpg](photos/17_2024-05-21_installation-singer-hand-raised.jpg) | 2024-05-21 | Pastoral Installation Service for Pastor Andrew & Chelsea Coffield | worship | 1366×2048 | Installation service: a woman singing with one hand raised high and eyes closed, at the front by the pulpit. **Note:** Professional shoot, very strong worship image. Older tan-walled room. | [FB](https://www.facebook.com/photo.php?fbid=739173631710902&set=a.480199607608307&type=3) | 2027-05-21 |
| 18 | [18_2024-05-21_installation-altar-crowd.jpg](photos/18_2024-05-21_installation-altar-crowd.jpg) | 2024-05-21 | Pastoral Installation Service for Pastor Andrew & Chelsea Coffield | prayer | 2048×1366 | Installation service: ministers and congregation crowding the front for prayer. | [FB](https://www.facebook.com/photo.php?fbid=739173611710904&set=a.480199607608307&type=3) | 2027-05-21 |
| 19 | [19_2024-05-21_installation-hands-raised-crowd.jpg](photos/19_2024-05-21_installation-hands-raised-crowd.jpg) | 2024-05-21 | Pastoral Installation Service for Pastor Andrew & Chelsea Coffield | worship | 1366×2048 | Installation service: crowd with hands raised, ministers praying together. **Note:** Already used on the home slider (HOME_SLIDES). | [FB](https://www.facebook.com/photo.php?fbid=739161301712135&set=a.480199607608307&type=3) | 2027-05-21 |
| 20 | [20_2024-05-21_installation-worship-hands.jpg](photos/20_2024-05-21_installation-worship-hands.jpg) | 2024-05-21 | Pastoral Installation Service for Pastor Andrew & Chelsea Coffield | worship | 1366×2048 | Installation service: young woman in a blue floral dress lifting her hands in worship, crowd blurred behind. | [FB](https://www.facebook.com/photo.php?fbid=739161251712140&set=a.480199607608307&type=3) | 2027-05-21 |
| 21 | [21_2024-05-21_installation-worship-hands-raised.jpg](photos/21_2024-05-21_installation-worship-hands-raised.jpg) | 2024-05-21 | Pastoral Installation Service for Pastor Andrew & Chelsea Coffield | worship | 1366×2048 | Installation service: man with both hands raised in worship, women behind. | [FB](https://www.facebook.com/photo.php?fbid=739161145045484&set=a.480199607608307&type=3) | 2027-05-21 |
| 22 | [22_2024-05-21_installation-worship-hand-raised.jpg](photos/22_2024-05-21_installation-worship-hand-raised.jpg) | 2024-05-21 | Pastoral Installation Service for Pastor Andrew & Chelsea Coffield | worship | 1366×2048 | Installation service: congregation standing, hands raised. | [FB](https://www.facebook.com/photo.php?fbid=739161025045496&set=a.480199607608307&type=3) | 2027-05-21 |
| 23 | [23_2024-05-21_installation-preaching-fist-raised.jpg](photos/23_2024-05-21_installation-preaching-fist-raised.jpg) | 2024-05-21 | Pastoral Installation Service for Pastor Andrew & Chelsea Coffield | preaching | 2048×1366 | Installation service: guest preacher with microphone and fist raised in front of the pulpit. **Note:** Guest preacher at the installation, fist raised: the strongest 'preaching in action' image in the set. | [FB](https://www.facebook.com/photo.php?fbid=739161205045478&set=a.480199607608307&type=3) | 2027-05-21 |
| 24 | [24_2024-05-21_installation-praying-over-pastor.jpg](photos/24_2024-05-21_installation-praying-over-pastor.jpg) | 2024-05-21 | Pastoral Installation Service for Pastor Andrew & Chelsea Coffield | prayer | 1366×2048 | Installation service: Pastor Andrew and Chelsea Coffield being prayed over by ministers and congregation. **Note:** Meaningful image of the current pastors. | [FB](https://www.facebook.com/photo.php?fbid=739161041712161&set=a.480199607608307&type=3) | 2027-05-21 |
| 25 | [25_2024-05-21_installation-preaching.jpg](photos/25_2024-05-21_installation-preaching.jpg) | 2024-05-21 | Pastoral Installation Service for Pastor Andrew & Chelsea Coffield | preaching | 2048×1366 | Installation service: preacher at the pulpit, 'Pastoral Installation Service' on the screen. **Note:** Preacher at the installation with the service title on the screen; guest preacher. | [FB](https://www.facebook.com/photo.php?fbid=739161241712141&set=a.480199607608307&type=3) | 2027-05-21 |
| 26 | [26_2024-05-21_installation-guitar.jpg](photos/26_2024-05-21_installation-guitar.jpg) | 2024-05-21 | Pastoral Installation Service for Pastor Andrew & Chelsea Coffield | worship | 1366×2048 | Installation service: young guitarist and bassist playing in the worship band. | [FB](https://www.facebook.com/photo.php?fbid=739161125045486&set=a.480199607608307&type=3) | 2027-05-21 |
| 27 | [27_2024-05-21_installation-worship-band.jpg](photos/27_2024-05-21_installation-worship-band.jpg) | 2024-05-21 | Pastoral Installation Service for Pastor Andrew & Chelsea Coffield | worship | 1366×2048 | Installation service: woman in the foreground worshiping toward the band/singers. **Note:** Back of head. | [FB](https://www.facebook.com/photo.php?fbid=739160928378839&set=a.480199607608307&type=3) | 2027-05-21 |
| 28 | [28_2024-03-24_sanctuary-preaching-oh-the-blood.jpg](photos/28_2024-03-24_sanctuary-preaching-oh-the-blood.jpg) | 2024-03-24 | Sunday service | preaching | 1536×2048 | Preacher at the pulpit with 'Oh the Blood' on the screen, older tan-walled room. **Note:** Preacher is Rev. Greg Wilhelm, a guest (per the caption). | [FB](https://www.facebook.com/photo.php?fbid=705671088394490&set=a.480199607608307&type=3) | 2027-03-24 |
| 29 | [29_2024-03-09_sanctuary-preaching.jpg](photos/29_2024-03-09_sanctuary-preaching.jpg) | 2024-03-09 | Youth revival (opening night) | preaching | 1966×2048 | Preacher at the pulpit with the sermon series slide, wide shot of the stage and carpet, older room. **Note:** Guest youth-revival preacher. Caption: 1 received the Holy Ghost that night. | [FB](https://www.facebook.com/photo.php?fbid=697349619226637&set=a.480199607608307&type=3) | 2027-03-09 |

### Groups at a glance

- **Tent revival in the park, Jul 26 2026 (01–08).** The newest and only outdoor set: hands
  raised under the tent, preaching from the gazebo, altar prayer, kneeling on the steps. The preacher
  is a guest. Phone photos, portrait.
- **Current sanctuary, 2025–2026 (09–14).** Navy walls, current stage. 09 is the best "rows of
  chairs" shot. 10 is a sermon *graphic* (not usable as a site photo). 12 is a guest (Bro. Kyle
  Thayer), not Pastor Andrew. 13–14 are the May 2025 children's revival.
- **Events in the sanctuary, 2024 (15–16).** Christmas program; a full room at VBS.
- **Pastoral Installation, May 21 2024 (17–27).** A professional photographer's set and the most
  "lively Pentecostal worship" photos we have: hands raised all over the room, a singer with hand
  raised (17), the guest preacher with fist raised (23), ministers praying over Pastor Andrew and
  Chelsea (24), the band (26). Older tan-walled room. **19 is already on the home slider.** These
  age out of the site in **May 2027**.
- **Older-room preaching, Mar 2024 (28–29).** Guest preachers (Rev. Greg Wilhelm; youth revival).
  Age out in March 2027.

## Using one on the site

The home slider is `HOME_SLIDES` in `src/utils/pagePhotos.ts` (color-corrected copies in
`public/hero/home/`, made by `scripts/enhance-slide-photos.py`). To add one of these:

1. Copy it into `public/hero/` with the synced naming the photo-age check reads:
   `fb_<YYYYMMDD>_…jpg` (the date must be the photo's date, from this file's name).
2. Make a `.webp` alongside it, then run `python3 scripts/update-photo-faces.py` (the build's
   `check-faces.mjs` fails without face data).
3. Reference it from `pagePhotos.ts` with good alt text (name Pastor Andrew only when it is him;
   most preachers here are guests).
4. Follow docs/recipes.md → *Add a photo*, then build, push and check dev.rol.church.

Photos with no visible faces (01, 08, 27: backs of heads) break the "smiling faces" rule as a page
hero; use them only next to a photo with faces.
