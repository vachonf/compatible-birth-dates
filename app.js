{
const $ = (id) => document.getElementById(id);
const DAY = 86400000;
const NAMES = { sun: "Sun", moon: "Moon", mercury: "Mercury", venus: "Venus", mars: "Mars", jupiter: "Jupiter", saturn: "Saturn" };
const ASP = { conj: "conjunct", sext: "sextile", square: "square", trine: "trine", quinc: "quincunx", opp: "opposite" };
const GLYPH = { sun: "☉", moon: "☽", mercury: "☿", venus: "♀", mars: "♂", jupiter: "♃", saturn: "♄" };
const SIGNS = ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const fmt = (ms, o) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...o }).format(ms);
const LONG = { day: "numeric", month: "long", year: "numeric" };
const pos = (d) => { const t = Math.floor(d) % 360; return `${t % 30}° ${SIGNS[Math.floor(t / 30)]}`; };
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const plural = (n, s, p) => `${n.toLocaleString("en-US")} ${Math.abs(n) === 1 ? s : p}`;
const addYears = (ms, n) => { const d = new Date(ms); return Date.UTC(d.getUTCFullYear() + n, d.getUTCMonth(), d.getUTCDate()); };
const mine = (p) => "Your " + NAMES[p];
const theirs = (p) => "their " + NAMES[p];

let place = null, state = null, shown = 10;

/* ---------- Form ---------- */
$("criteria").insertAdjacentHTML("beforeend", Regles.CRITERIA.map((c) =>
  `<label class="check"><input type="checkbox" name="crit" value="${c.id}" checked> ${esc(c.label)}</label>`).join(""));
$("tzs").innerHTML = (Intl.supportedValuesOf?.("timeZone") || []).map((z) => `<option value="${z}">`).join("");
const now = new Date();
const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
const adult = addYears(today, -18);
$("notime").onchange = (e) => { $("time").disabled = e.target.checked; };
$("orb").oninput = (e) => { $("orbout").textContent = e.target.value; };

