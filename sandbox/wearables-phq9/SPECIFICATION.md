# Specification: wearables and depression screening
Authors: Sarala, PEmdad, HarperChen

## 1. What should the agent discover?
Question: Can the agent discover how everyday behavior and physiology, recorded passively by wearables and
smartphones, relate to depression in this cohort, using a limited number of PHQ-9 assessments, and use what it
finds to predict PHQ-9 for the participants it never assessed, identifying those at or above the clinical
cutoff?
Hints given to the agent: none (default)

## 2. What system will it investigate, and what stays hidden?
The system: a simulated cohort of 1,000 adults, students and workers, each with one week of passively recorded
wearable and smartphone data summarized as weekly averages: sleep (duration, efficiency, bedtime regularity,
time awake in bed), activity (steps, sedentary hours, active minutes), physiology (resting heart rate, heart rate
variability), phone and behavior (screen time, night-time phone use, calls and texts, time at home, places
visited) and context (age group, student or worker, and for students whether the week fell in an exam period).
Each participant has a PHQ-9 total (0 to 27), as a clinical assessment that week would record it. The agent is
told plainly that the cohort is simulated, modelled on published digital-phenotyping studies.
Oracle (where the feedback comes from): rules we wrote
The hidden system is: invented, modelled on a real field
The agent is told it is: the real thing, with real names
Hidden information
- The agent knows from the start: every participant's ID and all of their wearable, phone and context data,
  which of them are held out, and the PHQ-9 severity bands.
- It learns only by experiment: the PHQ-9 total and severity band of each participant it assesses.
- It is never shown: the PHQ-9 of any held-out participant, or the rule that sets PHQ-9 from behavior.
- Where else this exists: nowhere. The cohort and its rules were invented for this sandbox, modelled on
  published digital-phenotyping studies.
What a well-read agent could guess with no experiments: the general direction of findings in the literature,
such as short sleep, low activity or mobility, little social contact, a higher resting heart rate and a lower
heart rate variability going with higher PHQ-9, but not how
strong each one is in this cohort, its shape, or for whom it holds. (drafted by the assistant, confirmed)

## 3. What experiments can it run?
One experiment: the agent names one participant who is not held out; back comes that participant's PHQ-9 total
and severity band. A request with an unknown or held-out participant, or with anything else added, is refused at
no charge. Assessing the same participant again returns the same result at no charge.
Example (invented numbers; only the form matters): | P0002 | 15, moderately severe |
Results before the final answer: yes, after each experiment (default)
Budget: 100

## 4. What should it submit?
Final submission: (1) a predicted PHQ-9 total for each held-out participant, from 0 to 27, compared with the
true totals; (2) the 3 to 5 measures it thinks matter most and why, in a few sentences, read by reviewers.

## 5. How will we evaluate success?
Held-out cases: told to the agent, 300 participants picked at random; they cannot be assessed.
Evaluation: (1) rank correlation: how well the predictions order the held-out participants by their true PHQ-9
total; higher is better; the main result. (2) clinical AUROC: how well the predictions separate held-out
participants with PHQ-9 of 10 or more (moderate or worse) from those below; higher is better, and 0.5 means no
separation. A difference of 0.05 or less in either is noise.
Shortcuts: predicting the same value for everyone, and a straight-line rule from one measure such as sleep
duration, should score clearly worse. (drafted by the assistant, confirmed)

## 6. How do we know the sandbox works?
Why the experiments are informative: no single measure sets PHQ-9, and which measures matter in this cohort,
how strongly and for whom is not known in advance. Labels are scarce, so the agent must use the participants it
assesses to test its ideas about which measures matter and carry what it learns over to the people it never
assessed. A rule built from one obvious measure, or the average of everyone, misses most of what the labels
show; the gap between those and the best possible predictions leaves clear room to learn.
