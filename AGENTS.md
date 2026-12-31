# Bach Bench Site

Start with an issue. Make the change on a branch, run `npm run check`,
then open a pull request. That command builds, checks types, lints and
inspects the built pages. Merge after the checks pass. GitHub Actions deploys
the merge and checks its commit at bach.wlkr.si. Keep the historical asset
URLs available through the original custom-domain Worker.

The Site contains no Pieces, media, Workshop code or private run records.
Read the catalogue from the Vault. Never publish
attempt counts, opinions about Pieces or rankings of the music. Use the term
Piece. Show the recorded picture and sound at full quality.

Use the Prism design system at wlkr.si/prism. Read https://wlkr.si/prism.md before designing anything. The home page
is eight bars of cut glass that play the Piece. The gallery lists every Piece
by its detected notes. Pages follow the device between light and dark. The
player, the artwork and exported images stay dark. Take colours from
`src/styles/global.css` and give both values with `light-dark()`.

Keep the navigation minimal. Use quiet text buttons and restrained links.
Avoid pill buttons, underlined back links, and lines under section headings.
On Listen, the player is the exception: a round white play button carrying
the rainbow glow, icon buttons for the other controls, and a scrubber. Keep
every control at least 44 px and inside the first screen on phones.
Keep existing table row lines. Let light in at one place per page: the glass
on the home page, the beam at the playhead in the gallery, the glow under play
on Listen. Keep Anthropic, OpenAI, xAI and Google on one line in
chart exports. Place the lab legend inside the chart, highlight that lab's
models on hover or tap, and put the italic description in the footnote.
Correct a wrong lab name from the Vault in `src/lib/lab-identity.mjs` only. A
lab keeps its shape and colour there forever. Add a new lab at the end of the
list with a shape no other lab uses. Labs without a place share the grey dash,
and an unknown lab reads Unreported.
Sync, Complexity and Uniqueness on Analysis are the wlkr/ui Bar Chart and Chart
Legend. The files in `src/components/wlkr/` are copies: replace them from
https://ui.wlkr.si/r/bar-chart.json and never edit them. `src/lib/shared-bars.tsx`
connects them to the page, on Preact in place of React. Their exported images
are still drawn by `renderColumns` in `src/lib/charts.mjs`. The home page bars are
wlkr/ui Cut glass: `cut-glass-light.ts` there is a copy from
https://ui.wlkr.si/r/cut-glass.json, and `src/lib/glass-bars.ts` shapes the bars.
Keep PNG, SVG and copy-link actions under the WLKR.SI mark. Use Analysis as
the page name. Fix layout before adding explanatory copy.

Use builds, type checks, lint and narrow page integrity checks. Prove visible
changes on the real site. Keep automated test suites out of this repository.
