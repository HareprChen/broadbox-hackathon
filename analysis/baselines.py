"""Score baseline strategies on the wearables-PHQ9 held-out set and print aggregate numbers only.

Usage: python analysis/baselines.py <private_dir> > analysis/baselines.json

The PHQ-9 labels (private/phq9.csv, private/split.json) are the sandbox's answer key and are not in this
repository, so this script only runs where the team's private files are. Each strategy draws 100 random
non-held-out participants (the sandbox budget), fits, and is scored on all 300 held-out participants;
results are averaged over 50 draws. Needs only numpy.
"""
import csv, json, sys
from pathlib import Path
import numpy as np

private = Path(sys.argv[1])
public = json.load(open(Path(__file__).resolve().parents[1] / "sandbox/wearables-phq9/public.json"))
feat = public["measures"]
phq = {r["participant"]: float(r["phq9"]) for r in csv.DictReader(open(private / "phq9.csv"))}
opn = json.load(open(private / "split.json"))["open"]
held = [p for p in public["participants"] if p not in set(opn)]
NUM = ["sleep_hours", "sleep_efficiency", "bedtime_variability", "time_awake_in_bed", "steps", "active_minutes",
       "sedentary_hours", "resting_heart_rate", "hrv", "screen_time", "night_phone_use", "calls_texts",
       "places_visited", "time_at_home"]


def ranks(x):
    o = np.argsort(x, kind="mergesort"); r = np.empty(len(x)); sx = np.asarray(x)[o]; i = 0
    while i < len(x):
        j = i
        while j + 1 < len(x) and sx[j + 1] == sx[i]: j += 1
        r[o[i:j + 1]] = (i + j) / 2 + 1; i = j + 1
    return r


def spear(a, b):
    ra, rb = ranks(a), ranks(b)
    return 0.0 if ra.std() == 0 or rb.std() == 0 else float(np.corrcoef(ra, rb)[0, 1])


def auroc(s, pos):
    p, n = s[pos], s[~pos]; r = ranks(np.concatenate([p, n]))
    return float((r[:len(p)].sum() - len(p) * (len(p) + 1) / 2) / (len(p) * len(n)))


truth = np.array([phq[p] for p in held])
def score(pred): return spear(pred, truth), auroc(np.asarray(pred, float), truth >= 10)


def X_num(ids): return np.array([[float(feat[p][k]) for k in NUM] for p in ids])
def worker(ids): return np.array([feat[p]["occupation"] == "worker" for p in ids], float)
def exam(ids): return np.array([feat[p]["exam_period"] == "yes" for p in ids], float)


def ridge(A, y, lam):
    m, s = A.mean(0), A.std(0); s[s == 0] = 1; Z = (A - m) / s
    b = np.linalg.solve(Z.T @ Z + lam * np.eye(Z.shape[1]), Z.T @ (y - y.mean()))
    return lambda B: y.mean() + ((B - m) / s) @ b


allX = X_num(list(feat)); mu, sd = allX.mean(0), allX.std(0)
def flex(ids):
    Z = (X_num(ids) - mu) / sd; w, e = worker(ids)[:, None], exam(ids)[:, None]
    return np.hstack([Z, Z ** 2, Z * w, Z * e, w, e])
def linear(ids): return np.hstack([X_num(ids), worker(ids)[:, None], exam(ids)[:, None]])
def structured(ids):
    g = lambda k: np.array([float(feat[p][k]) for p in ids]); w = worker(ids)
    return np.column_stack([(g("sleep_hours") - 7.5) ** 2, g("resting_heart_rate"), g("hrv"),
                            g("places_visited") * w, g("places_visited") * (1 - w),
                            g("calls_texts") * w, g("calls_texts") * (1 - w), w])

out = {}
strategies = {
    "constant": lambda ids, y: np.full(len(held), y.mean()),
    "sleep_line": lambda ids, y: np.polyval(np.polyfit(X_num(ids)[:, 0], y, 1), X_num(held)[:, 0]),
    "linear_ridge": lambda ids, y: ridge(linear(ids), y, 1.0)(linear(held)),
    "flexible_ridge": lambda ids, y: ridge(flex(ids), y, 25.0)(flex(held)),
    "structured_fit": lambda ids, y: ridge(structured(ids), y, 0.5)(structured(held)),
}
for name, f in strategies.items():
    res = []
    for seed in range(50):
        ids = list(np.random.default_rng(seed).choice(opn, 100, replace=False))
        y = np.array([phq[p] for p in ids])
        res.append(score(np.clip(f(ids, y), 0, 27)))
    res = np.array(res)
    out[name] = {"rank_corr": round(float(res[:, 0].mean()), 3), "rank_corr_sd": round(float(res[:, 0].std()), 3),
                 "auroc": round(float(res[:, 1].mean()), 3), "auroc_sd": round(float(res[:, 1].std()), 3)}

# The noise-free true rule's score, computed by the team (agent/RESULTS.md).
out["ceiling_noise_free_rule"] = {"rank_corr": 0.878, "auroc": 0.92}

# Simpson's paradox illustration on the 700 open participants (aggregate correlations only)
w = worker(opn).astype(bool); y = np.array([phq[p] for p in opn])
for k in ["places_visited", "calls_texts"]:
    v = np.array([float(feat[p][k]) for p in opn])
    out[f"simpson_{k}"] = {"pooled_r": round(float(np.corrcoef(v, y)[0, 1]), 3),
                           "workers_r": round(float(np.corrcoef(v[w], y[w])[0, 1]), 3),
                           "students_r": round(float(np.corrcoef(v[~w], y[~w])[0, 1]), 3)}
out["cohort"] = {"n": len(feat), "held_out": len(held), "workers": int(sum(worker(list(feat)))),
                 "share_phq9_ge_10_open": round(float((y >= 10).mean()), 3), "mean_phq9_open": round(float(y.mean()), 2)}
print(json.dumps(out, indent=1))
