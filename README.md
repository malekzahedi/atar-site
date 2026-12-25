# atarrobotics.com

The website of Atar. Plain HTML, CSS and JavaScript: nothing to install, nothing to build.

- `index.html`, `faq.html`, `404.html`: the pages
- `assets/`: styles (including `css/print.css`), scripts, pictures, films, and the live product screens
- `atar-pilot-overview.pdf`: the two pages behind "Download pilot overview", printed from `_tools/pilot/pilot.html`
- `DESIGN.md`: the design, its rules, and how to work on it. `kit.html`: every part, live
- `_tools/`: preview server, screenshots, speed test, fallback checks (`robust.mjs`), and the packers for pictures and films (list in `DESIGN.md`)

Preview: `node _tools/serve.mjs`, then open http://127.0.0.1:4180/

What is on the branch `main` is the live site (GitHub Pages, address in `CNAME`). Work on a branch, look at it, then merge.
