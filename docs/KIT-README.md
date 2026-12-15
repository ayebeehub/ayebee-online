# ayebee-online-kit

Updated 24 Nov 2026. **ITGuy: the site is live; apply `UPDATE-2026-11-24.md`.** New setup: `ITGUY-HANDOFF.md`.

| Folder | Item | State |
|---|---|---|
| `registry.json` | Every thing, box set and site setting | Done; 10 numbered things, 5 box sets |
| `02-seo-routing/` | JSON-LD, robots, sitemaps, llms.txt, Traefik routing, 301 map, the static container (nginx serves the shelf, the Lessons home and every lesson) | Done |
| `03-site/` | The Astro site, Lessons home, `bar.js`, contact/waitlist API | Done |
| `04-lessons/` | Shipping lessons: `PLAYBOOK.md` (the procedure), `PASSPORT.md`, and the scripts it uses (house-style, draft-passport, prepare-lesson, preview-shots, approval-packet, ghost-draft) | Done |
| `05-base-path/` | Per-app base-path checklist + `verify.sh` | Done; fill the table as each app moves |
| `08-launch/` | `RUNBOOK.md` (launch), `adopt-live-lessons.sh` (the four lessons already live), `move-lesson.sh` (Rent a GPU, ImaGen), `cutover.sh` (switch on a 301), `ship-lesson.sh` (every new lesson) | Done |

Lessons live at `/docker/ayebee-lessons/<folder>/` on the VPS, one folder each, no per-lesson container.
