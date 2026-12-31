/* Rules from the "Romantic Synastry Guide" (The Code Fairy).
   The rules come from the guide; the points (pts) are this app's own choice, used to rank dates. */
(function (root) {
  const ASPECTS = { conj: 0, sext: 60, square: 90, trine: 120, quinc: 150, opp: 180 };
  const PLANETS = ["sun", "moon", "mercury", "venus", "mars", "jupiter", "saturn"];
  const GOOD = ["conj", "sext", "trine"];

  const RULES = [
    // II. Saturn: aspects to avoid
    { id: "marsSat", kind: "avoid", a: "mars", b: "saturn", asp: ["square", "opp"], pts: -8, why: "The guide's firm no: fighting and an explosive ending." },
    { id: "satSq", kind: "avoid", a: "saturn", b: "saturn", asp: ["square"], pts: -3, why: "Can bring structure or strain, and is easy to avoid." },
    { id: "satSq", kind: "avoid", a: "jupiter", b: "saturn", asp: ["square"], pts: -4, why: "Clashing approaches to life and underlying frustration." },
    { id: "satSq", kind: "avoid", a: "venus", b: "saturn", asp: ["square"], pts: -4, why: "A mismatch in how affection is expressed." },
    // Sun, Moon and Mercury square Saturn cost no points, at the guide author's request
    // III. Saturn: aspects to have
    { id: "satBase", kind: "have", a: "moon", b: "saturn", asp: ["trine"], pts: 4, why: "Emotional security and stability." },
    { id: "satBase", kind: "have", a: "moon", b: "saturn", asp: ["sext"], pts: 3, why: "A solid base for the long term." },
    { id: "satBase", kind: "have", a: "sun", b: "saturn", asp: ["trine", "sext"], pts: 3, why: "A solid base for the long term." },
    { id: "satBase", kind: "have", a: "venus", b: "saturn", asp: ["trine", "sext"], pts: 3, why: "A solid base for the long term." },
    // IV. Jupiter, Mars, Venus. Attraction points follow the ranking the app's owner asked for:
    // Mars conjunct Venus first, then Mars-Mars and Venus-Venus conjunctions and trines, then sextiles
    { id: "jup", kind: "have", a: "jupiter", b: "jupiter", asp: GOOD, pts: 1, why: "A bonus, not a must." },
    { id: "marsMars", kind: "avoid", a: "mars", b: "mars", asp: ["square", "opp"], pts: -4, why: "Different desires and a competitive undercurrent." },
    { id: "care", kind: "caution", a: "mars", b: "venus", asp: ["square", "opp"], pts: -2, why: "A spark, but tension over values, so talk about them early." },
    { id: "care", kind: "caution", a: "mars", b: "mercury", asp: ["square", "opp"], pts: -1, why: "Misunderstandings are likely." },
    { id: "care", kind: "caution", a: "mars", b: "moon", asp: ["square", "opp"], pts: -2, why: "Combative when it comes to feelings." },
    { id: "care", kind: "caution", a: "mars", b: "moon", asp: ["conj"], pts: -1, why: "Strong attraction, then sometimes rivalry." },
    { id: "attract", sub: "marsVenus", kind: "have", a: "mars", b: "venus", asp: ["conj"], pts: 5, why: "The guide's top aspect for chemistry." },
    { id: "attract", kind: "have", a: "mars", b: "mars", asp: ["conj"], pts: 4, why: "Same desires, same pace." },
    { id: "attract", kind: "have", a: "mars", b: "mars", asp: ["trine"], pts: 4, why: "Pleasant and smooth, less electric." },
    { id: "attract", kind: "have", a: "mars", b: "mars", asp: ["sext"], pts: 2, why: "Desires that work well together, in a lighter way." },
    { id: "attract", kind: "have", a: "venus", b: "venus", asp: ["conj", "trine"], pts: 4, why: "Your ways of loving are in tune." },
    { id: "attract", kind: "have", a: "venus", b: "venus", asp: ["sext"], pts: 2, why: "Your ways of loving get along." },
    { id: "attract", sub: "venusMoon", kind: "have", a: "venus", b: "moon", asp: ["conj"], pts: 2, why: "Tenderness, ideally in both directions." },
    // V. Mercury, Sun, Moon
    { id: "merc", kind: "have", a: "mercury", b: "mercury", asp: GOOD, pts: 2, why: "Easy communication." },
    { id: "sun", kind: "have", a: "sun", b: "sun", asp: GOOD, pts: 2, why: "The best case for your Suns." },
    { id: "moonOk", kind: "have", a: "moon", b: "moon", asp: ["trine", "conj"], pts: 4, why: "On the same emotional wavelength." },
    { id: "moonSext", kind: "have", a: "moon", b: "moon", asp: ["sext"], pts: 2, why: "Compatible emotional rhythms, a step below a trine or conjunction." },
    { id: "moonSq", kind: "avoid", a: "moon", b: "moon", asp: ["square"], pts: -3, why: "Never quite on the same page emotionally." },
  ];

  // Required criteria, in the guide's order
  const CRITERIA = [
    { id: "satSq", step: "saturn", label: "Eliminate the following squares to Saturn" },
    { id: "satOpp", step: "saturn", label: "Eliminate the following oppositions to Saturn" },
    { id: "satBase", step: "saturn", label: "Minimum trines and sextiles from Saturn to the Moon, Sun or Venus" },
    { id: "marsMars", step: "mars", label: "No Mars square or opposite Mars" },
    { id: "attract", step: "mars", label: "At least one Mars or Venus attraction aspect" },
    { id: "moonOk", step: "moon", label: "Moons trine or conjunct" },
    { id: "balance", step: "moon", label: "More positive than negative aspects overall" },
  ];

  // Planets listed under the two "eliminate" criteria, and those ticked by default
  const SATURN_LIST = ["saturn", "jupiter", "mars", "venus", "mercury", "sun", "moon"];
  const DEFAULTS = { satMin: 2, moonSextile: false, satSq: ["saturn", "jupiter", "mars", "venus"], satOpp: ["mars"] };

  // Left out of the positive and negative tally, because they are the user's choice:
  // Sun, Moon and Mercury square Saturn, and every opposition to Saturn except Mars
  function uncounted(a, b, k) {
    if (a !== "saturn" && b !== "saturn") return false;
    const other = a === "saturn" ? b : a;
    return (k === "square" && ["sun", "moon", "mercury"].includes(other)) || (k === "opp" && other !== "mars");
  }

  function aspect(x, y, orb) {
    let d = Math.abs(x - y) % 360;
    if (d > 180) d = 360 - d;
    for (const k in ASPECTS) {
      const gap = Math.abs(d - ASPECTS[k]);
      if (gap <= orb) return { k, gap };
    }
    return null;
  }

  // Label with the chosen options, for the "criteria not met" line
  function describe(c, opts) {
    const { satMin, moonSextile } = { ...DEFAULTS, ...opts };
    if (c.id === "satBase") return `${c.label}: ${satMin}`;
    if (c.id === "moonOk" && moonSextile) return `${c.label}, or sextile`;
    return c.label;
  }

  function evaluate(me, them, orb, asc, opts) {
    const { satMin, moonSextile, satSq, satOpp } = { ...DEFAULTS, ...opts };
    const grid = {};
    let good = 0, bad = 0;
    for (const a of PLANETS) for (const b of PLANETS) {
      const s = aspect(me[a], them[b], orb);
      grid[a + b] = s;
      if (s && !uncounted(a, b, s.k)) GOOD.includes(s.k) ? good++ : bad++;
    }
    const hits = [], count = {}, sub = {};
    let score = 0;
    for (const r of RULES) {
      const pairs = r.a === r.b ? [[r.a, r.b]] : [[r.a, r.b], [r.b, r.a]];
      for (const [mine, theirs] of pairs) {
        const s = grid[mine + theirs];
        if (!s || !r.asp.includes(s.k)) continue;
        let pts = r.pts;
        // Cancer rising: the guide makes Moon trine Saturn the top priority
        if (r.id === "satBase" && r.a === "moon" && s.k === "trine" && asc != null && Math.floor(asc / 30) === 3) pts += 2;
        hits.push({ rule: r, mine, theirs, k: s.k, gap: s.gap, pts });
        count[r.id] = (count[r.id] || 0) + 1;
        if (r.sub) sub[r.sub] = (sub[r.sub] || 0) + 1;
        score += pts;
      }
    }
    const mutual = [];
    if (sub.marsVenus === 2) { mutual.push("marsVenus"); score += 3; }
    if (sub.venusMoon === 2) { mutual.push("venusMoon"); score += 2; }
    const n = (id) => count[id] || 0;
    // Unwanted aspects to Saturn, from either chart to the other
    const toSaturn = (list, k) => list.filter((p) => grid[p + "saturn"]?.k === k || grid["saturn" + p]?.k === k);
    const found = { satSq: toSaturn(satSq, "square"), satOpp: toSaturn(satOpp, "opp") };
    const pass = {
      satSq: !found.satSq.length, satOpp: !found.satOpp.length, satBase: n("satBase") >= satMin,
      marsMars: !n("marsMars"), attract: n("attract") >= 1, moonOk: n("moonOk") >= 1 || (moonSextile && n("moonSext") >= 1), balance: good > bad,
    };
    return { hits, mutual, score, good, bad, pass, found };
  }

  /* Goes through each day in [from, to] (whole UTC days), at noon in tz. */
  function search({ me, asc, from, to, orb, active, tz, ...opts }) {
    const crit = CRITERIA.filter((c) => active.includes(c.id));
    const days = [];
    for (let d = from; d <= to; d += 86400000) {
      const u = new Date(d);
      const ms = root.Astro.localToUTC(u.getUTCFullYear(), u.getUTCMonth() + 1, u.getUTCDate(), 12, 0, tz);
      const them = root.Astro.positions(ms);
      const e = evaluate(me, them, orb, asc, opts);
      const missed = crit.filter((c) => !e.pass[c.id]);
      const reached = ["saturn", "mars", "moon"].findIndex((s) => missed.some((c) => c.step === s));
      // reached: number of steps passed (0 to 3)
      days.push({ day: d, them, ...e, missed, reached: reached < 0 ? 3 : reached });
    }
    return days;
  }

  root.Regles = { RULES, CRITERIA, SATURN_LIST, DEFAULTS, PLANETS, ASPECTS, aspect, describe, evaluate, search };
})(typeof window === "undefined" ? globalThis : window);
