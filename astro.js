/* Tropical geocentric planet positions (valid 1800–2050).
   Planets: JPL Keplerian elements (Standish). Moon: main Meeus terms. */
(function (root) {
  const R = Math.PI / 180;
  const norm = (x) => ((x % 360) + 360) % 360;
  const sin = (d) => Math.sin(d * R);
  const cos = (d) => Math.cos(d * R);

  // a, e, I, L, longitude of perihelion, node; then rates per century
  const EL = {
    mercury: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
    venus: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 0.0000039, -0.00004107, -0.0007889, 58517.81538729, 0.00268329, -0.27769418],
    earth: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0],
    mars: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
    jupiter: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
    saturn: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, -0.0012506, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  };

  function helio(name, T) {
    const k = EL[name];
    const [a, e, I, L, peri, node] = [0, 1, 2, 3, 4, 5].map((i) => k[i] + k[i + 6] * T);
    const M = norm(L - peri) * R;
    let E = M + e * Math.sin(M);
    for (let i = 0; i < 6; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    const x = a * (Math.cos(E) - e);
    const y = a * Math.sqrt(1 - e * e) * Math.sin(E);
    const w = peri - node;
    return [
      (cos(w) * cos(node) - sin(w) * sin(node) * cos(I)) * x + (-sin(w) * cos(node) - cos(w) * sin(node) * cos(I)) * y,
      (cos(w) * sin(node) + sin(w) * cos(node) * cos(I)) * x + (-sin(w) * sin(node) + cos(w) * cos(node) * cos(I)) * y,
    ];
  }

  // coefficient (degrees), multiples of D, M, M', F
  const MOON = [
    [6.288774, 0, 0, 1, 0], [1.274027, 2, 0, -1, 0], [0.658314, 2, 0, 0, 0], [0.213618, 0, 0, 2, 0],
    [-0.185116, 0, 1, 0, 0], [-0.114332, 0, 0, 0, 2], [0.058793, 2, 0, -2, 0], [0.057066, 2, -1, -1, 0],
    [0.053322, 2, 0, 1, 0], [0.045758, 2, -1, 0, 0], [-0.040923, 0, 1, -1, 0], [-0.03472, 1, 0, 0, 0],
    [-0.030383, 0, 1, 1, 0], [0.015327, 2, 0, 0, -2], [-0.012528, 0, 0, 1, 2], [0.01098, 0, 0, 1, -2],
    [0.010675, 4, 0, -1, 0], [0.010034, 0, 0, 3, 0], [0.008548, 4, 0, -2, 0],
  ];

  const centuries = (ms) => (ms / 86400000 + 2440587.5 - 2451545) / 36525;

  function moon(ms) {
    const T = centuries(ms);
    const L = 218.3164477 + 481267.88123421 * T;
    const D = 297.8501921 + 445267.1114034 * T;
    const M = 357.5291092 + 35999.0502909 * T;
    const Mp = 134.9633964 + 477198.8675055 * T;
    const F = 93.272095 + 483202.0175233 * T;
    return norm(MOON.reduce((s, t) => s + t[0] * sin(t[1] * D + t[2] * M + t[3] * Mp + t[4] * F), L));
  }

  function positions(ms) {
    const T = centuries(ms);
    const prec = 1.3969713 * T; // J2000 -> equinox of date
    const [ex, ey] = helio("earth", T);
    const p = { sun: norm(Math.atan2(-ey, -ex) / R + prec), moon: moon(ms) };
    for (const n of ["mercury", "venus", "mars", "jupiter", "saturn"]) {
      const [x, y] = helio(n, T);
      p[n] = norm(Math.atan2(y - ey, x - ex) / R + prec);
    }
    return p;
  }

  function ascendant(ms, lat, lon) {
    const T = centuries(ms);
    const ramc = norm(280.46061837 + 360.98564736629 * T * 36525 + lon);
    const eps = 23.4392911 - 0.0130042 * T;
    return norm(Math.atan2(cos(ramc), -(sin(ramc) * cos(eps) + Math.tan(lat * R) * sin(eps))) / R);
  }

  // Local time -> UTC, honoring historical time zones and daylight saving
  const fmts = {};
  function offset(ms, tz) {
    const f = (fmts[tz] ||= new Intl.DateTimeFormat("en-US", {
      timeZone: tz, hourCycle: "h23", era: "short", year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", second: "numeric",
    }));
    const p = {};
    for (const x of f.formatToParts(new Date(ms))) p[x.type] = +x.value;
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
  }
  // Every instant when local clocks show this time, in order: none if a clock change skips it, two if one repeats it
  function localTimes(y, m, d, h, min, tz) {
    const wall = Date.UTC(y, m - 1, d, h, min);
    const before = offset(wall - 86400000, tz), after = offset(wall + 86400000, tz);
    if (before === after) return [wall - before];
    return [before, after].filter((o) => offset(wall - o, tz) === o).map((o) => wall - o).sort((a, b) => a - b);
  }
  // Single answer: the first of two repeated times; a skipped time moves forward by the length of the gap
  function localToUTC(y, m, d, h, min, tz) {
    const wall = Date.UTC(y, m - 1, d, h, min);
    return localTimes(y, m, d, h, min, tz)[0] ?? wall - offset(wall - 86400000, tz);
  }

  root.Astro = { positions, moon, ascendant, localTimes, localToUTC, offset, norm };
})(typeof window === "undefined" ? globalThis : window);
