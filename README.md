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

## Run
No build step. Open `index.html`, or serve the folder:

```bash
npx serve .        # or: python3 -m http.server
```

## Deploy
GitHub Pages: Settings → Pages → Deploy from branch → `main` / root.

## Swap in real content
Edit `projects.js`. To use real video instead of the shader, replace the `<canvas id="stage">` with a `<video>` per project and swap `src` in `go()`.
