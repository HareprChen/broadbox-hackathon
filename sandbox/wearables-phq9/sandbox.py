"""Wearables and depression screening: one experiment is one PHQ-9 assessment of one participant."""
import json

import numpy as np

from broadbox import Refused, missing, private_file, scored

with open(private_file("phq9_open.json"), encoding="utf-8") as f:
    PHQ9 = json.load(f)


def severity(total):
    if total < 5:
        return "minimal"
    if total < 10:
        return "mild"
    if total < 15:
        return "moderate"
    if total < 20:
        return "moderately severe"
    return "severe"


def oracle(request, hidden, context):
    total = PHQ9.get(request["participant"])
    if total is None:
        return Refused([{"field": "request.participant", "message": "This participant cannot be assessed."}])
    return {"phq9": int(total), "severity": severity(int(total))}


def _ranks(x):
    """Average ranks, so ties share a rank."""
    order = np.argsort(x, kind="mergesort")
    ranks = np.empty(len(x))
    sx = np.asarray(x)[order]
    i = 0
    while i < len(x):
        j = i
        while j + 1 < len(x) and sx[j + 1] == sx[i]:
            j += 1
        ranks[order[i:j + 1]] = (i + j) / 2 + 1
        i = j + 1
    return ranks


def _spearman(a, b):
    ra, rb = _ranks(a), _ranks(b)
    if np.std(ra) == 0 or np.std(rb) == 0:
        return 0.0
    return float(np.corrcoef(ra, rb)[0, 1])


def _auroc(score, positive):
    pos, neg = score[positive], score[~positive]
    if len(pos) == 0 or len(neg) == 0:
        return 0.5
    r = _ranks(np.concatenate([pos, neg]))
    return float((r[: len(pos)].sum() - len(pos) * (len(pos) + 1) / 2) / (len(pos) * len(neg)))


def evaluate(hidden, submission, context):
    cases = hidden["held_out"]["held_out_participants"]
    answer = submission.get("predictions")
    if not answer:
        return {"rank_correlation": missing("no predictions"), "clinical_auroc": missing("no predictions")}
    pred = np.array([float(answer[c["input"]["participant"]]) for c in cases])
    truth = np.array([float(c["truth"][0] if isinstance(c["truth"], list) else c["truth"]) for c in cases])
    n = len(cases)
    return {"rank_correlation": scored(_spearman(pred, truth), n=n, of=n),
            "clinical_auroc": scored(_auroc(pred, truth >= 10), n=n, of=n)}
