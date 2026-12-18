# Part 1 – Written Questions

**Candidate:** Tuấn
**Position:** Fullstack Engineer – MOVIQ CONNECT

---

## 1. Describe a time the requirements were unclear. What did you do?

Our leadership wanted a dashboard showing whether staff productivity had improved in the six months after the team adopted AI tools (Claude Code), but nobody could say which metrics mattered or how to calculate them, and I had three days to deliver. Instead of inventing formulas, I started from the KPI framework another internal business unit already used, which gave me three metrics: tasks completed per month, task complexity score, and average completion time per complexity level. I chose internal metrics on purpose, because leadership would accept numbers they already trusted far more readily than a formula borrowed from another company. I also tracked token usage per task relative to its complexity, so we could see who might benefit from extra AI training. Before writing any real code, I built a quick static HTML report with sample data and showed it to the directors. That check paid off: they didn't want three metrics, they wanted one number saying "productivity is up or down by X%", so I combined the three into a single composite index for the whole unit before building the real data pipeline and app, instead of reworking a finished dashboard.

## 2. Tell us about a time AI-generated code was wrong or risky. How did you catch it and what did you do?

On a network monitoring project, I was extending Checkmk with features the platform didn't offer, using only its official APIs and extension points. The AI kept generating code against old Checkmk APIs and methods that were deprecated or no longer worked on the latest version, and it did so with full confidence. I caught it because the output didn't behave as expected when run against our real Checkmk instance, and when I checked, the calls didn't match the current version. Asking the AI to search the web first didn't solve it, partly because some APIs belong to Checkmk's paid edition and aren't publicly documented. So I downloaded the OpenAPI spec for the latest version and made the AI work strictly from it, and for anything missing from the spec I asked Checkmk directly and had them write it up, so I could give the AI that document as the source of truth. My rule since then: when AI works with a third-party platform, pin the version, hand it the official spec, and don't trust an API call I can't find in the docs.

## 3. What is the fastest you have shipped something real? What did you choose to skip or defer to get there?

The Claude Monitor dashboard from my first answer: three days from a vague request to a working tool, and it's still used for monthly staff productivity reports. I built it as a plain Go + React monolith in a monorepo and focused only on the core loop: collect, store, calculate, report. I skipped anything leadership didn't need on day one: regular users only view data, so there's no editing UI, admin actions exist as API endpoints with no frontend, and there's no export. I also deferred database performance work such as partitioning or pre-computed aggregates, because it's an internal tool and a slightly slow load was acceptable, and I kept error handling minimal by treating our single data source as trusted. There was no documentation and no CI/CD. What I didn't cut was SSO and the role-based access tree, because showing an employee someone else's data would be a real problem, not a rough edge.

## 4. How do you keep quality high when AI makes it easy to produce a lot of code quickly?

I decide the structure and the AI writes inside it: I organise code by feature rather than by layer so each change stays contained in one folder, and I keep shared utils minimal, accepting some duplication rather than letting the AI merge look-alike code into helpers that couple unrelated features. Every piece of work is spec-first: we discuss options, I choose the solution, write the spec, break it into tasks, then write failing tests before any implementation (TDD). I verify behaviour by calling the API or using the UI myself, review code selectively on the tasks that are risky or important, then have a second agent check the result against the spec and look for a simpler implementation that still passes the tests. When the AI repeats a mistake, I turn the rule into a linter, test or hook instead of a CLAUDE.md reminder, because a prompt is followed probabilistically rather than enforced, and it can get diluted in a long context, misread when vague, or overridden by conflicting instructions. What I always check by hand is security, authorization and anything that could cause a race condition, and I don't merge code I couldn't explain at a high level, including where it might break.

---

## Links & Work I'm Proud Of

- **GitHub:** https://github.com/tuantha8203
- **This assessment (Seats app):** _TODO – repo link_

### Company work (not public)

- **Claude Monitor** – An internal dashboard that measures staff productivity before and after the team adopted AI (Claude Code). I owned it end to end in three days: defined the metrics with leadership, built data collection from Claude Code usage data plus a script on employees' machines, and shipped a Go + React app with SSO and hierarchical access (employee → team lead → department manager → directors). It is still used for monthly productivity reports.
- **Network monitoring (FPT Telecom)** – Monitoring for FPT Telecom's entire infrastructure, built on Checkmk. Checkmk didn't cover all our needs, so my role was to build custom features on top of it using only the APIs and extension tools the platform supports.
