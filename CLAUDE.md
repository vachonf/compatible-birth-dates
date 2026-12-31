# Compatible birth dates

Static web app: enter a date, time and place of birth, get partner birth dates that fit the rules in The Code Fairy's *Romantic Synastry Guide*. No build step and no dependencies.

- Live site: https://vachonf.github.io/compatible-birth-dates/ (GitHub Pages, serves `main`; a push updates it in a minute or two, and browsers may cache for 10 minutes)
- Local preview: `python3 -m http.server 8123 --bind 127.0.0.1`, or the `dates-compatibles` entry in `.claude/launch.json`

## Files

- `astro.js`: planet positions (JPL Keplerian elements, main Meeus terms for the Moon), rising sign, historical time zones. Checked against NASA Horizons for 1930–2010: at most 0.17° off.
- `regles.js`: rules, required criteria, points, day-by-day search. The rules come from the guide; the point values are this app's own.
- `app.js`: form, city search (Open-Meteo), year map, list, details.
- `version.py`: puts a fingerprint of `style.css` and each script in its address in `index.html` (`app.js?v=...`), so an updated page never runs with an older cached file. Run `python3 version.py` after any change to these files, and commit `index.html` with them.
- `favicon.svg` and `favicon.png`: tab icon, a light green heart on dark green. The PNG (96 px) is for browsers without SVG icons; regenerate it when the SVG changes.

## Decisions to keep

- The interface is in English. Don't use `<input type="date">` or native validation messages: they follow the device's language.
- White design with highlighter accents. A green redesign with a two-ring wheel was tried and reverted; it is in commit `cb310a2`.
- The form starts with May 30, 1980 and Montreal, QC. Time is left empty.
- "Adjust the search" is open by default. Saturn criterion: "Minimum trines and sextiles", 1, 2 or 3 (default 2), so more also counts. Moons "or sextile" is unticked by default.
- "Eliminate the following squares to Saturn" ticks Saturn, Jupiter, Mars and Venus by default; "Eliminate the following oppositions to Saturn" ticks Mars only. They replace "No Mars square or opposite Saturn" and "No other squares to Saturn". Sun, Moon and Mercury square Saturn, and every opposition to Saturn except Mars, cost no points, aren't listed under "The guide says avoid" and, for now, are left out of the positive and negative tally (decided with the guide's author).
- Points stay behind the scenes: they rank the dates but are never shown, because people compared scores and got discouraged. The count of positive and negative aspects stays visible.
- The orb starts at 8°. Keep the note that the guide's author uses 10°.
- Attraction ranking: Mars conjunct Venus (5 points); Mars-Mars and Venus-Venus conjunct or trine (4); their sextiles (2). Venus conjunct Moon also counts (2).
- The user's own birth date is left out of the results.
- Adults only, both for the user and for suggested dates.
- The guide's PDF belongs to its author: never commit it (`*.pdf` is ignored).
- Keep the footer credits (François Vachon, @vachonf on Instagram, and The Code Fairy).
- Commits use the GitHub noreply address. In a new clone, run:
  `git config user.email "2326654+vachonf@users.noreply.github.com"`

## Checks

- `node --check` on each script.
- `python3 version.py --check` before each commit: it must say `index.html` is up to date.
- April 12, 1988, 14:30, Lyon, default settings: 39 compatible dates (at least 1 Saturn trine or sextile: 90; at least 3: 9; Moons "or sextile" ticked: 68; all Saturn squares and oppositions ticked: 15; orb 10°: 48); the user's own date must not be listed.
- Clock changes: born April 28, 1985, 02:30, New York must be refused (skipped time). Rising times for April 28 and October 27, 1985 in Montreal must follow the clocks shown that day.
- The guide author's own example should rank mid-November 1985 at the top.

## Open item

- Open-Meteo's free city search is for non-commercial use only. If the app is shared on a commercial site, replace it with a bundled city list (for example GeoNames `cities15000`, with credit).
