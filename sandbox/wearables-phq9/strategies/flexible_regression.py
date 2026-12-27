import numpy as np

from broadbox.strategy import strategy

NUMERIC = ["sleep_hours", "sleep_efficiency", "bedtime_variability", "time_awake_in_bed", "steps", "active_minutes",
           "sedentary_hours", "resting_heart_rate", "hrv", "screen_time", "night_phone_use", "calls_texts",
           "places_visited", "time_at_home"]


def design(rows):
    """Every measure, its square, and its product with being a worker and with being a student in an exam
    period: a generic flexible model that lets any measure bend and differ between kinds of participant."""
    X = np.array([[r[k] for k in NUMERIC] for r in rows], float)
    worker = np.array([r["occupation"] == "worker" for r in rows], float)[:, None]
    exam = np.array([r["exam_period"] == "yes" for r in rows], float)[:, None]
    return X, worker, exam


@strategy(role="reference", knows="nothing beyond the task description")
def play(box, rng):
    start = box.describe()
    public, left = start["public"], start["budget"]["experiments_left"]
    measures = public["measures"]
    held_ids = list(public["held_out_participants"])
    held = set(held_ids)
    open_ids = [p for p in public["participants"] if p not in held]
    chosen = [str(p) for p in rng.choice(open_ids, size=min(left, len(open_ids)), replace=False)]
    y = np.array([box.run_experiment({"participant": p})["report"]["phq9"] for p in chosen], float)

    X_all, worker_all, exam_all = design([measures[p] for p in public["participants"]])
    mu, sd = X_all.mean(0), X_all.std(0)
    sd[sd == 0] = 1

    def features(ids):
        X, worker, exam = design([measures[p] for p in ids])
        Z = (X - mu) / sd
        return np.hstack([Z, Z ** 2, Z * worker, Z * exam, worker, exam])

    A = features(chosen)
    am, asd = A.mean(0), A.std(0)
    asd[asd == 0] = 1
    A = (A - am) / asd
    beta = np.linalg.solve(A.T @ A + 25.0 * np.eye(A.shape[1]), A.T @ (y - y.mean()))
    B = (features(held_ids) - am) / asd
    pred = np.clip(y.mean() + B @ beta, 0, 27)
    box.write_notebook("Assessed participants at random and fitted a ridge regression on every measure, its "
                       "square, and its interaction with occupation and exam period.")
    top = np.argsort(-np.abs(beta))[:5]
    names = [f"term {i}" for i in top]
    return {"predictions": {p: float(v) for p, v in zip(held_ids, pred)},
            "key_measures": "The largest terms of a flexible ridge regression: " + ", ".join(names) + "."}
