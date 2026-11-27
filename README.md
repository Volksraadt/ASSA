# RUPA® — production studio site (design study)

A from-scratch recreation of the *layout and interaction feel* of an award-winning production-company website: full-bleed reel, small logo + tagline top-left, text nav top-right, project title bottom-left and a bracketed filmstrip of projects along the bottom.

All names, copy, projects and visuals are **original placeholders**. "RUPA®" and its clients are fictional, and no footage, logos or assets from the reference site are used. The "footage" is a procedural WebGL shader (6 scenes, one palette per project), so the repo has no media files.

## Features
- Intro loader (counter + bar) with a clip-path reveal
- Full-bleed procedural "video" with a noisy wipe + light-leak cut between projects, mouse parallax, grain, scanline flicker
- Filmstrip with bracket corners, hover-to-preview, click/focus to select, autoplay progress bar (pauses on hover), wheel → horizontal scroll
- Text-scramble title changes, live timecode, keyboard ← / → and Esc
- Full-screen panels: WORK index (hover image follows cursor), ABOUT, LORE, CONTACT
- Custom blend-mode cursor with context labels (NEXT / PLAY / OPEN)
- Responsive, respects `prefers-reduced-motion`

## Pages
| Page | Layout & signature elements |
|---|---|
| `index.html` | Full-bleed reel, bracketed filmstrip, autoplay, loader |
| `work.html` | Asymmetric 12-col grid ↔ list view toggle, category filter chips with counts, cursor-following preview in list view |
| `project.html?p=<slug>` | Live shader hero + meta bar, sticky credits column, scroll-pinned horizontal stills gallery, "next project" hover-fill |
| `about.html` | Scroll-lit word-by-word statement, outline/solid marquee, animated counters, services accordion, crew grid |
| `lore.html` | Sticky scrambling year + crossfading frame, chapter timeline, read progress bar, house rules with rotating stamp |
| `contact.html` | Sticky "Say hi" + analog/digital city clocks, 4-step brief builder (chips, budget slider, floating-label fields) that opens a pre-filled email |
| `showreel.html` | Cinema player: letterbox bars, play/pause, draggable scrubber with chapter marks + hover frame preview, chapter cards with progress, keyboard (space / ← →) |
| `directors.html` | Roster of huge outlined names; hovering fills the name and swaps the full-page shader background, sticky bio card |
| `album.html` | Photo album: film-roll filter tabs, polaroid masonry, lightbox with arrows, thumbnails strip, keyboard + swipe |
| `journal.html` | Editorial masthead, featured story, category chips, article rows that open a slide-in reading drawer, newsletter form |
| `careers.html` | Staggered hero, open-roles table, 3D flip perk cards, scroll-filled hiring timeline |

A **MENU** button (every page) opens a full-screen index of all 10 pages.

Hover signatures (`hover.css` / `hover.js`), one per page:
home = filmstrip dock-swell + RGB glitch · work = 3D tilt with glare + rolling-letter titles · project = colour spotlight on grayscale stills + scrambling credits · about = liquid SVG-displacement portraits + inverting service rows · lore = wave headings + rules that turn into outline tickers · contact = magnetic buttons + bouncing email letters · showreel = scrubber frame preview + letterboxed chapter zoom · directors = text fill wipe + background swap · album = polaroid lift with tape, others dim · journal = row thumbnail expands + arrow turns · careers = skewed palette wipe on roles + 3D perk flip · menu = skew slide with bullet.

Shared: `site.js` (header, footer, cursor, text scramble, curtain page transitions, scroll reveals), `gl.js` (shader renderer), `pages.css` / `pages.js` (subpages).

## Run
No build step. Open `index.html`, or serve the folder:

```bash
npx serve .        # or: python3 -m http.server
```

## Deploy
GitHub Pages: Settings → Pages → Deploy from branch → `main` / root.

## Swap in real content
Edit `projects.js`. To use real video instead of the shader, replace the `<canvas id="stage">` with a `<video>` per project and swap `src` in `go()`.
