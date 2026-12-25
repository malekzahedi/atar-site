# Atar website: how it is designed and built

This page says how the brief was turned into a design, and how to keep it that way.
The same system, live, with every part to touch: `kit.html` (start the preview server first, see the end).

## The idea

**Look first.** Fashion returns are judged too late, in a warehouse, after the money is spent. Atar looks at the garment the moment it is handed over.
So the page is about looking: real garments, real parcels, the real product, and one sign for attention, the **look frame**: a rounded square that works like a magnifying glass. It never only marks a place, it shows it from close by, and what it has seen stays as a photo in the record.
It starts in the dark (the problem, one hundred closed parcels), the look frame opens, and from there on it is daylight.

One crafted object carries each section. No section repeats the picture of another one.

| Section | Object | File |
|---|---|---|
| Hero | the garment on the table, checked in one quiet film | `scenes/hero.js` |
| Problem | one hundred parcels, one number: 100, 1, 0, 4. The last four step out large, each with a fault one can name: hole, coffee ring, pulled thread, make-up | `scenes/problem.js`, `scenes/sprites.js` |
| Conflict | two speech bubbles, each with its own icon and name, “Your customer” and “Your warehouse” | `index.html`, `scenes/problem.js` |
| Market | a knitted square of 100 stitches, a paper calendar crossed out in red yarn, a scarf | `scenes/market.js` |
| Solution | one garment in one take: handed over, inspected, agreed, shipped together | `scenes/solution.js` |
| Staffed or self-service | two pictures with two weights: the parcel shop’s counter, which can start now, takes seven columns, the station (concept, marked “In development”) five | HTML and CSS only |
| Benefits | customer satisfaction with the customer's phone takes the first full row, the saving with the coin the second. Then come the two piles (48 A, 2 Not A) and the retailer's window | `scenes/gain.js` |
| How it works | the counter app, playing by itself; a thread is sewn down the list of steps. Phones show the bare screens at nearly real size (`form: 'mini'`) | `scenes/how.js`, `player.js` |
| Integration | three tags on one red thread | `scenes/join.js` |
| Team | small portraits, with “The founders’ track record at Ganje.net” above the figures | `index.html`, `site.css` |
| Questions, closing, footer | words only. The invitation is the last picture of the page, as large as the window allows; under it a red seam is sewn while the footer comes up | `site.css` |

The customer's phone says “This is how you handed it in.” A tick marks the line “The shop has the same record”.

## Rules

1. Show the thing. A picture that does not explain goes out.
2. Two signals only. Green `#12805C` means good to go. Thread red `#D4401F` means look here. Nothing else has a colour.
3. Say it once. One headline, one sentence, one number. No labels above headlines, no filler, sentence case everywhere.
4. Move with a reason. Only what really becomes something else may turn into it. Nothing overshoots, pulses, glows or loops for decoration.
5. One main action: "Book a discovery call".
6. Truth. Nothing on a screen that the product cannot do. Every number has its source next to it. In Market the retailer is named only in the source link.

## Tokens

All of them are in `assets/css/ds.css`. Only drawn things (the parcel label, the thread, a stitch) carry colours of their own, next to the code that draws them.

- Ground: day `#F1F3F2`, white, line `#D8DEDB`. Dark ground: deep `#0B241B`, chalk `#F3F6F4` for text.
- Ink `#0F1A15`, quiet ink `#4A5650` (6.9 : 1), faint ink `#616B66` (still 4.9 : 1 on day). Brand and main button: forest `#10382B`.
- Type: Instrument Sans, one variable file of 30 KB. Weight 600 for headlines, 400 for text. The narrow width only for what is printed on a tag: codes, sizes, grades.
  Text 17 px, up to 20 px in very wide windows, small print 15 px, never smaller. All sizes are in `rem`, so the page follows a visitor's own text size.
- One measure: every section starts at the same edge (`--edge`), nothing is laid out wider than 1800 px, however big the screen. Twelve columns, 24 px apart. From Team to the end everything hangs on the line where column 6 begins: the track record, the questions, the closing button, the links.
- Type changes its size with its job: in the Solution the first and the last statement are as large as the garment’s headline deserves (5 vw), the two in between smaller, because the evidence photos stand above them.
- Large letters and numbers stand close, but never touch (`letter-spacing` −.038 em for the headline, −.02 to −.036 em for numbers). Check new ones enlarged.
- Corners: concentric. The inner radius is the outer radius minus the gap. Browsers that can draw continuous corners do.
- Grades are **A** and **Not A**.

## Motion

