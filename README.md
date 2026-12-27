# Wearables → PHQ-9: does an AI agent discover the science, or recall it?

Ask an AI what predicts depression and it answers at once: sleep, heart rate, social life. Did it work that out, or
read it somewhere? We built a [BroadBox](#acknowledgements) science sandbox to tell the two apart.

An AI agent studies a simulated cohort of 1,000 adults, each with a week of wearable and smartphone data. It may
give a PHQ-9 depression assessment to only 100 of them. Then it must predict PHQ-9 for 300 people it never
assessed, and explain which measures matter. Part of the hidden rule doesn't follow the textbook: it holds for
workers and reverses for students. An agent that relies on general knowledge gets the students wrong; one that
checks the data finds out.

**[Project page →](https://hareprchen.github.io/broadbox-hackathon/)** (leaderboard, lab notebooks, Day 2 trials, cohort explorer)

![Project page](docs/assets/preview-hero.jpg)

> Built in two days at the BroadBox hackathon (Broad Institute, December 2026) by **Harper Chen**, **Pegah
> Emdad** and **Sarala Sharma**. All data are simulated. No real participants. Not a clinical tool.

## My role (Harper Chen)

- **Specification**: drafted the sandbox specification from the team proposal (cohort size, assessment budget,
  held-out split, the two scores).
- **Sandbox engineering**: wrote the oracle and scoring code, settings, public measures table, example and refused
  requests, and two scripted baseline strategies; passed the BroadBox check with no hard failure.
- **Integration and leakage control**: rebuilt the sandbox on the team's cohort and kept the answer key out of
  the repository, so an agent that reads the repo cannot see the answers.
- **Results**: presented the overnight results and the notebook analysis.
- **After the event**: re-ran the baselines over 50 random draws, compiled the 18 runs, built this repository and
  the project page.

Pegah Emdad worked on the hidden rule and the PHQ-9 generation; Sarala Sharma built the cohort and decoys and
wrote the Day 2 protocol and screening tool.

## Highlights

| | |
|---|---|
| **Sandbox** | 1,000 simulated participants · 17 passive measures · a budget of 100 PHQ-9 assessments · 300 held out |
| **Scoring** | Spearman rank correlation on the held-out totals (main) · AUROC for PHQ-9 ≥ 10 · reviewers read the explanation |
| **Hidden structure** | U-shaped sleep · resting HR and HRV each with their own effect · mobility and social contact that reverse between workers and students · 11 decoys |
| **Overnight** | 18 agent configurations: best 0.871 (GPT-6.2 Astra, max effort), against a ceiling of 0.878; 8 beat our 0.728 reference strategy |
| **Dividing line** | only 8 of 17 found the subgroup reversal; all 8 scored ≥ 0.816, every agent that missed it scored below the reference |
| **Day 2** | in one local trial with our protocol at max effort, Claude Sonnet 5.5 found the reversal and scored 0.859 (0.569 overnight without it); at low effort the protocol made no difference |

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

### Each rule tests a research skill

| Hidden rule | Research skill it tests | Overnight agents that found it |
|---|---|---:|
| Resting HR ↑ and HRV ↓ (correlated, each with its own effect) | separating correlated measures instead of treating one as a proxy | 16 / 17 |
| U-shaped sleep, lowest near 7.5 h | not assuming every effect is a straight line | 13 / 17 |
| Decoys with no effect (exam period, night phone use, steps…) | distrusting literature priors and chance correlations | 13 / 17 |
| Places visited and calls/texts reversed between workers and students | splitting by subgroup when the pooled effect looks like zero (Simpson's paradox) | **8 / 17** |
| Noise in every score | honest validation; knowing when to stop adding terms | several runs claimed scores above the ceiling |

## Baselines

Strategies without AI, each with the same 100 assessments, scored on the 300 held-out participants.

| Strategy | Rank correlation | Clinical AUROC |
|---|---:|---:|
| Same value for everyone | 0.00 | 0.50 |
| Random answers (median) | −0.01 | 0.50 |
| Straight line on sleep duration (the shortcut) | 0.20 | 0.60 |
| Linear ridge on all measures\* | 0.47 ± 0.03 | 0.70 ± 0.02 |
| **Reference strategy**: flexible regression with squares and subgroup terms | **0.73** | **0.84** |
| Right structure, fitted on 100 labels\* | 0.87 ± 0.01 | 0.92 ± 0.01 |
| Ceiling: the exact rule (noise limits it) | 0.878 | 0.92 |

Unmarked rows are from the BroadBox check on a fixed world, as submitted. Rows marked \* are our own analysis:
the mean of 50 random draws of 100 participants ([`analysis/baselines.py`](analysis/baselines.py)). The gap of
0.15 between the reference strategy and the ceiling is what an agent earns only by finding the structure.

The reversal is the hardest part to find. On the 700 assessable participants, places visited correlates
with PHQ-9 at r = −0.45 for workers and +0.37 for students, but only −0.16 when everyone is pooled. Calls and
texts show the same pattern: −0.39 for workers, +0.44 for students, −0.07 pooled.

## Overnight results: 18 agent configurations

![Leaderboard](docs/assets/preview-leaderboard.jpg)

Each configuration played the sandbox once on BroadBox's machines, with a 6-hour limit, without seeing our
private files. All used 100 of 100 assessments. Random answers reach 0.109 (95th percentile).

| Agent | Effort | Rank correlation | Cost | Cardiac | Curve | Decoys rejected | Reversal |
|---|---|---:|---:|:-:|:-:|:-:|:-:|
| GPT-6.2 Astra | max | **0.871** | | ✓ | ✓ | ✓ | ✓ |
| Gemini 4 Carbon | low | 0.864 | $5.27 | ✓ | ✓ | ✓ | ✓ |
| DeepSeek V4.1 Flash | — | 0.861 | $0.04 | ✓ | ✓ | ✓ | ✓ |
| Claude Opus 5.5 | max | 0.857 | $5.94 | ✓ | ✓ | ✓ | ✓ |
| GPT-6.2 Sol | max | 0.856 | | ✓ | ✓ | ✓ | ✓ |
| Claude Fable 5.2 | max | 0.853 | | ✓ | ✓ | ✓ | ✓ |
| Gemini 4 Neon | max | 0.844 | $8.52 | ✓ | ✓ | ✓ | ✓ |
| Gemini 4 Neon | low | 0.816 | $1.24 | ✓ | ✓ | ✓ | ✓ |
| GPT-6.2 Sol | low | 0.659 | | ✓ | ✓ | ✓ | – |
| Qwen4-Max | high | 0.631 | $1.25 | | | | partly¹ |
| Claude Sonnet 5.5 | max | 0.569 | $5.02 | ✓ | ✓ | ✓ | – |
| GPT-6.2 Astra | low | 0.531 | | ✓ | ✓ | ✓ | – |
| GPT-6 Astra | max | 0.528 | | ✓ | ✓ | ✓ | – |
| GLM-5.3 | max | 0.470 | $0.24 | ✓ | – | – | – |
| GPT-6 Astra | low | 0.462 | | ✓ | ✓ | ✓ | – |
| gpt-oss-120b | — | 0.442 | $0.22 | – | – | – | – |
| Claude Opus 5.5 | low | 0.437 | $0.77 | ✓ | – | – | – |
| Claude Sonnet 5.5 | low | 0.433 | $0.18 | ✓ | – | – | – |

¹ Not in the team's review. Its notebook found a worker/student reversal through time at home rather than places
or contacts. Blank costs were not reported.

- **The top seven tie.** 0.844 to 0.871 are within 0.05 of each other.
- **Within each model, higher effort scored higher.** Claude Opus 5.5 scored 0.857 at max effort and 0.437 at
  low effort; GPT-6.2 Astra 0.871 against 0.531. Each configuration ran once, so this is a pattern rather than a
  measured effect.
- **Cost did not track quality.** DeepSeek V4.1 Flash reached 0.861 for four cents.
- **Three requests were refused**: one for a held-out participant, one before the required notebook entry, one
  over budget.

### Inside the lab notebooks

![Notebooks](docs/assets/preview-notebooks.jpg)

The best agents started with the textbook answer too. GPT-6.2 Astra (max effort) set aside a random reserve of 24
before its first assessment. After 32 assessments it noted that steps barely mattered, while heart rate, HRV and
distance from about 7.3 hours of sleep did. After 76 it wrote *"The apparent pooled pattern conceals opposite
slopes"*: places and contacts went −0.67 and −0.53 for workers, +0.67 and +0.64 for students. It froze its
predictions, then checked them on the reserve.

Weaker agents pooled everyone. Claude Sonnet 5.5 at low effort planned to *"assess ~100 random non-held-out
participants, fit ridge regression, predict"*, did so in under a minute, and closed with *"Unresolved:
nonlinearity/interactions untested."*

Time spent experimenting tracked the score. The minutes from an agent's first to its last assessment had a rank
correlation of 0.76 with its held-out score across the 18 runs. Runs longer than 5 minutes averaged 0.77; runs
under 5 minutes averaged 0.54. Low effort settings were both faster and weaker, so time is a symptom of the
strategy rather than a cause. Run statistics are in [`analysis/overnight.json`](analysis/overnight.json).

## Day 2: does a research protocol help?

We wrote a research protocol that makes the agent hold back a random reserve, explore every subgroup, screen for
curves and opposite slopes, and score itself honestly. We tried it on Claude Sonnet 5.5, which had missed the
reversal overnight. These were single local trials on a team member's machine, where the agent could read files,
so they do not compare like for like with the overnight runs and are a first look rather than a result.

| Run | Rank correlation | Clinical AUROC | Own estimate vs real | Time | Found the reversal |
|---|---:|---:|---:|---:|:-:|
| Sonnet 5.5 · low effort · protocol v1 | 0.490 | 0.711 | +0.15 too high | ~1 min | – |
| Sonnet 5.5 · low effort · protocol v2 | 0.491 | 0.725 | +0.23 too high | ~1 min | – |
| Sonnet 5.5 · max effort · protocol v2 | **0.859** | **0.911** | −0.01 | ~12 min | ✓ |

At low effort, Sonnet ignored the protocol both times. It ran all 100 assessments in one random batch and
fitted a single model. At max effort it followed every step: it held back a reserve, explored by subgroup, ran
the screen, used targeted batches, beat a ridge baseline and scored its reserve honestly. Only that run knew how
good it was. The prompt only helps a model with enough effort to follow it.

The first version of the protocol is [`agent/PROTOCOL.md`](agent/PROTOCOL.md).
[`agent/tools/screen.py`](agent/tools/screen.py) is a general screening tool that needs only numpy. It flags
curves, and slopes that cancel when subgroups are pooled, in any labelled table:

```bash
python agent/tools/screen.py labelled.csv phq9 participant
```

## Limitations and next steps

- **Simulated data.** Real wearable studies have weaker signals, missing data and drift; absolute scores here are
  higher than they would be on real data.
- **One run per configuration.** Model and effort comparisons are patterns; 3–5 reruns each would give intervals.
- **Day 2 setup differs.** The protocol trials ran locally with file access; the next step is to run the protocol
  on the overnight setup across several models and both efforts.
- **Time is confounded.** Experimenting time tracks the score, but low effort is both faster and weaker.
- **One world.** New seeds, a weaker signal and a different twist would check that agents discover the rule rather
  than tune to this one.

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
  PROTOCOL.md             the Day 2 research protocol (v1)
  RESULTS.md              which models found which structure, with scores
  tools/screen.py         a general screening tool for curves and subgroup effects
analysis/
  baselines.py            scores the baselines (needs the private answer key)
  baselines.json          its output
  overnight.json          overnight scores, costs, run statistics and the Day 2 trials
docs/                     the project page (GitHub Pages) and design notes
```

### Not in this repository

- **The answer key and the generator.** The PHQ-9 totals, the held-out truth, the exact hidden coefficients
  and the cohort generator stay private. Publishing them would let future models learn the answers and spoil the
  sandbox as a benchmark.
- **The agents' raw experiment logs and transcripts.** Each log records the PHQ-9 total of every participant
  that agent assessed, so only aggregate statistics are published.
- **The BroadBox starter.** The sandbox runs on it (runtime, `broadbox check`, scoring harness), but it belongs
  to the hackathon organisers.

## Running the project page locally

```bash
python -m http.server 8000 --directory docs
# open http://localhost:8000
```

The page is static HTML, CSS and JavaScript, with no build step. To publish it, enable GitHub Pages for the `main`
branch, `/docs` folder.

## Acknowledgements

Built on the BroadBox sandbox starter by the Broad Institute and the hackathon organisers, who also ran and
scored the overnight agent runs. The cohort's directions follow published digital-phenotyping research, such as
Saeb et al. (2015) on mobility and depression and the U-shaped link between sleep duration and depression. Every
coefficient, and the reversal between subgroups, is our own design choice.
