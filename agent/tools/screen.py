"""Screen a labelled table for structure a linear model misses: curves and subgroup-specific effects.

Usage: python screen.py <labelled.csv> <target_column> [id_column]
General: reads whatever columns the table has. Numeric = every value parses as a number; else categorical.
Needs only numpy.
"""
import csv
import sys

import numpy as np


def cv_mse(X, y, k=5, reps=20):
    """Repeated k-fold mean squared error of least squares with a small ridge (intercept unpenalised)."""
    n, out = len(y), []
    for r in range(reps):
        folds = np.array_split(np.random.default_rng(r).permutation(n), k)
        for f in folds:
            tr = np.setdiff1d(np.arange(n), f)
            A = np.column_stack([np.ones(len(tr)), X[tr]])
            P = np.eye(A.shape[1]) * 1e-3; P[0, 0] = 0
            b = np.linalg.solve(A.T @ A + P, A.T @ y[tr])
            out.append(np.mean((y[f] - np.column_stack([np.ones(len(f)), X[f]]) @ b) ** 2))
    return float(np.mean(out))


def z(v):
    return (v - v.mean()) / (v.std() or 1)


rows = list(csv.DictReader(open(sys.argv[1])))
target, id_col = sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else None)
y = np.array([float(r[target]) for r in rows])
cols = [c for c in rows[0] if c not in (target, id_col)]
num, cat = [], []
for c in cols:
    try:
        [float(r[c]) for r in rows]; num.append(c)
    except ValueError:
        cat.append(c)
print(f"n={len(y)}  numeric={len(num)}  categorical={len(cat)}  target mean={y.mean():.2f} sd={y.std():.2f}\n")

print("CURVES: does a quadratic beat a line? (CV MSE; gain > 0 favours the curve)")
res = []
for c in num:
    v = z(np.array([float(r[c]) for r in rows]))
    lin, quad = cv_mse(v[:, None], y), cv_mse(np.column_stack([v, v ** 2]), y)
    b = np.linalg.lstsq(np.column_stack([np.ones(len(v)), v, v ** 2]), y, rcond=None)[0]
    turn = f"turns at z={-b[1] / (2 * b[2]):+.2f}" if abs(b[2]) > 1e-9 else ""
    res.append((lin - quad, c, np.corrcoef(v, y)[0, 1], "U" if b[2] > 0 else "∩", turn))
for gain, c, r_, shape, turn in sorted(res, reverse=True):
    print(f"  {c:28s} pooled r={r_:+.2f}  curve gain={gain:+.2f}  {shape} {turn}")

print("\nSUBGROUPS: slope of target per SD of each numeric input, within each level of each categorical")
print("(a near-zero pooled r with large opposite slopes = effects cancelling when pooled)")
res = []
for g in cat:
    levels = sorted({r[g] for r in rows})
    if len(levels) < 2 or len(levels) > 6:
        continue
    lv = np.array([r[g] for r in rows])
    for c in num:
        v = z(np.array([float(r[c]) for r in rows]))
        slopes = {}
        for L in levels:
            m = lv == L
            if m.sum() >= 6 and v[m].std() > 0:
                slopes[L] = (np.polyfit(v[m], y[m], 1)[0], int(m.sum()))
        if len(slopes) < 2:
            continue
        D = np.column_stack([v] + [(lv == L) * 1.0 for L in levels[1:]] + [v * (lv == L) for L in levels[1:]])
        gain = cv_mse(np.column_stack([v] + [(lv == L) * 1.0 for L in levels[1:]]), y) - cv_mse(D, y)
        spread = max(s for s, _ in slopes.values()) - min(s for s, _ in slopes.values())
        res.append((gain, spread, g, c, slopes))
for gain, spread, g, c, slopes in sorted(res, key=lambda t: -t[0])[:15]:
    s = "  ".join(f"{L}:{b:+.2f}(n={k})" for L, (b, k) in slopes.items())
    print(f"  {c:24s} by {g:14s} interaction CV gain={gain:+.2f}  slopes {s}")
print("\nTreat these as leads: confirm each with a model that includes the other inputs, and with new data.")
