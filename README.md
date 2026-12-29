# Compatible birth dates

A small web app that takes your date, time and place of birth and suggests partner birth dates, following the method in The Code Fairy's *Romantic Synastry Guide* ([thecodefairy.com](https://thecodefairy.com)). This is an unofficial project, and the guide itself is not included.

## Run it

Open `index.html` in a browser. There is nothing to install or build.

## Files

- `astro.js`: planet positions, rising sign and time zones
- `regles.js`: the guide's rules, plus the points used to rank dates (the scale is this app's own)
- `app.js`, `index.html`, `style.css`: the interface

Everything is calculated in the browser. Only the city name is sent out, to the [Open-Meteo geocoding API](https://open-meteo.com/en/docs/geocoding-api). Fonts load from Google Fonts.

Astrology has no scientific basis, so treat this as a game.

## Credits

Built by François Vachon ([@vachonf on Instagram](https://www.instagram.com/vachonf/)). Method by [The Code Fairy](https://thecodefairy.com).
