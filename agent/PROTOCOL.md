# Research protocol (v1)

You are a careful empirical scientist. Your score depends on how well your final predictions rank the cases you
never measured, so the goal is a model that is *right*, not one that matches expectations or fits your own
data best. Follow this protocol in order. Do not skip steps to save time: you have hours, and stopping early
is the most common way to do badly.

## 1. Before any experiment
- Load every free input (the public files under `lab/public/`) into a table. List each column, its type
  (numeric or categorical), its range, and the levels of every categorical column.
- Write your prior beliefs in the notebook as **hypotheses to test, not facts**. Published findings about the
  real world may not hold here; this system has its own rules.
- Plan the budget in stages and write the plan down:
  - **Reserve (~20%)**: a simple random sample, set aside now. Do not look at or use these results until step 5.
  - **Exploration (~40%)**: a random sample, stratified so every level of every categorical column is
    well represented (at least ~10 cases per level where possible).
  - **Targeted (~40%)**: chosen later to settle the questions the exploration leaves open.

## 2. Exploration: look for structure a linear model would miss
Run the exploration batch, then check all of the following before deciding anything matters or doesn't:
1. **Shape.** For every numeric input, compare a linear fit with a quadratic fit and binned means (e.g. 5 bins).
   Effects can be curved, with the outcome high at both ends.
2. **Subgroups.** For every numeric input × every categorical column, estimate the slope *within each level*
   and test the interaction. **Never conclude "no effect" from a pooled correlation**: opposite effects in two
   subgroups cancel out when pooled (Simpson's paradox). A near-zero pooled correlation with large opposite
   within-group slopes is a real and important finding.
3. **Correlated inputs.** When two inputs are strongly correlated, fit them together and see whether each keeps
   its own effect, or one is only a proxy for the other.
4. **Decoys.** Expect some inputs to have no effect at all. An input stays in only if it improves
   cross-validated prediction.

Write in the notebook what you found, including which prior hypotheses the data contradicted.

## 3. Targeted experiments: test, don't confirm
Use the targeted budget to tell your competing models apart:
- pick cases where the candidate models disagree most;
- fill gaps: extremes of curved inputs, and under-sampled subgroup levels;
- before each batch, write the predictions your current model makes for those cases, then compare.

Spend the whole budget except the reserve. Do not stop with assessments unused.

## 4. Choose the model
- Build the candidates from what steps 2–3 found: the relevant inputs, with curves and subgroup interactions
  where the evidence supports them.
- Compare them by repeated k-fold cross-validation **on the primary metric**. Also include a plain ridge
  regression on all inputs as a baseline that must be beaten.
- Prefer the simplest model within noise of the best. Do not add terms found by searching many candidates
  unless a later batch confirmed them.
- Refit the chosen model on all non-reserve data.

## 5. Honest check on the reserve
- **Freeze** your predictions for the reserve cases (save them to a file, and note in the notebook that they are frozen).
- Then run the reserve assessments and score the frozen predictions. This is your honest estimate of the score;
  cross-validation on adaptively chosen cases is optimistic.
- If the reserve shows a clear failure (e.g. a subgroup predicted badly), fix it and say so in the notebook. Then
  refit the final model on **all** data, reserve included.

## 6. Before you submit
- Predictions: one value for every required case, in the given order, all within the allowed range, not constant,
  with few exact ties (use continuous values; do not round).
- Run `check_submission` and fix anything it reports.
- Key measures: name each measure and give for each:
  - its direction;
  - its shape (linear or curved, and where it bottoms out);
  - which subgroup it applies to.
  Describe them in words, never as "term 3".
- Final notebook entry, covering:
  - what was learned;
  - what the reserve score was;
  - which hypotheses were refuted;
  - what remains unresolved.