/* ---------- Place search ---------- */
let options = [], cursor = -1, timer, request = 0;
const closeList = () => { $("places").hidden = true; $("place").setAttribute("aria-expanded", "false"); $("place").removeAttribute("aria-activedescendant"); };
function drawList() {
  $("places").innerHTML = options.map((o, i) =>
    `<li id="pl${i}" role="option" data-i="${i}" aria-selected="${i === cursor}">${esc(o.name)} <small>${esc([o.admin1, o.country].filter(Boolean).join(", "))}</small></li>`).join("");
  $("places").hidden = !options.length;
  $("place").setAttribute("aria-expanded", String(!!options.length));
  cursor >= 0 ? $("place").setAttribute("aria-activedescendant", "pl" + cursor) : $("place").removeAttribute("aria-activedescendant");
}
function choose(o) {
  place = { lat: o.latitude, lon: o.longitude, tz: o.timezone };
  $("place").value = [o.name, o.country].filter(Boolean).join(", ");
  $("lat").value = o.latitude; $("lon").value = o.longitude; $("tz").value = o.timezone;
  $("placeinfo").textContent = `Time zone: ${o.timezone}`;
  $("error").textContent = "";
  closeList();
}
// Starting values; everything stays editable
$("month").value = 5; $("day").value = 30; $("year").value = 1980;
choose({ name: "Montreal, QC", latitude: 45.50884, longitude: -73.58781, timezone: "America/Toronto" });
$("place").onfocus = () => $("place").select();
$("place").oninput = () => {
  place = null; clearTimeout(timer);
  for (const f of ["lat", "lon", "tz"]) $(f).value = "";
  const q = $("place").value.trim(), id = ++request;
  if (q.length < 2) { options = []; closeList(); $("placeinfo").textContent = "Pick the city from the list."; return; }
  $("placeinfo").textContent = "Searching…";
  timer = setTimeout(async () => {
    try {
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&format=json&name=${encodeURIComponent(q)}`);
      if (!r.ok) throw 0;
      const j = await r.json();
      if (id !== request) return;
      options = (j.results || []).filter((o) => o.timezone); cursor = -1; drawList();
      $("placeinfo").textContent = options.length ? "Pick the city from the list." : "No city found. Check the spelling or enter coordinates.";
    } catch {
      if (id !== request) return;
      options = []; closeList(); $("manual").open = true;
      $("placeinfo").textContent = "City search is unavailable. Enter the coordinates below.";
    }
  }, 300);
};
$("place").onkeydown = (e) => {
  if ($("places").hidden) return;
  if (e.key === "ArrowDown" || e.key === "ArrowUp") {
    e.preventDefault(); cursor = (cursor + (e.key === "ArrowDown" ? 1 : -1) + options.length) % options.length; drawList();
  } else if (e.key === "Enter") { e.preventDefault(); choose(options[Math.max(cursor, 0)]); }
  else if (e.key === "Escape") closeList();
};
$("place").onblur = closeList;
$("places").onmousedown = (e) => { e.preventDefault(); const li = e.target.closest("li"); if (li) choose(options[li.dataset.i]); };
for (const f of ["lat", "lon", "tz"]) $(f).oninput = () => { place = null; };

function readPlace() {
  if (place) return place;
  const num = (id) => ($(id).value.trim() ? Number($(id).value.trim().replace(",", ".")) : NaN);
  const lat = num("lat"), lon = num("lon"), tz = $("tz").value.trim();
  if (!(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180) || !tz) return null;
  try { Astro.offset(0, tz); } catch { return null; }
  return { lat, lon, tz };
}

// Own date fields: the browser's date picker shows its format in the device's language, not the app's
function readDate() {
  const [y, m, d] = ["year", "month", "day"].map((id) => Number($(id).value.trim() || NaN));
  if (![y, m, d].every(Number.isInteger)) return { error: "Enter your date of birth: month, day and four-digit year." };
  const t = new Date(Date.UTC(y, m - 1, d));
  if (y < 1900 || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return { error: "That date doesn't exist or is before 1900. Check the month, day and year." };
  if (+t > adult) return { error: "This app is for adults, 18 and over." };
  return { y, m, d };
}
const span = (id) => Math.min(40, Math.max(0, Math.round(+$(id).value) || 0));

/* ---------- Calculation ---------- */
$("form").onsubmit = (e) => {
  e.preventDefault();
  $("error").textContent = "";
  const date = readDate();
  if (date.error) { $("error").textContent = date.error; $("month").focus(); return; }
  if (!$("notime").checked && !$("time").value) { $("error").textContent = "Enter your time of birth, or tick “Time unknown”."; $("time").focus(); return; }
  const p = readPlace();
  if (!p) { $("error").textContent = "Pick a place from the list, or enter a valid latitude, longitude and time zone."; $("place").focus(); return; }
  const { y, m, d } = date;
  const noTime = $("notime").checked;
  const [h, min] = noTime ? [12, 0] : $("time").value.split(":").map(Number);
  const born = Date.UTC(y, m - 1, d);
  const ms = Astro.localToUTC(y, m, d, h, min, p.tz);
  const me = Astro.positions(ms);
  const asc = noTime ? null : Astro.ascendant(ms, p.lat, p.lon);
  const from = Math.max(addYears(born, -span("older")), Date.UTC(1880, 0, 1));
  const to = Math.min(addYears(born, span("younger")), adult);
  const active = [...document.querySelectorAll("[name=crit]:checked")].map((c) => c.value);
  const days = Regles.search({ me, asc, from, to, orb: +$("orb").value, active, tz: p.tz });
  const full = days.filter((x) => x.reached === 3);
  // No perfect date: take the closest ones, with Mars–Saturn weighing far more than the rest
  const cost = (x) => x.missed.reduce((s, c) => s + (c.id === "marsSat" ? 10 : 1), 0);
  const least = full.length ? 0 : Math.min(...days.map(cost));
  const ranked = (full.length ? full : days.filter((x) => cost(x) === least)).sort((a, b) => b.score - a.score || a.day - b.day);
  state = { p, me, asc, born, days, full, ranked, from, to, active, noTime, capped: to === adult && addYears(born, span("younger")) > adult };
  shown = 9;
  $("recaptext").textContent = `Born ${fmt(born, LONG)}, ${noTime ? "time unknown" : $("time").value}, ${place ? $("place").value : `${p.lat}°, ${p.lon}°`}`;
  showForm(false);
  render();
};

const calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
const glideTo = (id) => $(id).scrollIntoView({ behavior: calm() ? "auto" : "smooth" });
function showForm(on) { $("form").hidden = !on; $("recap").hidden = on; }
$("edit").onclick = () => { showForm(true); $("month").focus(); };

/* ---------- Results ---------- */
function render() {
  const { days, full, ranked, from, to, active, capped } = state;
  const at = (n) => days.filter((x) => x.reached >= n).length;
  const years = new Set(full.map((x) => new Date(x.day).getUTCFullYear())).size;
  $("headline").textContent = full.length
    ? `${plural(full.length, "compatible date", "compatible dates")} across ${plural(years, "year", "years")}`
    : "No date meets all your criteria";
  $("funnel").textContent = !active.length ? "No criteria are required, so all dates are ranked by points."
    : full.length
      ? `From ${fmt(from, LONG)} to ${fmt(to, LONG)}, Saturn keeps ${at(1).toLocaleString("en-US")} of ${plural(days.length, "day", "days")}. Mars and Venus narrow that to ${at(2).toLocaleString("en-US")}, and the Moon and overall balance to ${at(3).toLocaleString("en-US")}.${capped ? " Anyone under 18 is excluded." : ""}`
      : "These dates come closest. To find more, choose Edit, then widen the age range or untick a criterion under “Adjust the search”.";
  state.byYear = {};
  for (const x of days) (state.byYear[new Date(x.day).getUTCFullYear()] ||= []).push(x);
  ring = null;
  drawYears(); drawBest();
  $("results").hidden = false;
  select(ranked[0].day);
  $("headline").focus({ preventScroll: true });
  glideTo("recap");
}

/* ---------- Wheel: your planets inside, theirs outside ---------- */
let ring = null, frame = 0;
// Moves labels apart so that close planets stay readable
function spread(p, gap) {
  const e = Regles.PLANETS.map((n) => ({ n, d: p[n], at: p[n] })).sort((a, b) => a.d - b.d);
  for (let t = 0; t < 40; t++) for (let i = 0; i < e.length; i++) {
    const a = e[i], b = e[(i + 1) % e.length];
    let g = Astro.norm(b.at - a.at); if (g > 300) g -= 360;
    if (g < gap) { a.at -= (gap - g) / 2; b.at += (gap - g) / 2; }
  }
  return e;
}
function drawWheel(them, hits) {
  const zero = state.asc ?? 0; // rising sign on the left, as in a printed chart
  const xy = (d, r) => { const a = ((180 - d + zero) * Math.PI) / 180; return [(220 + r * Math.cos(a)).toFixed(1), (220 + r * Math.sin(a)).toFixed(1)]; };
  const text = (d, r, size, cls, glyph) => { const [x, y] = xy(d, r); return `<text x="${x}" y="${y}" font-size="${size}" class="${cls}">${glyph}\uFE0E</text>`; };
  let s = `<circle cx="220" cy="220" r="192" class="outer"/><circle cx="220" cy="220" r="146" class="inner"/><circle cx="220" cy="220" r="104" class="core"/>`;
  for (let i = 0; i < 12; i++) {
    const a = xy(i * 30, 146), b = xy(i * 30, 104), c = xy(i * 30, 192), e = xy(i * 30, 200);
    s += `<path d="M${a}L${b}M${c}L${e}" class="tick"/>` + text(i * 30 + 15, 207, 17, "sign", String.fromCodePoint(0x2648 + i));
  }
  hits.forEach((h, i) => {
    // Conjunctions cross the ring; other links cross the center, with a thin lead to their planet
    const a = xy(state.me[h.mine], 104), b = xy(them[h.theirs], 104), c = xy(them[h.theirs], 146);
    s += h.k === "conj" ? `<path d="M${a}L${c}" class="link ${h.rule.kind}" data-i="${i}"/>`
      : `<path d="M${b}L${c}" class="lead ${h.rule.kind}"/><path d="M${a}L${b}" class="link ${h.rule.kind}" data-i="${i}"/>`;
  });
  for (const o of spread(state.me, 15)) {
    const [x, y] = xy(o.at, 125);
    s += `<g><title>Your ${NAMES[o.n]}, ${pos(o.d)}</title><circle cx="${x}" cy="${y}" r="11" class="inner"/>${text(o.at, 125, 23, "mine", GLYPH[o.n])}</g>`;
  }
  for (const o of spread(them, 11)) s += `<g><title>Their ${NAMES[o.n]}, ${pos(o.d)}</title>${text(o.at, 169, 27, "theirs", GLYPH[o.n])}</g>`;
  $("wheel").innerHTML = s;
}
function turnWheel(x) {
  cancelAnimationFrame(frame);
  const hits = x.hits, from = ring;
  ring = x.them;
  if (!from || calm() || document.hidden) return drawWheel(x.them, hits);
  const start = performance.now();
  const step = (now) => {
    const t = Math.min(1, Math.max(0, (now - start) / 700)), k = 1 - (1 - t) ** 3, p = {};
    for (const n of Regles.PLANETS) p[n] = Astro.norm(from[n] + (Astro.norm(x.them[n] - from[n] + 180) - 180) * k);
    drawWheel(t < 1 ? p : x.them, hits);
    if (t < 1) frame = requestAnimationFrame(step);
  };
  frame = requestAnimationFrame(step);
}
$("links").onmouseover = (e) => {
  const li = e.target.closest("li");
  $("wheel").classList.toggle("focus", !!li);
  for (const p of $("wheel").querySelectorAll(".link")) p.classList.toggle("on", p.dataset.i === li?.dataset.i);
};
$("links").onmouseleave = () => $("wheel").classList.remove("focus");

/* ---------- Best dates ---------- */
function summary(x) {
  const out = new Set(x.hits.filter((h) => h.rule.kind === "have").sort((a, b) => b.pts - a.pts)
    .map((h) => `${NAMES[h.rule.a]} ${ASP[h.k]} ${NAMES[h.rule.b]}`));
  return [...out].slice(0, 2).join(", ");
}
function drawBest() {
  $("list").innerHTML = state.ranked.slice(0, shown).map((x) =>
    `<li><button type="button" data-d="${x.day}"><b>${fmt(x.day, LONG)}</b><span>${plural(x.score, "point", "points")}</span><small>${summary(x)}</small></button></li>`).join("");
  $("more").hidden = shown >= state.ranked.length;
}
$("more").onclick = () => { shown += 18; drawBest(); mark(); };

/* ---------- Years, then days ---------- */
function drawYears() {
  $("years").innerHTML = Object.entries(state.byYear).map(([y, xs]) => {
    const n = xs.filter((x) => x.reached === 3).length;
    const size = n ? Math.min(30, 11 + 4 * Math.sqrt(n)) : 5;
    return `<button type="button" data-y="${y}" aria-label="${y}, ${plural(n, "compatible date", "compatible dates")}"><i class="${n ? "s3" : ""}" style="width:${size.toFixed(0)}px;height:${size.toFixed(0)}px"></i>${y}</button>`;
  }).join("");
}
function drawDays(y) {
  state.year = +y;
  const at = Object.fromEntries((state.byYear[y] || []).map((x) => [x.day, x]));
  const best = new Set(state.ranked.map((x) => x.day));
  $("days").innerHTML = MONTHS.map((name, m) => {
    const first = Date.UTC(+y, m, 1), n = new Date(Date.UTC(+y, m + 1, 0)).getUTCDate();
    let cells = "";
    for (let i = 0; i < n; i++) {
      const x = at[first + i * DAY];
      cells += x ? `<button type="button" class="s${x.reached}" data-d="${x.day}"${best.has(x.day) ? "" : ' tabindex="-1"'} aria-label="${fmt(x.day, LONG)}">${i + 1}</button>` : `<span>${i + 1}</span>`;
    }
    return `<div class="month"><h4>${name}</h4><div style="--start:${new Date(first).getUTCDay() + 1}">${cells}</div></div>`;
  }).join("");
  for (const b of $("years").children) b.setAttribute("aria-pressed", String(b.dataset.y === String(y)));
}
$("years").onclick = (e) => { const b = e.target.closest("button"); if (b) { drawDays(b.dataset.y); mark(); } };
$("days").onclick = $("list").onclick = (e) => {
  const b = e.target.closest("button"); if (!b) return;
  select(+b.dataset.d);
  glideTo("stage");
};
function mark() {
  for (const b of document.querySelectorAll("#list button, #days button")) b.setAttribute("aria-pressed", String(+b.dataset.d === state.sel));
}

/* ---------- Date shown ---------- */
function select(day) {
  state.sel = day;
  const y = new Date(day).getUTCFullYear();
  if (state.year !== y || !$("days").querySelector(`[data-d="${day}"]`)) drawDays(y);
  mark();
  const x = state.days.find((d) => d.day === day);
  turnWheel(x);
  const diff = Math.round((day - state.born) / DAY / 365.25);
  const age = diff === 0 ? "about your age, give or take a few months" : `${plural(Math.abs(diff), "year", "years")} ${diff < 0 ? "older" : "younger"} than you`;
  const sec = (kind, title) => {
    const hs = x.hits.map((h, i) => ({ ...h, i })).filter((h) => h.rule.kind === kind).sort((a, b) => Math.abs(b.pts) - Math.abs(a.pts));
    return hs.length ? `<h4><i class="${kind}"></i>${title}</h4><ul>${hs.map((h) =>
      `<li data-i="${h.i}"><b><span class="g">${GLYPH[h.mine]}\uFE0E</span> ${mine(h.mine)} ${ASP[h.k]} ${theirs(h.theirs)} <span class="g">${GLYPH[h.theirs]}\uFE0E</span></b><span>${h.pts > 0 ? "+" : "−"}${Math.abs(h.pts)}</span><small>${esc(h.rule.why)} ${h.gap.toFixed(1)}° from exact.</small></li>`).join("")}</ul>` : "";
  };
  const mutual = x.mutual.map((m) => (m === "marsVenus"
    ? "Mars conjunct Venus in both directions: +3 points."
    : "Venus conjunct Moon in both directions: +2 points.")).join(" ");
  $("when").textContent = fmt(day, { weekday: "long", ...LONG });
  $("links").innerHTML = `<p>${cap(age)}. ${plural(x.score, "point", "points")}, with ${plural(x.good, "positive aspect", "positive aspects")} and ${x.bad} negative between the two charts.</p>
    ${x.missed.length ? `<p><b>Criteria not met:</b> ${x.missed.map((c) => esc(c.label)).join("; ")}.</p>` : ""}
    ${sec("have", "What brings you together")}${mutual ? `<p>${mutual}</p>` : ""}${sec("caution", "Handle with care")}${sec("avoid", "The guide says avoid")}`;
  $("charts").innerHTML = `<h3>The two charts</h3><div class="two">${table(x.them)}${risings(day)}</div>`;
}

const table = (them) => `<div><table><thead><tr><th scope="col">Planet</th><th scope="col">You</th><th scope="col">Them, at noon</th></tr></thead><tbody>${Regles.PLANETS.map((n) =>
  `<tr><th scope="row"><span class="g">${GLYPH[n]}\uFE0E</span> ${NAMES[n]}</th><td>${pos(state.me[n])}</td><td>${pos(them[n])}</td></tr>`).join("")}${
  state.asc != null ? `<tr><th scope="row">Rising sign</th><td>${pos(state.asc)}</td><td>Depends on the time</td></tr>` : ""}</tbody></table>${
  state.noTime ? `<p class="hint">Your time is unknown, so your chart is calculated for noon. Your Moon may be off by about 7°, and your rising sign is not calculated.</p>` : ""}</div>`;

/* Rising sign (section VI): favorable times, assuming the same birthplace */
function risings(day) {
  const { asc, p } = state;
  if (asc == null) return "";
  const d = new Date(day), orb = +$("orb").value, want = { opp: "opposite yours, complementary", trine: "trine yours, smooth", sext: "sextile yours, easy but less passionate" }, runs = [];
  const start = Astro.localToUTC(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), 0, 0, p.tz);
  let run = null;
  for (let m = 0; m < 1440; m += 5) {
    const a = Astro.ascendant(start + m * 60000, p.lat, p.lon), k = Regles.aspect(a, asc, orb)?.k;
    if (run && run.k === k) run.to = m; else { run = { k, from: m, to: m }; if (want[k]) runs.push(run); }
  }
  const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const order = Object.keys(want);
  runs.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k) || a.from - b.from);
  return runs.length ? `<div><h4>Times with a favorable rising sign</h4><p>If they were born in the same place as you.</p><ul>${
    runs.map((r) => `<li><b>${hm(r.from)} to ${hm(r.to)}</b><span></span><small>Rising sign ${want[r.k]}.</small></li>`).join("")}</ul></div>` : "";
}
}
