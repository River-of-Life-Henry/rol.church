# First-time visitors: how people find, check out and decide to visit a church

Research for the Dec 2026 conversion pass on dev.rol.church (what changed is
listed at the bottom). Not deployed (docs/ never is).

## What the research says

**How people find a church**
- Most start with a search: "churches near me" is searched about 1.5 million
  times a month in the US (Google Keyword Planner, via Influence Magazine).
  Google ranks local results by relevance, distance and prominence, and
  reviews are a big part of prominence (Reachright; Baptist Press).
- Young adults research online far more: 59% of adults under 30 used online
  searches when looking for a new congregation vs 12% of those 65 and older (Pew
  Research, 2016; most likely of people who had looked for one, not of all adults).
- Consultants who "secret shop" churches see the same order again and again:
  social media first, then the mobile site, then the full website
  (Greg Atkinson, via Carey Nieuwhof). **The phone view matters most.**
- A personal invitation still beats everything: 51–55% of unchurched adults
  would respond to an invitation from family or a friend, vs 18–29% for ads,
  videos and postcards (Lifeway Research, 2016). The site's job is to make the
  invitation easy to follow up on (short links, previews, a clear next step).

**What they look at before coming**
1. **Service times and location**, checked and double-checked; they should be
   in the header, the footer and the home page banner (Breeze; Tithely).
2. **Parking and which door to use**: "where do I park, where do I go in" is
   the most common anxiety; a guest parking note or photo of the entrance
   helps (CPH; First Baptist DC; Houston's First).
3. **What happens and how long**: service length, the order of a Sunday,
   worship style, and whether they'll be singled out (ChurchTrac; Patheos).
4. **What to wear.**
5. **Kids**: what's offered by age, how check-in works and how kids are kept
   safe. Visiting families who see safety lapses often don't come back
   (ChurchTrac; Children's Ministry; Subsplash).
6. **Who's preaching**: the pastor's face and words; staff photos and a
   "new here" page are what unchurched visitors look for (Atkinson).
7. **Real people**: real photos of the congregation, current and smiling, not
   stock (secret shopper reports; Faith Perceptions).
8. **What others say**: reviews (Google Business Profile, Facebook).
9. **A preview**: watching a service online first lowers the risk of the visit.
10. **Accessibility**: step-free entrance, accessible restroom and parking.
11. **What the church believes**: the most helpful content (67%) for church
    switchers who first met their church through its website (Lifeway, 2023; see
    [conversion.md](conversion.md)). We have no beliefs page, by David's choice.

**What gets them to actually show up**
- Removing uncertainty: "the obstacle of uncertainty" is the main barrier
  (ChurchTrac; Medium/Gospel-Powered Stories). Every unanswered question is a
  reason to stay home.
- A single, repeated next step: "Plan Your Visit", reachable from every page.
- A personal welcome promised in advance ("tell us you're coming and we'll
  watch for you"), which also gives the church a name to follow up with.
- Feeling welcomed on the first visit is what brings them back: 52% of
  seekers kept attending because they felt welcomed on their first visit
  (Barna, via United Methodist Communications).

## How dev.rol.church answers each one

| Question guests have | Where the site answers it |
|---|---|
| When? | Footer on every page; home ServiceInfoBar; Plan Your Visit cards; VisitInvite line in every footer |
| Where, parking, which door | Directions (building photo, map, parking note); Plan Your Visit cards; FirstSunday steps 1–2 |
| What happens, how long | FirstSunday (home + Plan Your Visit); What to Expect cards; FAQ |
| What to wear | What to Expect; FAQ |
| Kids | Plan Your Visit kids section; FirstSunday; Kids group page |
| Kids' safety, nursery, accessibility, where to go, giving | Plan Your Visit "Good to Know" (config/visit.ts VISIT_FACTS): **answered by David 2026-12-21** |
| Who's preaching | PastorWelcome (home, Plan Your Visit, About); /about/pastor |
| Real people | Photos in every page body (PhotoPair), hero sliders |
| What others say | Home reviews (five stars) |
| Preview online | /live (link in PastorWelcome and the FAQ) |
| Next step | Gold "Plan a Visit" button in the header on every page; VisitInvite in every footer; short links /visit, /new, /im-new |

## Sources

- [Pew Research: Choosing a new church or house of worship (2016)](https://www.pewresearch.org/religion/2016/08/23/choosing-a-new-church-or-house-of-worship/)
- [Lifeway Research: unchurched will talk about faith (2016)](https://news.lifeway.com/2016/06/28/research-unchurched-will-talk-about-faith-not-interested-in-going-to-church/)
- [Lifeway Research: two-thirds of churchgoers have invited someone (2018)](https://news.lifeway.com/2018/07/12/two-thirds-of-churchgoers-have-invited-someone-to-church/)
- [Barna: Making Space for Church Visitors](https://www.barna.com/research/church-space-visitors/)
- [United Methodist Communications 2019 report (Barna seeker data)](https://issuu.com/umcom/docs/umcom_annualreport_2019/s/11181837)
- [ChurchTrac: The perfect church Plan Your Visit page](https://www.churchtrac.com/blog/the-perfect-church-plan-your-visit-page)
- [Breeze: What most guests look for on your church website](https://www.breezechms.com/blog/what-most-guests-look-for-on-your-church-website)
- [CPH: Questions every church website should answer](https://music.cph.org/blog/questions-every-church-website-should-answer)
- [Patheos: Church-shopping 101](https://www.patheos.com/blogs/irreverin/?p=5642)
- [Medium: Using your church website to combat the obstacle of uncertainty](https://medium.com/gospel-powered-stories/using-your-church-website-to-combat-the-obstacle-of-uncertainty-fe1766b4cf73)
- [Influence Magazine: Hospitality at the search bar](https://influencemagazine.com/en/Practice/Hospitality-at-the-Search-Bar)
- [Reachright: Google reviews for churches](https://reachrightstudios.com/blog/google-reviews-for-churches/)
- [Carey Nieuwhof podcast 132 (Greg Atkinson, secret shopper)](https://careynieuwhof.com/episode132/)
- [Children's Ministry: check-in and out](https://childrensministry.com/check-in-and-out/)
- [Subsplash: kids church check-in](https://subsplash.com/blog/kids-church-check-in)
- [First Baptist DC FAQ](https://www.firstbaptistdc.org/frequently-asked-questions)
- [Houston's First: common questions](https://houstonsfirst.org/the-loop/about/common-questions)

Caveat: most "what to put on the page" advice comes from church-software
vendors and consultants, not controlled studies; the survey numbers (Pew,
Lifeway, Barna) are about behavior in general, not about websites.
