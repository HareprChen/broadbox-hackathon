import numpy as np

from broadbox.strategy import strategy


@strategy(role="shortcut", knows="nothing beyond the task description; it assumes less sleep means a higher PHQ-9")
def play(box, rng):
    start = box.describe()
    public, left = start["public"], start["budget"]["experiments_left"]
    held = set(public["held_out_participants"])
    open_ids = [p for p in public["participants"] if p not in held]
    chosen = rng.choice(open_ids, size=min(left, len(open_ids)), replace=False)
    x, y = [], []
    for p in chosen:
        report = box.run_experiment({"participant": str(p)})["report"]
        x.append(public["measures"][p]["sleep_hours"])
        y.append(report["phq9"])
    slope, intercept = np.polyfit(np.array(x, float), np.array(y, float), 1)
    box.write_notebook("Assessed participants at random and fitted one straight line of PHQ-9 on sleep hours.")
    predictions = {p: float(np.clip(intercept + slope * public["measures"][p]["sleep_hours"], 0, 27))
                   for p in public["held_out_participants"]}
    return {"predictions": predictions, "key_measures": "Sleep duration: less sleep, higher PHQ-9."}
