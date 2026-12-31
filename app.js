{
const $ = (id) => document.getElementById(id);
const DAY = 86400000;
const NAMES = { sun: "Sun", moon: "Moon", mercury: "Mercury", venus: "Venus", mars: "Mars", jupiter: "Jupiter", saturn: "Saturn" };
const ASP = { conj: "conjunct", sext: "sextile", square: "square", trine: "trine", quinc: "quincunx", opp: "opposite" };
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
const saturnList = (id, verb) => `<div class="sub list">${Regles.SATURN_LIST.map((p) =>
  `<label class="check"><input type="checkbox" name="${id}" value="${p}"${Regles.DEFAULTS[id].includes(p) ? " checked" : ""}> ${NAMES[p]} ${verb} Saturn</label>`).join("")}</div>`;
const EXTRA = {
  satSq: saturnList("satSq", ASP.square),
  satOpp: saturnList("satOpp", ASP.opp),
  satBase: `<div class="sub" role="radiogroup" aria-label="Minimum trines and sextiles from Saturn">${[1, 2, 3].map((n) =>
    `<label class="check"><input type="radio" name="satmin" value="${n}"${n === 2 ? " checked" : ""}> ${n}</label>`).join("")}</div>`,
  moonOk: `<div class="sub"><label class="check"><input type="checkbox" id="moonsext"> or sextile</label></div>`,
};
$("criteria").insertAdjacentHTML("beforeend", Regles.CRITERIA.map((c) =>
  `<div><label class="check"><input type="checkbox" name="crit" value="${c.id}" checked> ${esc(c.label)}</label>${EXTRA[c.id] || ""}</div>`).join(""));
// The options under a criterion only apply while it is ticked
const syncExtras = () => {
  for (const c of document.querySelectorAll("[name=crit]"))
    for (const i of c.closest("div").querySelectorAll(".sub input")) i.disabled = !c.checked;
};
$("criteria").onchange = syncExtras;
syncExtras();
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
// The button is far below the fields: bring the message and the field to fix into view together
function fail(message, id) {
  $("error").textContent = message;
  $(id).focus({ preventScroll: true });
  $("error").scrollIntoView();
}
$("form").onsubmit = (e) => {
  e.preventDefault();
  $("error").textContent = "";
  const date = readDate();
  if (date.error) { fail(date.error, "month"); return; }
  if (!$("notime").checked && !$("time").value) { fail("Enter your time of birth, or tick “Time unknown”.", "time"); return; }
  const p = readPlace();
  if (!p) { fail("Pick a place from the list, or enter a valid latitude, longitude and time zone.", "place"); return; }
  const { y, m, d } = date;
  const noTime = $("notime").checked;
  const [h, min] = noTime ? [12, 0] : $("time").value.split(":").map(Number);
  const born = Date.UTC(y, m - 1, d);
  if (!noTime && !Astro.localTimes(y, m, d, h, min, p.tz).length) {
    fail("That time didn't exist on that date: clocks there jumped forward over it. Check your time and place of birth.", "time");
    return;
  }
  const ms = Astro.localToUTC(y, m, d, h, min, p.tz);
  const me = Astro.positions(ms);
  const asc = noTime ? null : Astro.ascendant(ms, p.lat, p.lon);
  const from = Math.max(addYears(born, -span("older")), Date.UTC(1880, 0, 1));
  const to = Math.min(addYears(born, span("younger")), adult);
  const ticked = (name) => [...document.querySelectorAll(`[name=${name}]:checked`)].map((c) => c.value);
  const active = ticked("crit");
  const opts = { satSq: ticked("satSq"), satOpp: ticked("satOpp"), satMin: +document.querySelector("[name=satmin]:checked").value, moonSextile: $("moonsext").checked };
  const days = Regles.search({ me, asc, from, to, orb: +$("orb").value, active, tz: p.tz, ...opts })
    .filter((x) => x.day !== born); // your own birth date is always a near-perfect match, so leave it out
  if (!days.length) { $("results").hidden = true; fail("There are no dates to search. Widen the age range under “Adjust the search”.", "older"); return; }
  const full = days.filter((x) => x.reached === 3);
  // No perfect date: take the closest ones, with Mars–Saturn weighing far more than the rest
  const cost = (x) => x.missed.reduce((s, c) => s + (x.found[c.id]?.includes("mars") ? 10 : 1), 0);
  const least = full.length ? 0 : Math.min(...days.map(cost));
  const ranked = (full.length ? full : days.filter((x) => cost(x) === least)).sort((a, b) => b.score - a.score || a.day - b.day);
  state = { p, me, asc, born, days, full, ranked, from, to, active, opts, noTime, capped: to === adult && addYears(born, span("younger")) > adult };
  shown = 10;
  render();
};

/* ---------- Results ---------- */
function render() {
  const { days, full, ranked, from, to, active, capped } = state;
  const at = (n) => days.filter((x) => x.reached >= n).length;
  // Length of the period searched, not the number of years that contain a match
  const years = Math.round((to - from) / DAY / 365.25);
  $("headline").innerHTML = full.length
    ? `<mark class="have">${plural(full.length, "compatible date", "compatible dates")}</mark>${years ? ` across ${plural(years, "year", "years")}` : ""}`
    : `No date meets all your criteria`;
  $("funnel").textContent = full.length
    ? `From ${fmt(from, LONG)} to ${fmt(to, LONG)}, Saturn keeps ${at(1).toLocaleString("en-US")} of ${plural(days.length, "day", "days")}. Mars and Venus narrow that to ${at(2).toLocaleString("en-US")}, and the Moon and overall balance to ${at(3).toLocaleString("en-US")}.${capped ? " Anyone under 18 is excluded." : ""}`
    : `These dates come closest. To find more, widen the age range or untick a criterion under “Adjust the search”.`;
  if (!active.length) $("funnel").textContent = "No criteria are required, so all dates are ranked by points.";
  drawMap(); drawList2(); drawNatal();
  $("results").hidden = false;
  select(ranked[0].day);
  $("headline").focus({ preventScroll: true });
  $("results").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
}

function drawMap() {
  const byYear = {};
  for (const x of state.days) (byYear[new Date(x.day).getUTCFullYear()] ||= []).push(x);
  const bornYear = new Date(state.born).getUTCFullYear();
  $("map").innerHTML = `<div class="year months" aria-hidden="true"><b></b><span>${MONTHS.map((m) => `<i>${m}</i>`).join("")}</span></div>` +
    Object.entries(byYear).map(([y, xs]) => {
      const start = Date.UTC(+y, 0, 1), rects = [];
      let run = null;
      for (const x of xs) {
        const i = (x.day - start) / DAY;
        if (run && run.r === x.reached && run.i + run.n === i) run.n++;
        else { run = { r: x.reached, i, n: 1 }; if (x.reached) rects.push(run); }
      }
      rects.sort((a, b) => a.r - b.r);
      const n = xs.filter((x) => x.reached === 3).length;
      return `<div class="year${+y === bornYear ? " me" : ""}"><span>${y}</span><svg data-y="${y}" viewBox="0 0 366 10" preserveAspectRatio="none" role="img" aria-label="${y}: ${plural(n, "compatible date", "compatible dates")}">${
        rects.map((r) => `<rect class="s${r.r}" x="${r.i}" width="${r.r === 3 ? Math.max(r.n, 1.6) : r.n}" height="10"/>`).join("")}</svg></div>`;
    }).join("");
}
$("map").onclick = (e) => {
  const svg = e.target.closest("svg"); if (!svg) return;
  const b = svg.getBoundingClientRect(), day = Date.UTC(+svg.dataset.y, 0, 1) + Math.floor(((e.clientX - b.left) / b.width) * 366) * DAY;
  // The compatible date nearest the click, otherwise the clicked day
  const near = state.full.filter((x) => Math.abs(x.day - day) <= 6 * DAY).sort((a, c) => Math.abs(a.day - day) - Math.abs(c.day - day))[0];
  const hit = near || state.days.find((x) => x.day === day);
  if (hit) select(hit.day);
};

function summary(x) {
  const best = x.hits.filter((h) => h.rule.kind === "have").sort((a, b) => b.pts - a.pts);
  const seen = new Set(), out = [];
  for (const h of best) { const t = `${NAMES[h.rule.a]} ${ASP[h.k]} ${NAMES[h.rule.b]}`; if (!seen.has(t)) { seen.add(t); out.push(t); } }
  return out.slice(0, 2).join(", ");
}
function drawList2() {
  $("list").innerHTML = state.ranked.slice(0, shown).map((x) =>
    `<li><button type="button" data-d="${x.day}" aria-pressed="false"><b>${fmt(x.day, LONG)}</b><span>${plural(x.score, "point", "points")}</span><small>${summary(x)}</small></button></li>`).join("");
  $("more").hidden = shown >= state.ranked.length;
}
$("more").onclick = () => { shown += 20; drawList2(); mark(); };
$("list").onclick = (e) => { const b = e.target.closest("button"); if (b) select(+b.dataset.d, true); };

function mark() {
  for (const b of $("list").querySelectorAll("button")) b.setAttribute("aria-pressed", String(+b.dataset.d === state.sel));
  $("map").querySelector(".sel")?.remove();
  const y = new Date(state.sel).getUTCFullYear(), i = (state.sel - Date.UTC(y, 0, 1)) / DAY;
  $("map").querySelector(`[data-y="${y}"]`)?.insertAdjacentHTML("beforeend", `<rect class="sel" x="${i - 1.5}" y="0" width="4" height="10"/>`);
}

// For the Saturn lists, name the aspects found rather than the whole criterion
const missedText = (c, x) => (x.found[c.id]
  ? x.found[c.id].map((p) => `${NAMES[p]} ${c.id === "satSq" ? ASP.square : ASP.opp} Saturn`).join(", ")
  : Regles.describe(c, state.opts));
const rows = (hs) => `<ul>${hs.map((h) =>
  `<li><span>${mine(h.mine)} ${ASP[h.k]} ${theirs(h.theirs)}</span><span>${h.pts > 0 ? "+" : "−"}${Math.abs(h.pts)}</span><small>${esc(h.rule.why)} ${h.gap.toFixed(1)}° from exact.</small></li>`).join("")}</ul>`;

function select(day, scroll) {
  state.sel = day; mark();
  const x = state.days.find((d) => d.day === day);
  const by = (k) => x.hits.filter((h) => h.rule.kind === k).sort((a, b) => Math.abs(b.pts) - Math.abs(a.pts));
  const have = by("have"), care = by("caution"), avoid = by("avoid");
  const diff = Math.round((day - state.born) / DAY / 365.25);
  const age = diff === 0 ? "about your age, give or take a few months" : `${plural(Math.abs(diff), "year", "years")} ${diff < 0 ? "older" : "younger"} than you`;
  const sec = (hs, cls, title) => (hs.length ? `<h4><mark class="${cls}">${title}</mark></h4>${rows(hs)}` : "");
  const mutual = x.mutual.map((m) => (m === "marsVenus"
    ? "Mars conjunct Venus in both directions: +3 points."
    : "Venus conjunct Moon in both directions: +2 points.")).join(" ");
  $("detail").innerHTML = `<h3>${cap(fmt(day, { weekday: "long", ...LONG }))}</h3>
    <p>${cap(age)}. ${plural(x.score, "point", "points")}, with ${plural(x.good, "positive aspect", "positive aspects")} and ${x.bad} negative between the two charts.</p>
    ${x.missed.length ? `<p><mark class="avoid">Criteria not met</mark> ${x.missed.map((c) => esc(missedText(c, x))).join("; ")}.</p>` : ""}
    ${sec(have, "have", "What brings you together")}${mutual ? `<p class="hint">${mutual}</p>` : ""}
    ${sec(care, "caution", "Handle with care")}${sec(avoid, "avoid", "The guide says avoid")}
    <h4>Their chart at noon</h4>${table(x.them)}
    ${risings(day)}`;
  if (scroll && matchMedia("(max-width:760px)").matches) $("detail").scrollIntoView({ block: "start" });
}

const table = (p, asc) => `<div class="tbl"><table><tbody>${Regles.PLANETS.map((n) => `<tr><th scope="row">${NAMES[n]}</th><td>${pos(p[n])}</td></tr>`).join("")}${
  asc != null ? `<tr><th scope="row">Rising sign</th><td>${pos(asc)}</td></tr>` : ""}</tbody></table></div>`;

/* Rising sign (section VI): favorable times, assuming the same birthplace */
function risings(day) {
  const { asc, p } = state;
  if (asc == null) return "";
  const d = new Date(day), orb = +$("orb").value, want = { opp: "opposite yours, complementary", trine: "trine yours, smooth", sext: "sextile yours, easy but less passionate" }, runs = [];
  const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  // Times the clocks really showed that day: skipped ones are absent, repeated ones appear twice
  const times = [];
  for (let m = 0; m < 1440; m += 5) {
    const ts = Astro.localTimes(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), 0, m, p.tz);
    ts.forEach((ms, i) => times.push({ ms, label: hm(m) + (ts.length > 1 ? [" (first time)", " (second time)"][i] : "") }));
  }
  times.sort((a, b) => a.ms - b.ms);
  let run = null;
  for (const { ms, label } of times) {
    const k = Regles.aspect(Astro.ascendant(ms, p.lat, p.lon), asc, orb)?.k;
    // A longer gap means the clocks went back into the previous day for a while
    if (run && run.k === k && ms - run.end <= 15 * 60000) { run.to = label; run.end = ms; }
    else { run = { k, start: ms, end: ms, from: label, to: label }; if (want[k]) runs.push(run); }
  }
  const order = Object.keys(want);
  runs.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k) || a.start - b.start);
  const twice = runs.some((r) => /time\)/.test(r.from + r.to)) ? " Clocks went back that day, so some times happened twice." : "";
  return runs.length ? `<h4>Times with a favorable rising sign</h4><p class="hint">If they were born in the same place as you.${twice}</p><ul>${
    runs.map((r) => `<li><span>${r.from} to ${r.to}</span><span></span><small>Rising sign ${want[r.k]}.</small></li>`).join("")}</ul>` : "";
}

function drawNatal() {
  $("natalbody").innerHTML = table(state.me, state.asc) + (state.noTime
    ? `<p class="hint">Time unknown, so this is calculated for noon. The Moon may be off by about 7°, and the rising sign is not calculated.</p>` : "");
}
}
