# Parallel Absurdity — Windows XP × Hallway 2001 Edition

A dependency-free static web app combining the full **Parallel Absurdity** quiz (`assets/quiz.txt` and `assets/results.txt`) with Hallway 2001's 104 procedural Bayer-dithered liminal corridors and a 20% transparent Windows XP Luna window.

## Files

- `index.html` — Window markup and canvas/CRT layers
- `styles.css` — Windows XP Luna chrome (`Segoe UI` titles, `Tahoma` body text, 20% transparency)
- `backgrounds.js` — 104 procedural Bayer-dithered pixel-art corridors with smooth Blue / Yellow / Green mood tinting
- `parser.js` — Original parser for `assets/quiz.txt` and `assets/results.txt`
- `app.js` — Quiz logic, previous-choice marking (`localStorage`), permanent Wander & Drift, and draggable/minimizable/maximizable XP window
- `assets/quiz.txt` & `assets/results.txt` — Original quiz questions and results

## Running Locally

Because `app.js` fetches `assets/quiz.txt` and `assets/results.txt` via ES modules, serve the folder over HTTP:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`. It also deploys directly to GitHub Pages with no build step.
