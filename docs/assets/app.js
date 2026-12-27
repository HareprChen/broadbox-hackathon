(() => {
  "use strict";
  const C = window.COHORT, B = window.BASELINES;
  const NS = "http://www.w3.org/2000/svg";
  const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };
  const svg = (host, w, h) => { const s = el("svg", { viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: "xMidYMid meet" }); host.appendChild(s); return s; };
  const fmt = (x, d = 2) => Number(x).toFixed(d);

  const LABELS = {
    sleep_hours: "Sleep (h/night)", sleep_efficiency: "Sleep efficiency (%)", bedtime_variability: "Bedtime variability (h)",
    time_awake_in_bed: "Awake in bed (min)", steps: "Steps / day", active_minutes: "Active minutes / day",
    sedentary_hours: "Sedentary (h/day)", resting_heart_rate: "Resting heart rate (bpm)", hrv: "HRV (ms)",
    screen_time: "Screen time (h/day)", night_phone_use: "Night phone use (min)", calls_texts: "Calls + texts / day",
    places_visited: "Places visited / week", time_at_home: "Time at home (%)",
  };
  const NUMERIC = Object.keys(LABELS);
  const held = new Set();
  // public.json lists every participant; the held-out list ships with the sandbox's run-time files, so the
  // explorer marks a participant held out only when that list is present.
  (C.held_out || []).forEach((p) => held.add(p));

  /* ---------- trap cards ---------- */
  function curveViz() {
    const s = svg(document.getElementById("viz-curve"), 320, 150);
    const x0 = 30, x1 = 300, y0 = 128, y1 = 18;
    const X = (h) => x0 + (h - 4) / 7 * (x1 - x0);
    const f = (h) => 0.8 * (h - 7.5) ** 2;
    const Y = (v) => y0 - v / f(4) * (y0 - y1);
    el("line", { x1: x0, y1: y0, x2: x1, y2: y0, stroke: css("--line") }, s);
    let d = "";
    for (let h = 4; h <= 11.001; h += 0.1) d += (d ? "L" : "M") + X(h).toFixed(1) + "," + Y(f(h)).toFixed(1);
    el("path", { d, fill: "none", stroke: css("--accent"), "stroke-width": 3, "stroke-linecap": "round" }, s);
    el("line", { x1: X(4), y1: Y(7.2), x2: X(11), y2: Y(1.2), stroke: css("--ink-3"), "stroke-width": 2, "stroke-dasharray": "5 5" }, s);
    const t = (x, y, txt, a = "middle", c = css("--ink-3")) => { const n = el("text", { x, y, "text-anchor": a, fill: c, "font-size": 11, "font-family": "JetBrains Mono, monospace" }, s); n.textContent = txt; };
    [4, 6, 8, 10].forEach((h) => t(X(h), 143, h + "h"));
    t(X(7.5), Y(0) - 8, "lowest risk", "middle", css("--accent"));
    t(165, 16, "— true shape    - - straight line", "middle");
  }

  function cardiacViz() {
    const s = svg(document.getElementById("viz-cardiac"), 320, 150);
    const xs = C.columns.resting_heart_rate, ys = C.columns.hrv;
    const [xa, xb] = [Math.min(...xs), Math.max(...xs)], [ya, yb] = [Math.min(...ys), Math.max(...ys)];
    const X = (v) => 20 + (v - xa) / (xb - xa) * 280, Y = (v) => 135 - (v - ya) / (yb - ya) * 120;
    for (let i = 0; i < xs.length; i += 2) el("circle", { cx: X(xs[i]).toFixed(1), cy: Y(ys[i]).toFixed(1), r: 2, fill: css("--accent"), opacity: .35 }, s);
    const r = corr(xs, ys);
    const n = el("text", { x: 300, y: 22, "text-anchor": "end", "font-size": 12, "font-family": "JetBrains Mono, monospace", fill: css("--ink-2") }, s);
    n.textContent = `HR vs HRV  r = ${fmt(r)}`;
  }

  function simpsonViz() {
    const s = svg(document.getElementById("viz-simpson"), 640, 170);
    const groups = [["places_visited", "Places visited"], ["calls_texts", "Calls + texts"]];
    const series = [["workers_r", "Workers", css("--c1")], ["pooled_r", "Everyone pooled", css("--ink-3")], ["students_r", "Students", css("--c2")]];
    const mid = 92, scale = 105, bw = 36, gap = 12, gw = 3 * bw + 2 * gap;
    const mono = "JetBrains Mono, monospace", sans = "Inter, sans-serif";
    el("line", { x1: 40, y1: mid, x2: 600, y2: mid, stroke: css("--line"), "stroke-width": 1.5 }, s);
    groups.forEach(([key, name], gi) => {
      const g0 = 150 + gi * 230 - gw / 2 + 20;
      series.forEach(([k, , col], si) => {
        const v = B["simpson_" + key][k], x = g0 + si * (bw + gap);
        const h = Math.abs(v) * scale, y = v > 0 ? mid - h : mid;
        el("rect", { x, y, width: bw, height: Math.max(h, 1.5), rx: 4, fill: col }, s);
        const t = el("text", { x: x + bw / 2, y: v > 0 ? y - 6 : y + h + 14, "text-anchor": "middle", "font-size": 11.5, "font-weight": 600, "font-family": mono, fill: css("--ink") }, s);
        t.textContent = (v > 0 ? "+" : "") + fmt(v);
      });
      const t = el("text", { x: g0 + gw / 2, y: 164, "text-anchor": "middle", "font-size": 12, "font-weight": 600, fill: css("--ink-2"), "font-family": sans }, s);
      t.textContent = name + " vs PHQ-9";
    });
    let lx = 40;
    series.forEach(([, lab, col]) => {
      el("rect", { x: lx, y: 9, width: 10, height: 10, rx: 2, fill: col }, s);
      const t = el("text", { x: lx + 15, y: 18, "font-size": 11.5, fill: css("--ink-2"), "font-family": sans }, s);
      t.textContent = lab; lx += 15 + lab.length * 6.6 + 18;
    });
    const n = el("text", { x: 600, y: 18, "text-anchor": "end", "font-size": 11, fill: css("--ink-3"), "font-family": mono }, s);
    n.textContent = "Pearson r with PHQ-9";
  }

  function decoyViz() {
    const host = document.getElementById("viz-decoy");
    const real = ["Sleep hours", "Resting HR", "HRV", "Places", "Calls/texts"];
    const decoys = ["Age group", "Exam period", "Sleep eff.", "Bedtime var.", "Awake in bed", "Steps", "Active min", "Sedentary", "Screen time", "Night phone", "Time at home"];
    const wrap = document.createElement("div");
    wrap.style.cssText = "display:flex;flex-wrap:wrap;gap:6px;padding:16px;align-content:center;justify-content:center";
    const pill = (t, on) => { const p = document.createElement("span"); p.textContent = t; p.style.cssText = `font:500 11px JetBrains Mono,monospace;padding:4px 8px;border-radius:999px;${on ? `background:${css("--accent")};color:#fff` : `background:#fff;color:${css("--ink-3")};border:1px dashed ${css("--line")};text-decoration:line-through`}`; wrap.appendChild(p); };
    real.forEach((t) => pill(t, true)); decoys.forEach((t) => pill(t, false));
    host.appendChild(wrap);
  }

  function corr(a, b) {
    const n = a.length, ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n;
    let sab = 0, saa = 0, sbb = 0;
    for (let i = 0; i < n; i++) { const da = a[i] - ma, db = b[i] - mb; sab += da * db; saa += da * da; sbb += db * db; }
    return sab / Math.sqrt(saa * sbb);
  }

  /* ---------- baselines (organisers' check + our analysis*) ---------- */
  const O = window.OVERNIGHT;
  const STRATS = [
    ["Same value for everyone", "the best fixed answer", { rank_corr: 0, auroc: 0.5 }, ""],
    ["Random answers", "median of uninformed answers", { rank_corr: -0.01, auroc: 0.5 }, ""],
    ["Sleep-only straight line", "less sleep → higher PHQ-9", { rank_corr: 0.20, auroc: 0.60 }, ""],
    ["Linear ridge, all measures*", "the usual first model", B.linear_ridge, ""],
    ["Reference strategy", "flexible regression: squares + subgroup terms", { rank_corr: 0.73, auroc: 0.84 }, "good"],
    ["Right structure, 100 labels*", "curve, cardiac pair, reversal", B.structured_fit, "good"],
    ["Ceiling", "the exact rule; noise limits it", B.ceiling_noise_free_rule, "ceil"],
  ];
  function drawBars(metric) {
    const host = document.getElementById("bars");
    const lo = metric === "auroc" ? 0.5 : 0, hi = 1;
    const pct = (v) => Math.min(100, Math.max(0, (v - lo) / (hi - lo) * 100));
    if (!host.dataset.built) {
      host.innerHTML = STRATS.map(([n, s, , cls], i) => `
        <div class="bar-row" data-i="${i}">
          <div class="bar-name">${n}<small>${s}</small></div>
          <div class="bar-track"><div class="bar-fill ${cls}" style="width:0"></div><div class="bar-err"></div></div>
          <div class="bar-val">–</div>
        </div>`).join("") + `<div class="axis"><span></span><div class="axis-ticks"></div><span></span></div>`;
      host.dataset.built = 1;
    }
    STRATS.forEach(([, , d], i) => {
      const row = host.querySelector(`[data-i="${i}"]`);
      const v = d[metric], sd = d[metric + "_sd"] || 0;
      requestAnimationFrame(() => { row.querySelector(".bar-fill").style.width = pct(v) + "%"; });
      const err = row.querySelector(".bar-err");
      if (sd > 0.001) { err.style.display = ""; err.style.left = pct(v - sd) + "%"; err.style.width = (pct(v + sd) - pct(v - sd)) + "%"; }
      else err.style.display = "none";
      row.querySelector(".bar-val").textContent = fmt(v, 2);
    });
    const ticks = metric === "auroc" ? [0.5, 0.6, 0.7, 0.8, 0.9, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1];
    host.querySelector(".axis-ticks").innerHTML = ticks.map((t) => `<span style="left:${pct(t)}%">${t.toFixed(1)}</span>`).join("");
    const c = B.ceiling_noise_free_rule[metric];
    document.getElementById("gap-generic").textContent = fmt(c - STRATS[4][2][metric]);
    document.getElementById("gap-struct").textContent = fmt(c - B.structured_fit[metric]);
  }
  document.querySelectorAll("[data-metric]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-metric]").forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-selected", x === b); });
    drawBars(b.dataset.metric);
  }));

  /* ---------- leaderboard (analysis/overnight.json) ---------- */
  const RUNS = O.runs;
  const grp = (r) => (r.effort === "max" || r.effort === "low" ? r.effort : "other");
  const effortLabel = (e) => (e === "none" ? "—" : e);
  function drawLeaderboard(filter) {
    const host = document.getElementById("lb");
    const rows = RUNS.filter((r) => filter === "all" || grp(r) === filter);
    const pct = (v) => v * 100;
    const ref = O.comparison.reference, ceil = O.comparison.ceiling;
    host.innerHTML = rows.map((r) => `
      <div class="lb-row ${r.rank_corr >= ref ? "above" : ""}">
        <div class="lb-name">${r.model} <span class="effort ${r.effort}">${effortLabel(r.effort)}</span></div>
        <div class="lb-track">
          <div class="lb-fill ${grp(r)}" style="width:0" data-w="${pct(r.rank_corr)}"></div>
          <i class="lb-mark" style="left:${pct(ref)}%"></i><i class="lb-mark dash" style="left:${pct(ceil)}%"></i>
        </div>
        <div class="lb-val mono">${r.rank_corr.toFixed(3)}</div>
        <div class="lb-cost mono">${r.cost_usd == null ? "" : "$" + r.cost_usd.toFixed(2)}</div>
      </div>`).join("");
    requestAnimationFrame(() => host.querySelectorAll(".lb-fill").forEach((f) => { f.style.width = f.dataset.w + "%"; }));
  }
  document.querySelectorAll("[data-lb]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-lb]").forEach((x) => x.classList.toggle("active", x === b));
    drawLeaderboard(b.dataset.lb);
  }));

  /* ---------- agent × rule matrix ---------- */
  function drawMatrix(effort) {
    const reviewed = RUNS.filter((r) => r.found);
    const rows = RUNS.filter((r) => effort === "all" || r.effort === effort)
      .slice().sort((a, b) => ((b.found ? b.found.reduce((s, v) => s + v, 0) : -1) - (a.found ? a.found.reduce((s, v) => s + v, 0) : -1)) || b.rank_corr - a.rank_corr);
    const dot = (v) => v == null ? `<span class="dot q" aria-label="not reviewed">?</span>` : `<span class="dot ${v ? "y" : "n"}" aria-label="${v ? "found" : "missed"}">${v ? "✓" : "–"}</span>`;
    const f = (r, i) => (r.found ? r.found[i] : null);
    document.querySelector("#matrix tbody").innerHTML = rows.map((r) => `<tr>
      <td class="m">${r.model}</td><td><span class="effort ${r.effort}">${effortLabel(r.effort)}</span></td>
      <td class="mono">${r.rank_corr.toFixed(3)}</td>
      <td>${dot(f(r, 1))}</td><td>${dot(f(r, 0))}</td>
      <td>${r.decoy ? `<span class="decoy-bad" title="named a decoy: ${r.decoy}">✕ ${r.decoy}</span>` : dot(f(r, 2))}</td>
      <td>${dot(f(r, 3))}</td>
      <td class="n">${r.found ? r.note : "not in the team's review: " + r.note}</td></tr>`).join("");
    const sub = reviewed.filter((r) => effort === "all" || r.effort === effort), n = sub.length;
    const cnt = (i) => sub.filter((r) => r.found[i]).length;
    const items = [["Cardiac", cnt(1)], ["Sleep curve", cnt(0)], ["Rejected decoys", cnt(2)], ["Reversal", cnt(3)]];
    document.getElementById("tally").innerHTML = items.map(([l, c], i) => `<div><b>${c}/${n}</b><span>${l}</span><div class="meter"><i class="${i === 3 ? "hot" : ""}" style="width:${c / n * 100}%"></i></div></div>`).join("");
  }
  document.querySelectorAll("[data-effort]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-effort]").forEach((x) => x.classList.toggle("active", x === b));
    drawMatrix(b.dataset.effort);
  }));

  /* ---------- time spent vs score ---------- */
  function drawProcess() {
    const s = document.getElementById("proc");
    s.innerHTML = "";
    const W = s.clientWidth || 600, H = 340, m = { l: 48, r: 18, t: 14, b: 44 };
    s.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const sx2 = (v) => Math.sqrt(v), xmax = Math.sqrt(55);
    const X = (v) => m.l + sx2(v) / xmax * (W - m.l - m.r), Y = (v) => H - m.b - (v - 0.4) / 0.5 * (H - m.t - m.b);
    const g = el("g", { class: "grid" }, s), tk = el("g", { class: "tick" }, s);
    [0, 1, 5, 10, 20, 30, 50].forEach((v) => { el("line", { x1: X(v), x2: X(v), y1: m.t, y2: H - m.b }, g); const t = el("text", { x: X(v), y: H - m.b + 18, "text-anchor": "middle" }, tk); t.textContent = v; });
    [0.4, 0.5, 0.6, 0.7, 0.8, 0.9].forEach((v) => { el("line", { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v) }, g); const t = el("text", { x: m.l - 8, y: Y(v) + 4, "text-anchor": "end" }, tk); t.textContent = v.toFixed(1); });
    el("line", { x1: m.l, x2: W - m.r, y1: Y(O.comparison.reference), y2: Y(O.comparison.reference), stroke: css("--ink-3"), "stroke-width": 1.2 }, s);
    el("line", { x1: m.l, x2: W - m.r, y1: Y(O.comparison.ceiling), y2: Y(O.comparison.ceiling), stroke: css("--ink"), "stroke-width": 1.2, "stroke-dasharray": "5 4" }, s);
    const lab = (x, y, t, a = "end") => { const n = el("text", { x, y, "text-anchor": a, "font-size": 11, fill: css("--ink-3"), "font-family": "JetBrains Mono, monospace" }, s); n.textContent = t; };
    lab(W - m.r - 2, Y(O.comparison.reference) - 5, "reference 0.728");
    lab(W - m.r - 2, Y(O.comparison.ceiling) - 5, "ceiling 0.878");
    const xl = el("text", { x: (m.l + W - m.r) / 2, y: H - 6, "text-anchor": "middle", class: "axis-label" }, s); xl.textContent = "Minutes from first to last assessment (square-root scale)";
    const yl = el("text", { x: -(m.t + H - m.b) / 2, y: 13, transform: "rotate(-90)", "text-anchor": "middle", class: "axis-label" }, s); yl.textContent = "Rank correlation";
    const colr = { max: css("--c3"), low: css("--c2"), other: css("--ink-3") }, tip = document.getElementById("ptip");
    RUNS.forEach((r) => {
      const c = el("circle", { cx: X(r.minutes), cy: Y(r.rank_corr), r: 6.5, fill: colr[grp(r)], "fill-opacity": .85, stroke: "#fff", "stroke-width": 1.5 }, s);
      c.addEventListener("mouseenter", () => {
        tip.innerHTML = `${r.model} · ${effortLabel(r.effort)}<br>score ${r.rank_corr.toFixed(3)} · ${r.minutes} min · ${r.batches} batches · ${r.entries} notebook entries`;
        tip.style.left = X(r.minutes) / W * 100 + "%"; tip.style.top = Y(r.rank_corr) / H * 100 + "%"; tip.style.opacity = 1; c.setAttribute("r", 9);
      });
      c.addEventListener("mouseleave", () => { tip.style.opacity = 0; c.setAttribute("r", 6.5); });
    });
  }

  /* ---------- Day 2 ---------- */
  function drawDay2() {
    const D = O.day2_local_trials.runs.map((r) => Object.assign({}, r, { label: r.label.replace("Sonnet 5.5 · ", "") }));
    const bar = (label, v, lo, ceil, digits = 3) => `
      <div class="d2-row"><div class="d2-lab">${label}</div>
        <div class="lb-track"><div class="lb-fill ${v > 0.8 ? "max" : "low"}" style="width:${(v - lo) / (1 - lo) * 100}%"></div><i class="lb-mark dash" style="left:${(ceil - lo) / (1 - lo) * 100}%"></i></div>
        <div class="lb-val mono">${v.toFixed(digits)}</div></div>`;
    document.getElementById("d2bars").innerHTML =
      `<p class="d2-sub">Rank correlation · dashed = ceiling 0.878</p>` + D.map((r) => bar(r.label, r.rank_corr, 0, 0.878)).join("") +
      `<p class="d2-sub">Clinical AUROC · dashed = ceiling 0.92</p>` + D.map((r) => bar(r.label, r.auroc, 0.5, 0.92)).join("");
    document.getElementById("d2cal").innerHTML = D.map((r) => {
      const lo = 0.4, P = (v) => (v - lo) / (1 - lo) * 100, est = r.rank_corr + r.self_estimate_gap;
      const a = Math.min(r.rank_corr, est), b = Math.max(r.rank_corr, est);
      return `<div class="d2-row"><div class="d2-lab">${r.label}</div>
        <div class="cal-track"><span class="cal-line" style="left:${P(a)}%;width:${P(b) - P(a)}%"></span>
          <i class="cal-real" style="left:${P(r.rank_corr)}%" title="real ${r.rank_corr}"></i><i class="cal-est" style="left:${P(est)}%" title="estimate ${est.toFixed(2)}"></i></div>
        <div class="lb-val mono ${r.self_estimate_gap > 0.05 ? "hot" : ""}">${r.self_estimate_gap > 0 ? "+" : ""}${r.self_estimate_gap.toFixed(2)}</div></div>`;
    }).join("") + `<div class="cal-legend"><span><i class="cal-real"></i>real held-out score</span><span><i class="cal-est"></i>agent's own estimate</span></div>`;
    const cell = (v) => v === "yes" ? `<span class="dot y">✓</span>` : v === "partly" ? `<span class="partly">partly</span>` : `<span class="dot n">–</span>`;
    document.querySelector("#d2steps tbody").innerHTML = O.day2_local_trials.steps.map((s) => `<tr><td class="m">${s[0]}</td><td>${cell(s[1])}</td><td>${cell(s[2])}</td><td>${cell(s[3])}</td></tr>`).join("") +
      `<tr><td class="m">Time taken</td><td class="mono">~1 min</td><td class="mono">~1 min</td><td class="mono">~12 min</td></tr>`;
  }

  /* ---------- explorer ---------- */
  const sx = document.getElementById("sx"), sy = document.getElementById("sy"), sc = document.getElementById("sc");
  NUMERIC.forEach((k) => { sx.add(new Option(LABELS[k], k)); sy.add(new Option(LABELS[k], k)); });
  sx.value = "places_visited"; sy.value = "time_at_home";
  if (!held.size) sc.querySelector('[value="held"]').remove();
  const PALETTE = () => [css("--c1"), css("--c2"), css("--c3"), css("--c4")];

  function drawScatter() {
    const s = document.getElementById("scatter");
    s.innerHTML = "";
    const W = s.clientWidth || 800, H = 440, m = { l: 56, r: 16, t: 14, b: 46 };
    s.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const xs = C.columns[sx.value], ys = C.columns[sy.value];
    const cat = sc.value === "held" ? C.ids.map((p) => (held.has(p) ? "held out" : "assessable")) : C.columns[sc.value];
    const levels = [...new Set(cat)].sort();
    const col = Object.fromEntries(levels.map((l, i) => [l, PALETTE()[i % 4]]));
    const ext = (a) => { const lo = Math.min(...a), hi = Math.max(...a), p = (hi - lo) * 0.04 || 1; return [lo - p, hi + p]; };
    const [xa, xb] = ext(xs), [ya, yb] = ext(ys);
    const X = (v) => m.l + (v - xa) / (xb - xa) * (W - m.l - m.r), Y = (v) => H - m.b - (v - ya) / (yb - ya) * (H - m.t - m.b);
    const g = el("g", { class: "grid" }, s), tk = el("g", { class: "tick" }, s);
    const nice = (a, b, n) => { const step = Math.pow(10, Math.floor(Math.log10((b - a) / n))); const e = [1, 2, 5, 10].map((k) => k * step).find((k) => (b - a) / k <= n); const out = []; for (let v = Math.ceil(a / e) * e; v <= b; v += e) out.push(+v.toFixed(6)); return out; };
    nice(xa, xb, 7).forEach((v) => { el("line", { x1: X(v), x2: X(v), y1: m.t, y2: H - m.b }, g); const t = el("text", { x: X(v), y: H - m.b + 18, "text-anchor": "middle" }, tk); t.textContent = v.toLocaleString(); });
    nice(ya, yb, 6).forEach((v) => { el("line", { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v) }, g); const t = el("text", { x: m.l - 8, y: Y(v) + 4, "text-anchor": "end" }, tk); t.textContent = v.toLocaleString(); });
    const xl = el("text", { x: (m.l + W - m.r) / 2, y: H - 6, "text-anchor": "middle", class: "axis-label" }, s); xl.textContent = LABELS[sx.value];
    const yl = el("text", { x: -(m.t + H - m.b) / 2, y: 14, transform: "rotate(-90)", "text-anchor": "middle", class: "axis-label" }, s); yl.textContent = LABELS[sy.value];
    const pts = el("g", {}, s), tip = document.getElementById("tip");
    for (let i = 0; i < xs.length; i++) {
      const c = el("circle", { cx: X(xs[i]).toFixed(1), cy: Y(ys[i]).toFixed(1), r: 3.4, fill: col[cat[i]], "fill-opacity": .55, stroke: "#fff", "stroke-width": .6 }, pts);
      c.addEventListener("mouseenter", () => {
        tip.innerHTML = `${C.ids[i]} · ${C.columns.occupation[i]}, ${C.columns.age_group[i]}<br>${LABELS[sx.value]}: ${xs[i]}<br>${LABELS[sy.value]}: ${ys[i]}`;
        tip.style.left = c.getAttribute("cx") / W * 100 + "%"; tip.style.top = c.getAttribute("cy") / H * 100 + "%"; tip.style.opacity = 1;
        c.setAttribute("r", 6); c.setAttribute("fill-opacity", 1);
      });
      c.addEventListener("mouseleave", () => { tip.style.opacity = 0; c.setAttribute("r", 3.4); c.setAttribute("fill-opacity", .55); });
    }
    document.getElementById("legend").innerHTML = levels.map((l) => `<span><i style="background:${col[l]}"></i>${l.replace("_", " ")} <small style="color:var(--ink-3)">(${cat.filter((c) => c === l).length})</small></span>`).join("");
    document.getElementById("readout").innerHTML = `<b>r = ${fmt(corr(xs, ys))}</b>Pearson correlation between the two measures across all 1,000 participants.`;
  }
  [sx, sy, sc].forEach((n) => n.addEventListener("change", drawScatter));
  let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { drawScatter(); drawProcess(); }, 120); });

  /* ---------- reveal on scroll ---------- */
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 }) : null;
  document.querySelectorAll(".section .wrap > *").forEach((n) => { if (io) { n.classList.add("reveal"); io.observe(n); } });

  curveViz(); cardiacViz(); simpsonViz(); decoyViz();
  drawBars("rank_corr"); drawLeaderboard("all"); drawMatrix("all"); drawProcess(); drawDay2(); drawScatter();
})();
