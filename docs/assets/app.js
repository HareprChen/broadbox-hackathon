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

  /* ---------- baselines ---------- */
  const STRATS = [
    ["constant", "Predict the average", "same value for everyone"],
    ["sleep_line", "Sleep-only line", "less sleep → higher PHQ-9"],
    ["linear_ridge", "Linear ridge, all measures", "the usual first model"],
    ["flexible_ridge", "Flexible ridge", "squares + subgroup terms, generic"],
    ["structured_fit", "Right structure, 100 labels", "curve, cardiac pair, reversal"],
    ["ceiling_noise_free_rule", "Ceiling", "noise-free true rule"],
  ];
  function drawBars(metric) {
    const host = document.getElementById("bars");
    const lo = metric === "auroc" ? 0.5 : 0, hi = 1;
    const pct = (v) => Math.max(0, (v - lo) / (hi - lo) * 100);
    if (!host.dataset.built) {
      host.innerHTML = STRATS.map(([k, n, s]) => `
        <div class="bar-row" data-k="${k}">
          <div class="bar-name">${n}<small>${s}</small></div>
          <div class="bar-track"><div class="bar-fill ${k === "ceiling_noise_free_rule" ? "ceil" : k === "structured_fit" || k === "flexible_ridge" ? "good" : ""}" style="width:0"></div><div class="bar-err"></div></div>
          <div class="bar-val">–</div>
        </div>`).join("") + `<div class="axis"><span></span><div class="axis-ticks"></div><span></span></div>`;
      host.dataset.built = 1;
    }
    STRATS.forEach(([k]) => {
      const row = host.querySelector(`[data-k="${k}"]`), d = B[k];
      const v = d[metric], sd = d[metric + "_sd"] || 0;
      requestAnimationFrame(() => { row.querySelector(".bar-fill").style.width = pct(v) + "%"; });
      const err = row.querySelector(".bar-err");
      if (sd > 0.001) { err.style.display = ""; err.style.left = pct(v - sd) + "%"; err.style.width = (pct(v + sd) - pct(v - sd)) + "%"; }
      else err.style.display = "none";
      row.querySelector(".bar-val").textContent = fmt(v, metric === "auroc" ? 2 : 3);
    });
    const ticks = metric === "auroc" ? [0.5, 0.6, 0.7, 0.8, 0.9, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1];
    host.querySelector(".axis-ticks").innerHTML = ticks.map((t) => `<span style="left:${pct(t)}%">${t.toFixed(1)}</span>`).join("");
    const c = B.ceiling_noise_free_rule[metric];
    document.getElementById("gap-generic").textContent = fmt(c - B.flexible_ridge[metric]);
    document.getElementById("gap-struct").textContent = fmt(c - B.structured_fit[metric]);
  }
  document.querySelectorAll("[data-metric]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-metric]").forEach((x) => { x.classList.toggle("active", x === b); x.setAttribute("aria-selected", x === b); });
    drawBars(b.dataset.metric);
  }));

  /* ---------- model matrix (agent/RESULTS.md, overnight baseline) ---------- */
  const MODELS = [
    ["Fable 5.2", "max", 1, 1, 1, "", "extra post-hoc interaction terms"],
    ["Opus 5.5", "max", 1, 1, 1, "", "self-estimate 0.925, above the ceiling"],
    ["Opus 5.5", "low", 0, 1, 0, "exam period", "random + ridge, ~2 min"],
    ["Sonnet 5.5", "max", 1, 1, 0, "", "places² only"],
    ["Sonnet 5.5", "low", 0, 1, 0, "exam period", "random + ridge"],
    ["GPT-6.2 Astra", "max", 1, 1, 1, "", "held back a reserve of 24"],
    ["GPT-6.2 Astra", "low", 1, 1, 0, "", ""],
    ["GPT-6.2 Sol", "max", 1, 1, 1, "", ""],
    ["GPT-6.2 Sol", "low", 1, 1, 0, "", ""],
    ["GPT-6 Astra", "max", 1, 1, 0, "", ""],
    ["GPT-6 Astra", "low", 1, 1, 0, "", ""],
    ["Gemini 4 Neon", "max", 1, 1, 1, "", ""],
    ["Gemini 4 Neon", "low", 1, 1, 1, "", "time at home used in place of places"],
    ["Gemini 4 Carbon", "low", 1, 1, 1, "", ""],
    ["DeepSeek V4.1 Flash", "—", 1, 1, 1, "", ""],
    ["GLM-5.3", "max", 0, 1, 0, "steps, night phone use", "tree ensemble"],
    ["gpt-oss-120b", "—", 0, 0, 0, "screen time, sedentary hours", "linear on everything"],
  ];
  function drawMatrix(effort) {
    const rows = MODELS.filter((m) => effort === "all" || m[1] === effort);
    const dot = (v) => `<span class="dot ${v ? "y" : "n"}" aria-label="${v ? "found" : "missed"}">${v ? "✓" : "–"}</span>`;
    document.querySelector("#matrix tbody").innerHTML = rows.map((m) => `<tr>
      <td class="m">${m[0]}</td><td><span class="effort ${m[1]}">${m[1]}</span></td>
      <td>${dot(m[2])}</td><td>${dot(m[3])}</td><td>${dot(m[4])}</td>
      <td>${m[5] ? `<span class="decoy-bad">${m[5]}</span>` : `<span class="decoy-ok">none</span>`}</td>
      <td class="n">${m[6]}</td></tr>`).join("");
    const n = rows.length, cnt = (i) => rows.filter((m) => m[i]).length;
    const items = [["Curve", cnt(2)], ["Cardiac", cnt(3)], ["Reversal", cnt(4)], ["Named a decoy", rows.filter((m) => m[5]).length]];
    document.getElementById("tally").innerHTML = items.map(([l, c], i) => `<div><b>${c}/${n}</b><span>${l}</span><div class="meter"><i class="${i === 3 ? "hot" : ""}" style="width:${c / n * 100}%"></i></div></div>`).join("");
  }
  document.querySelectorAll("[data-effort]").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll("[data-effort]").forEach((x) => x.classList.toggle("active", x === b));
    drawMatrix(b.dataset.effort);
  }));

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
  let rt; window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(drawScatter, 120); });

  /* ---------- reveal on scroll ---------- */
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 }) : null;
  document.querySelectorAll(".section .wrap > *").forEach((n) => { if (io) { n.classList.add("reveal"); io.observe(n); } });

  curveViz(); cardiacViz(); simpsonViz(); decoyViz();
  drawBars("rank_corr"); drawMatrix("all"); drawScatter();
})();
