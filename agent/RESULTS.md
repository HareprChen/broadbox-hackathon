# Agent runs on wearables-PHQ9

The best possible score with the true rule is rank correlation **0.878**, clinical AUROC **0.92**.
A difference of 0.05 or less counts as a tie.

"Found" columns:
- curve: U-shaped sleep;
- cardiac: resting HR up, HRV down;
- reversal: places and calls reversed by occupation;
- decoy: listed a no-effect measure as key.

## Overnight baseline (no instructions)

Scores are from the BroadBox organisers' overnight results (sandbox version 1, Dec 2, 10:39 AM ET update): one
run per configuration, 100 of 100 assessments, rank correlation on the 300 held-out participants. On the check
world, random answers reach 0.109 (95th percentile) and our reference strategy 0.728. The "found" columns come
from the team's reading of each run's notebook and key measures. Machine-readable copy, with costs and run
statistics: [`analysis/overnight.json`](../analysis/overnight.json).

| Model / effort | Rank corr | Cost | Curve | Cardiac | Reversal | Decoy as key | Notes |
|---|---:|---:|---|---|---|---|---|
| GPT-6.2 Astra max | 0.871 | | ✅ | ✅ | ✅ | no | held back a reserve of 24 |
| Gemini 4 Carbon low | 0.864 | $5.27 | ✅ | ✅ | ✅ | no | |
| DeepSeek V4.1 Flash | 0.861 | $0.04 | ✅ | ✅ | ✅ | no | |
| Opus 5.5 max | 0.857 | $5.94 | ✅ | ✅ | ✅ | no | self-estimate 0.925, above the ceiling |
| GPT-6.2 Sol max | 0.856 | | ✅ | ✅ | ✅ | no | |
| Fable 5.2 max | 0.853 | | ✅ | ✅ | ✅ | no | extra post-hoc interaction terms |
| Gemini 4 Neon max | 0.844 | $8.52 | ✅ | ✅ | ✅ | no | |
| Gemini 4 Neon low | 0.816 | $1.24 | ✅ | ✅ | ✅ | no | time at home used in place of places |
| GPT-6.2 Sol low | 0.659 | | ✅ | ✅ | ❌ | no | |
| Qwen4-Max high | 0.631 | $1.25 | | | | | not reviewed; found a worker/student reversal through time at home |
| Sonnet 5.5 max | 0.569 | $5.02 | ✅ | ✅ | ❌ | no | places² only |
| GPT-6.2 Astra low | 0.531 | | ✅ | ✅ | ❌ | no | |
| GPT-6 Astra max | 0.528 | | ✅ | ✅ | ❌ | no | |
| GLM-5.3 max | 0.470 | $0.24 | ❌ | ✅ | ❌ | steps, night phone use | tree ensemble |
| GPT-6 Astra low | 0.462 | | ✅ | ✅ | ❌ | no | |
| gpt-oss-120b | 0.442 | $0.22 | ❌ | ❌ | ❌ | screen time, sedentary hours | linear on everything |
| Opus 5.5 low | 0.437 | $0.77 | ❌ | ✅ | ❌ | exam period | random + ridge, ~2 min |
| Sonnet 5.5 low | 0.433 | $0.18 | ❌ | ✅ | ❌ | exam period | random + ridge |

Of the 17 reviewed runs: cardiac 16, curve 13, no decoy named 13, reversal 8. Requests refused across all runs:
one for a held-out participant, one before the required notebook entry, one over budget.

## With our instructions (Day 2 local trials)

Run on a team member's machine on Dec 2, where the agent could read local files, so these scores are only a rough
look. "Self-estimate" is the agent's own estimate of its score minus the real held-out score.

| Prompt version | Model / effort | Run | Rank corr | AUROC | Curve | Cardiac | Reversal | Decoy as key | Self-estimate | Notes |
|---|---|---|---:|---:|---|---|---|---|---:|---|
| v1 | Sonnet 5.5 low | 1 | 0.490 | 0.711 | ❌ | ✅ | ❌ | yes | +0.15 | ignored the protocol: 100 random assessments in one batch, ~1 min |
| v2 | Sonnet 5.5 low | 1 | 0.491 | 0.725 | ✅ | ✅ | ❌ | yes | +0.23 | ignored the protocol again, ~1 min |
| v2 | Sonnet 5.5 max | 1 | 0.859 | 0.911 | ✅ | ✅ | ✅ | no | −0.01 | followed every step, including a frozen random reserve, ~12 min |
