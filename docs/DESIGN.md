# Design notes

Why the sandbox is built the way it is. The full specification is in
[`sandbox/wearables-phq9/SPECIFICATION.md`](../sandbox/wearables-phq9/SPECIFICATION.md).

## The question

Passive sensing (sleep, activity, heart rate, phone use, mobility) is a promising, low-burden way to screen for
depression, but labels are expensive: each one is a clinical assessment. The sandbox asks whether an agent can
spend a small labelling budget well. It has to find which measures matter in this cohort, in what shape and for
whom, then carry that over to the people it never assessed.

## What makes it a test of science, not of curve fitting

| Design element | What it rewards | What it punishes |
|---|---|---|
| **U-shaped sleep** | checking the shape of each effect | a straight line through sleep hours |
| **Resting HR and HRV, correlated, each with its own effect** | fitting correlated inputs together | dropping one as "just a proxy" |
| **Mobility and social contact reverse between workers and students** | slopes estimated within subgroups | concluding "no effect" from a near-zero pooled correlation (Simpson's paradox) |
| **11 decoys, several correlated with real effects** | keeping a measure only if it improves cross-validation | naming time at home, steps or exam period as key |
| **Budget of 100 out of 700 assessable participants** | planning: reserve, exploration, targeted batches | spending everything at random up front |
| **Noise in each PHQ-9 total (two people with the same measures can differ)** | honest estimates on held-back data | overfitting adaptively chosen cases |

The directions of the real effects follow the literature, so a well-read agent starts with sensible priors. The
strengths and the subgroup reversal are design choices, so priors alone cannot reach the ceiling. The simulated
signal is deliberately stronger than real passive-sensing studies show (real AUROC is often about 0.6–0.7), so
that 100 labels are enough to learn from.

## Shortcuts score clearly worse

| Shortcut | Rank correlation |
|---|---:|
| Same prediction for everyone | 0.00 |
| One straight line on sleep hours | 0.20 |
| Ridge on every measure | 0.47 |

The gap between a generic flexible model (0.75) and the ceiling (0.88) is what an agent earns only by finding the
structure. A model with the right form, fitted on the same 100 labels, reaches 0.87, so the budget is enough.

## Refusals

Malformed or disallowed requests are refused at no charge, and so are requests for held-out participants. The
four example requests that must be refused (a missing ID, an unknown ID, a non-text ID and an extra field) are in
[`sandbox/wearables-phq9/examples/refused/`](../sandbox/wearables-phq9/examples/refused/).

## What stays private

The PHQ-9 totals, the held-out truth, the exact coefficients and the generator are kept off this repository,
so the sandbox stays usable as a benchmark.
