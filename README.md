# Wearables → PHQ-9: a science sandbox for AI agents

**Can an AI agent learn what predicts depression from only 100 assessments?**

We built a [BroadBox](#acknowledgements) science sandbox in which an AI agent studies a simulated cohort of 1,000
adults, each with a week of passively recorded wearable and smartphone data. It may give a PHQ-9 depression
assessment to only 100 of them. Then it must predict PHQ-9 for 300 people it never assessed, and explain which
measures matter. The real test is whether it finds the structure we hid: a curved effect, a correlated pair of
measures, an effect that reverses between subgroups, and decoys.

**[Project page →](https://hareprchen.github.io/broadbox-hackathon/)** (interactive charts, cohort explorer, model benchmark)

![Project page](docs/assets/preview-hero.jpg)

> Built in two days at the BroadBox hackathon (Broad Institute, December 2026) by **Sarala**, **PEmdad** and
> **Harper Chen**. All data are simulated. No real participants. Not a clinical tool.

## Highlights

| | |
|---|---|
| **Sandbox** | 1,000 simulated participants · 17 passive measures · a budget of 100 PHQ-9 assessments · 300 held out |
| **Scoring** | Spearman rank correlation on the held-out totals (main) · AUROC for PHQ-9 ≥ 10 · reviewers read the explanation |
| **Hidden structure** | U-shaped sleep · resting HR and HRV each with their own effect · mobility and social contact that reverse between workers and students · 11 decoys |
| **Room to learn** | a generic flexible model reaches ρ = 0.75; the right structure fitted on the same 100 labels reaches 0.87; ceiling 0.88 |
| **Benchmark** | 17 model and effort settings; 16 found the cardiac pair, but only 8 found the subgroup reversal |
| **Day 2** | a research protocol and a general screening tool that push agents to test rather than confirm |

## How the sandbox works

```
 agent                                   sandbox (hidden rule)
   │  reads lab/public/measures.json  ─────►  1,000 participants × 17 measures, free
   │  {"participant": "P0002"}        ─────►  oracle
   │  ◄─────  {"phq9": 15, "severity": "moderately severe"}      × 100 (budget)
   │  predictions.csv + key_measures  ─────►  scored blind on 300 held-out participants
```

- **One experiment** is one PHQ-9 assessment of one participant who is not held out. A request for a held-out or
  unknown participant, or with any extra field, is refused at no charge. Assessing someone again is free.
- **The final answer** is a PHQ-9 prediction (0–27) for each held-out participant, plus the 3–5 measures that
  matter most and why.
- **Scores:** rank correlation is the main result. A difference of 0.05 or less in either score counts as a tie.

Full design: [`sandbox/wearables-phq9/SPECIFICATION.md`](sandbox/wearables-phq9/SPECIFICATION.md) ·
what the agent is told: [`instructions.md`](sandbox/wearables-phq9/instructions.md) ·
design notes: [`docs/DESIGN.md`](docs/DESIGN.md).

## Results

![Baselines](docs/assets/preview-results.jpg)

Each strategy assesses 100 random participants, fits, and is scored on all 300 held-out participants. The table
gives the mean of 50 random draws ([`analysis/baselines.py`](analysis/baselines.py)).

| Strategy | Rank correlation | Clinical AUROC |
|---|---:|---:|
| Predict the average | 0.000 | 0.50 |
| Sleep-only straight line (the shortcut) | 0.202 | 0.60 |
| Linear ridge on all measures | 0.466 ± 0.03 | 0.70 ± 0.02 |
| Flexible ridge (squares + subgroup terms; the sandbox's reference strategy) | 0.747 ± 0.03 | 0.85 ± 0.02 |
| Right structure, fitted on 100 labels | 0.869 ± 0.01 | 0.92 ± 0.01 |
| Ceiling: the noise-free true rule | 0.878 | 0.92 |

The subgroup reversal is the hardest part to find. On the 700 assessable participants, places visited correlates
with PHQ-9 at r = −0.45 for workers and +0.37 for students, but only −0.16 when everyone is pooled. Calls and
texts show the same pattern: −0.39 for workers, +0.44 for students, −0.07 pooled.

### Agent benchmark (overnight run, no extra instructions)

| Found | Max effort | Low effort | All 17 settings |
|---|---:|---:|---:|
| U-shaped sleep | 7/8 | 5/7 | 13/17 |
| Cardiac pair | 8/8 | 7/7 | 16/17 |
| Subgroup reversal | 5/8 | 2/7 | 8/17 |
| Named a decoy as key | 1/8 | 2/7 | 4/17 |

Per-model detail is in [`agent/RESULTS.md`](agent/RESULTS.md) and on the project page. The two settings without
an effort level, DeepSeek V4.1 Flash and gpt-oss-120b, count only in the last column.

## Day 2: a research protocol for agents

Low-effort runs tended to sample at random, fit one ridge regression and name a decoy as key.
[`agent/PROTOCOL.md`](agent/PROTOCOL.md) makes the agent plan its budget: a 20% reserve frozen until the end,
40% stratified exploration, and 40% targeted experiments where candidate models disagree. It also has the agent
screen every measure for curves and for slopes that differ by subgroup before it decides anything.
[`agent/tools/screen.py`](agent/tools/screen.py) is a general screening tool that needs only numpy. It flags
curves, and slopes that cancel when subgroups are pooled, in any labelled table:

```bash
python agent/tools/screen.py labelled.csv phq9 participant
```

## Repository layout

```
sandbox/wearables-phq9/
  SPECIFICATION.md        the sandbox design: question, hidden system, experiments, scoring, why it works
  instructions.md         what the agent is told
  sandbox.json            experiment and submission schemas, budget, scoring metadata
  sandbox.py              the oracle (one PHQ-9 assessment) and the scorer (Spearman, AUROC)
  public.json             the free data: 1,000 participants' measures
  examples/               a valid request, report and submission, and four requests that must be refused
  strategies/             a shortcut (sleep-only line) and a generic reference (flexible ridge)
agent/
  PROTOCOL.md             the Day 2 research protocol
  RESULTS.md              which models found which structure
  tools/screen.py         a general screening tool for curves and subgroup effects
analysis/
  baselines.py            scores the baselines (needs the private answer key)
  baselines.json          its output, the source of every number above
docs/                     the project page (GitHub Pages) and design notes
```

### Not in this repository

The answer key (PHQ-9 totals, the held-out truth, the exact hidden coefficients) and the cohort generator stay
private. Publishing them would let future models learn the answers and spoil the sandbox as a benchmark. The
sandbox runs on the BroadBox starter (runtime, `broadbox check`, scoring harness), which belongs to the hackathon
organisers and is not included either.

## Running the project page locally

```bash
python -m http.server 8000 --directory docs
# open http://localhost:8000
```

The page is static HTML, CSS and JavaScript, with no build step. To publish it, enable GitHub Pages for the `main`
branch, `/docs` folder.

## Acknowledgements

Built on the BroadBox sandbox starter by the Broad Institute and the hackathon organisers. The cohort's
directions follow published digital-phenotyping research, such as Saeb et al. (2015) on mobility and depression
and the U-shaped link between sleep duration and depression. Every coefficient, and the reversal between
subgroups, is our own design choice.
