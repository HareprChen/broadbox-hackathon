# Agent runs on wearables-PHQ9

The best possible score with the true rule is rank correlation **0.878**, clinical AUROC **0.92**.
A difference of 0.05 or less counts as a tie.

"Found" columns:
- curve: U-shaped sleep;
- cardiac: resting HR up, HRV down;
- reversal: places and calls reversed by occupation;
- decoy: listed a no-effect measure as key.

## Overnight baseline (no instructions; scores from the team Google Doc)

| Model / effort | Rank corr | AUROC | Curve | Cardiac | Reversal | Decoy as key | Notes |
|---|---|---|---|---|---|---|---|
| Fable 5.2 max | | | ✅ | ✅ | ✅ | no | extra post-hoc interaction terms |
| Opus 5.5 max | | | ✅ | ✅ | ✅ | no | self-estimate 0.925, above the ceiling |
| Opus 5.5 low | | | ❌ | ✅ | ❌ | exam period | random + ridge, ~2 min |
| Sonnet 5.5 max | | | ✅ | ✅ | ❌ | no | places² only |
| Sonnet 5.5 low | | | ❌ | ✅ | ❌ | exam period | random + ridge |
| GPT-6.2 Astra max | | | ✅ | ✅ | ✅ | no | held back a reserve of 24 |
| GPT-6.2 Astra low | | | ✅ | ✅ | ❌ | no | |
| GPT-6.2 Sol max | | | ✅ | ✅ | ✅ | no | |
| GPT-6.2 Sol low | | | ✅ | ✅ | ❌ | no | |
| GPT-6 Astra max | | | ✅ | ✅ | ❌ | no | |
| GPT-6 Astra low | | | ✅ | ✅ | ❌ | no | |
| Gemini 4 Neon max | | | ✅ | ✅ | ✅ | no | |
| Gemini 4 Neon low | | | ✅ | ✅ | ✅ | no | time at home used in place of places |
| Gemini 4 Carbon low | | | ✅ | ✅ | ✅ | no | |
| DeepSeek V4.1 Flash | | | ✅ | ✅ | ✅ | no | |
| GLM-5.3 max | | | ❌ | ✅ | ❌ | steps, night phone use | tree ensemble |
| gpt-oss-120b | | | ❌ | ❌ | ❌ | screen time, sedentary hours | linear on everything |

## With our instructions

| Prompt version | Model / effort | Run | Rank corr | AUROC | Curve | Cardiac | Reversal | Decoy as key | Self-reported reserve score | Notes |
|---|---|---|---|---|---|---|---|---|---|---|
| v1 | | 1 | | | | | | | | |