- `settle` (critically damped, 340 ms, 560 ms for a change of form) for panels, cards and words. `glide` (even start and stop) for the camera and the look frame.
- The long scenes are pure functions of the scroll position (`scroll.js`): the same position always shows the same picture, backwards works, nothing snaps, nothing takes over the wheel. Each step rests for at least one flick.
- Words that take turns in one place change by time, not by scroll (`turns()` in `motion.js`): the old line goes, then the new one comes. So nobody ever stops at half-faded words.
- One clock (`motion.js`) for the whole page. It only runs while something on screen moves.
- Reduced motion: only the resting pictures, dissolving into each other. The app plays only when asked.
- The whole calendar fits on every screen. `page()` in `scenes/market.js` draws it on `canvas[data-chart="days"]`, with twelve red yarn crosses and four single stitches for 12–16 days saved.
- Words never lie on a garment. On phones the garment leaves the place first, then the words come.
- The words stay readable if a script or picture fails. `plain()` in `motion.js` restores plain text where a scene needs it, and the `run` guard keeps one scene's error from stopping the others. Problem, Solution and How it works have 10 seconds to get ready.
- Very low windows (a page zoomed to 400 %) and very large text: no pinned scene, the same words stand one below the other.
- Whatever moves by itself has a pause button or stops after one round.
- The navigation makes room while a product is being shown (Benefits, How it works): it leaves after 32 px of scrolling down and is back after 14 px upwards, after every jump and for the keyboard. At the closing it leaves the large button alone (`.nav.rest`).

## Phones and tablets

- The first screen says everything at once: headline in one line, the explanation, both buttons, then the sweater. While that main button is visible, the one in the navigation waits (`.nav.calm`), so there is one main action at a time.
- Phones get their own arrangement, not a smaller one: the caption stands above the product, the garment fills the room between navigation and words, the words about the two piles stand beside the tall one, small pictures are loaded.
- The navigation keeps the logo and the main button. The plate grows to show the menu links. The links stand open in the header after 4 seconds if the menu script is still missing, and at once with scripting off.
- The counter app has three forms (`assets/product/app.js`): `tab` for a real tablet (also the films), `mid` with larger text for the window on this page, `pho` for a telephone.
- Every scene keeps its final height before it is loaded (the reserved heights in `site.css`), so nothing moves under a finger, and a link into the page lands where it should. Safari does not correct such jumps by itself.

## For everybody

Checked with keyboard, screen reader tree, 400 % zoom, large text, forced colours, reduced motion and Safari's engine.
Words in the scroll scenes fade by opacity only, so a screen reader always finds all of them. Pictures of the product carry one description and are not controls.
Text contrast is at least 4.5 : 1. Touch targets are at least 44 px. On phones the six steps of How it works are a bar of six parts above the product, and a finger can also push the product to the next step.
On paper the words run in order, with still pictures in place of moving scenes (`assets/css/print.css`).

## Speed

- No framework, no library, no request to anyone else, no cookies, so no cookie banner.
- First visit: page, styles, script and font are about 55 KB. Scenes load when they come near, pictures in the order they are needed, phones get smaller ones.
- Budget: first full picture under 1 s on a slow phone connection, no layout shift, no late picture while scrolling. Check with `node _tools/perf.mjs`.

## Pictures

Rendered in the film project, so films and site show the same garment and light:
soft north light from the upper left, ground day or deep green, camera from above or at counter height.
`_tools/pack_*.py` turn the renders into the small files in `assets/img`.

Sharp where the eye rests: a sharp laptop screen shows the garment on up to 2400 pixels. The 150 pictures of the walkthrough are 1400 px wide, which nobody notices while they move.
Where the scene rests, the same picture lies on top once more in 2400 px (`walk/x`). Phones do the same with 800 and 1400 px.

| Tool | Makes |
|---|---|
| `pack_still.py` | one picture as AVIF in two widths, WebP for old browsers |
| `pack_walk.py` | the 150 pictures of the walkthrough, large and small, and the five resting ones once more for sharp screens |
| `pack_box.py` | the parcels and the eight folded garments of the problem scene (`folded,inside` as second word: only these sheets) |
| `pack_faults.py` | the four garments that need work: coffee ring, hole, pulled thread, make-up |
| `pack_flat.py` | the oat sweater of the product screens, front, back and close-ups, from the large picture of the same garment |
| `pack_knit.py` | the knitted chart, cut into rows and stitches, and the scarf |
| `pack_days.py` | the calendar and yarn cut-outs from `base.png`, `one.png`, `two.png` and `cal.json`, as `days` and `days-s` in `assets/img` (AVIF, WebP and JSON for each) |
| `pack_products.py` | the garments of the product screens, all in the same place of their square |
| `pack_video.py` | a film as AV1, HEVC and H.264. The ground keeps the exact colour of the page |
| `pilot/` | the pilot overview: `pictures.py` cuts its pictures out of the renders, `make.mjs` prints `pilot.html` as `atar-pilot-overview.pdf` |

The product windows (`assets/product`) are real, live components, not pictures. The films use the very same files.

## Working on it

```
node _tools/serve.mjs            preview at http://127.0.0.1:4180/
node _tools/shot.mjs ...         pictures at any size and position (usage in the file)
node _tools/strip.mjs ...        contact sheet of a scroll scene
node _tools/perf.mjs             loading and scrolling speed
node _tools/robust.mjs           checks for no script, stalled scenes, broken films and other failures
```

Nothing to install and nothing to build: what is in the folder is what is published.
`main` is the live site (GitHub Pages, address in `CNAME`), so work on a branch and look at it before merging.
`_config.yml` keeps this file and the kit off the public site. Folders that start with `_` are not published either.

**The inquiry form** appears by itself in the call dialog as soon as `data-inquiry-endpoint` on `<section id="talk">` in `index.html` holds the address of the Google script
(`integrations/google/README.md`). Until then the dialog offers a ready email.
