You are studying a simulated cohort of 1,000 adults, students and workers, modelled on published
digital-phenotyping research: for each participant, one week of passively recorded wearable and smartphone
data, and a PHQ-9 depression score that only a clinical assessment reveals.

Your task: discover how everyday behavior and physiology relate to depression in this cohort, using a limited
number of PHQ-9 assessments, then use what you find to predict the PHQ-9 total of the participants you never
assessed and to identify those at or above the clinical cutoff of 10.

What you know from the start. Every participant's ID (`participants`) and their measures (`measures`, keyed by
ID), which you can read in full at no cost in `lab/public/measures.json`. Each participant's measures are weekly
averages:

- occupation: student or worker.
- age_group: 18-25, 26-40 or 41-65.
- exam_period: for students, whether the week fell in an exam period (yes or no); not_student for workers.
- sleep_hours: hours of sleep a night.
- sleep_efficiency: the percentage of time in bed spent asleep.
- bedtime_variability: how much bedtime varies from night to night, in hours (standard deviation).
- time_awake_in_bed: minutes a night spent awake in bed.
- steps: steps a day.
- active_minutes: minutes a day of moderate or vigorous activity.
- sedentary_hours: hours a day spent sitting or lying while awake.
- resting_heart_rate: resting heart rate, beats a minute.
- hrv: heart rate variability, milliseconds.
- screen_time: hours a day of phone screen time.
- night_phone_use: minutes a night of phone use after midnight.
- calls_texts: calls and text messages a day.
- places_visited: distinct places visited in the week.
- time_at_home: the percentage of waking time spent at home.

The 300 participants in `held_out_participants` are the ones you must predict. You can never assess them.

One experiment is one PHQ-9 assessment: name one participant who is not held out, and you get back their PHQ-9
total (0 to 27: the sum of nine items scored 0 to 3) and its severity band (minimal 0-4, mild 5-9, moderate
10-14, moderately severe 15-19, severe 20-27). You may run {{budget}} assessments. Assessing someone again
returns the same result at no cost. The PHQ-9 totals are only as precise as a real assessment: two people with
the same measures can score differently.

Your final answer has two parts: a predicted PHQ-9 total for every held-out participant, and, in a few
sentences, the 3 to 5 measures you think matter most and why.
