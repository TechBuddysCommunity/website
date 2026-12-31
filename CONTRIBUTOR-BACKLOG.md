# Tech Buddys — contributor issue briefs (draft)

These are **proposals, not GitHub issues or assignments**. The nine pages and shared foundation can be developed in separate feature branches after community review. Discuss scope first, keep changes small, open reviewed PRs, and never publish private details. The public website repository's main branch still contains the temporary coming-soon page (checked 30 December 2026). No new framework, community governance or licensing decision is implied.

## Page workstreams

| Page | Suggested team | Independently executable brief | Acceptance criteria |
|---|---|---|---|
| Home | Design + Community | Entry-point editorial content plus next Space, a real archive highlight and website project. | Retain original mosaic and headline. Next date/link visibly unconfirmed until verified. Past 2026 highlight and working project links; no invented archive. |
| About | Documentation + Community | Verify origin story, values and account of growth; clarify community ownership and draft governance. | Distinguish memories from verified records; point to draft charter; avoid invented titles, dates and members. |
| Spaces | Community + Engineering | Prepare a small data model for confirmed scheduled conversations and verified archive entries; clear participation guidance. | Schedule metadata has explicit confirmed/unconfirmed states with GMT. No fake audio/replays/hosts. All entry links and topic draft keyboard-accessible. |
| Events | Community + Design | Build accessible calendar/list and gathering proposal process. | Distinguish proposals from confirmed events. Date/place/time/access details verified before displaying. No empty calendar masquerading as schedule. |
| Projects | Engineering + Documentation | Maintain project status and contribution options using verified repository data. | Links reach repositories, issues, reviewed PRs; label proposals separately; include non-coding tasks; clear last-checked date and stage. |
| Resources | Documentation + Design | Organize useful learning references by goal and experience level. | Verify direct resource URLs and attribution; accessible categories and reading order, useful descriptions; no paid-only assumption. |
| Journal | Documentation + Community | Define article structure and editorial review, source attribution, topics and dates. | Publish only approved/verified content. Distinguish drafts, author attribution, and live articles; no dummy posts or metrics. |
| Community | Community + Design | Make first-time listening, questions, meetups and contributions easy to understand and navigate. | No mandatory signup or speech; routes for engineers/designers/writers/testers; draft charter link; accessible touch controls. |
| Contact | Community + Engineering | Clarify appropriate channels for feedback, proposals and sensitive matters. | Only verified public addresses/handles; warn before a public GitHub proposal; no unverified form delivery or personal data leakage. |

## Shared foundation (cross-page)

| Proposed issue | Suggested teams | Acceptance criteria |
|---|---|---|
| Offline mode and local drafts | Engineering + Design | Offline status and saved content timestamp shown honestly. All nine pages reachable after caching; user can recover explicitly saved drafts after reload. No silent/automatic submission on reconnect, since GitHub review is required. Warn drafts are local to the device; clear action supported. |
| Installable PWA | Engineering + Design | Valid manifest, approved icons and correct scope; install instructions only when supported; standalone navigation; safe offline/online fallback; no private data in cache. |
| Weave / Ghana design-system review | Design + Documentation | Record references, accessibility requirements, variant states and tokens; distinguish provisional Tech Buddys components from official GGDS; use upstream assets only under their actual licences. Avoid generic boilerplate and premature framework selection. |
| Mobile and browser QA | Engineering + Design | Verify 320/360/390/430px, wider desktop, no horizontal overflow; keyboard/focus/skip links, form errors and reduced motion; Chromium, Firefox and WebKit where available. Test offline reload, reconnect and draft recovery rather than claiming coverage without evidence. Record measured size and loading timings. |
| Release and community review | Engineering + Community | Feature branch + reviewed PR; preserve existing branch protections and CI. Maintain original approved coming-soon release until new site scope, governance and release are reviewed. Include before/after screenshots and exact test evidence. No paid services or bypass of branch protection. |

Verified starting points: [website repo](https://github.com/TechBuddysCommunity/website), [website PR #1](https://github.com/TechBuddysCommunity/website/pull/1) (smoke checks), [website PR #2](https://github.com/TechBuddysCommunity/website/pull/2) (logo assembly/tagline), [community repo](https://github.com/TechBuddysCommunity/community), [draft charter](https://github.com/TechBuddysCommunity/community/blob/main/CHARTER.md). Both existing PRs were open and no open non-PR issues were found in either repository when checked. Do not invent issue numbers or duplicate existing work.
