# Church websites: turning visitors into next steps

Research for the Dec 2026 "register interest" pass (2026-12-27), and what it
changed. Companion to [first-time-visitors.md](first-time-visitors.md).

## The honest answer first

**Nobody has shown which church website converts best.** No independent
conversion rate for a church "Plan a Visit" page turned up; the few numbers are
self-reported on vendors' sites (e.g.
[North Raleigh UMC](https://textinchurch.com/blog-posts/north-raleigh-umc-plan-a-visit-success)).
Big churches' pages show what is common, not what works best. Don't quote "85%
return if contacted within 24 hours": no study was found behind it.

## What has support

| Finding | How strong | Source |
|---|---|---|
| Beliefs (67%), location (66%) and worship times (64%) were the most helpful content, among the 15% of church switchers first introduced to their church by its website | Survey, 2023 | [Lifeway](https://news.lifeway.com/2023/11/09/church-switchers-identify-factors-behind-their-decision-expect-a-lot-from-new-congregation/) |
| A vague button gets taps but misleads; name the action | Small usability studies | [NN/g](https://nngroup.com/articles/get-started/) |
| Say what happens next, and when | Government design standard | [GOV.UK](https://design-system.service.gov.uk/patterns/confirmation-pages/) |
| People look most at the top of a page; put the main step there and repeat it | Eye tracking, desktop, 2018 | [NN/g](https://www.nngroup.com/articles/scrolling-and-attention/) |
| Reminders raise attendance | Healthcare trials, not churches | [BMJ Open](https://pmc.ncbi.nlm.nih.gov/articles/PMC5093388/) |
| In-app browsers (Facebook, Instagram) can break pop-ups and new tabs | Developer reports | [Esch-Laurent](https://blog.master.dev/the-pitfalls-of-in-app-browsers/) |

No measured effect was found for a pastor's welcome, testimonials beside a
button, or sticky buttons (vendor case studies only).

**Classes that aren't always running:** churches ask for interest and say the
rhythm: [New Life Presbyterian](https://www.newlifepca.org/membership) (fall and
spring, "Interest Form"), [NewSpring](https://newspring.cc/classes) (interest form).
Churches that say "start any Sunday" run the class continuously; we don't.

**After the form** (the church's part, not the site's): fast, personal replies very
likely help, but the numbers come from sales calls, not churches. In one study only 24%
of 504 first-time guests who left contact details heard back within 30 days
([Lewis Center](https://www.churchleadership.com/leading-ideas/3-key-components-of-effective-visitor-follow-up/)),
so replying to everyone already stands out. Half of church switchers took two or three
visits to decide (Lifeway, 2023): invite people back, not only once.

**Baptism pages elsewhere:** borrow the practical reassurance (steps, what to wear, someone
will contact you), not the doctrine. Several large churches teach baptism as only a symbol.

## What changed on the site

| Change | Why |
|---|---|
| Each page has its own interest button, twice: under the intro and at the end (see Button wording) | Early main step; says what the tap gets you |
| Three "what happens next" steps (`config/interest.ts`) | Say what happens next; nobody expects to start this Sunday |
| "We try to reply within 48 hours" in the middle step (`REPLY_TIME`; the church's goal, from David) | Say when, not only what |
| Form pop-up: "Form not loading? Open it here", and Back closes the pop-up | Facebook visitors on phones |
| Reviews open in place instead of linking to the reviewer's Google profile | Our own Clarity data: a visitor tapped one and left the site for 48 seconds |

Known limit: after someone moves through pages inside the form and closes the pop-up, Back
steps through those form pages first (3 taps to leave the page in testing).

**Test on real phones before going live:** open the dev link from a Facebook message on an
iPhone and an Android phone, then open, fill, submit and close each form. Our checks ran in
desktop Chrome with a stand-in form page.

## Button wording (2026-12-28)

"Register Interest" was replaced because "Register" sounds like enrolling, and one label hid three
different next steps. David's rule: interest and "talk to us about it", not "sign up, do it today".

| Page | Button | Why |
|---|---|---|
| Foundations | **Ask About the Next Class** | No date is set, so ask about it, don't join it |
| Baptism | **Let's Talk About Baptism** | The next step is a conversation; fits "ready" and "still have questions" |
| Volunteer | **I'm Interested in Serving** | Close to [Life.Church](https://www.life.church/serve/)'s "I'm interested in serving." |

**How strong is this?** A reasoned choice, not a proven winner. No test of "Register Interest", or of
any church's interest button, was found. What supports it: labels that name the action
([NN/g](https://nngroup.com/articles/get-started/)) and vendor tests where specific beat generic
([CXL](https://cxl.com/blog/ab-testing-forms/)). The much-quoted "+90% for *my* instead of *your*"
counted clicks on one free-trial page ([ClickZ](https://clickz.com/me-vs-you-how-pronouns-affect-click-conversion-rates/32596/)),
so it isn't a reason by itself.

## Not done, and why

- **Beliefs page:** David decided against one, and confirmed it on 2026-12-27 after seeing the survey above.
- **A/B tests:** traffic is far too small (about 50 visits in the last month). Count form
  submissions and first-time guests instead, and watch a few people use the site on their phones.
- **Shorter forms:** the Volunteer form is long for "I'm interested". Forms are edited in Planning
  Center and are shared with the live site.
