"""Scenario: Deniz, a fresh mechanical engineering graduate in Izmir, picks a first career path.
All pairwise judgments are Deniz's (hypothetical persona) on Saaty's 1-9 scale.
Writes ../data/numbers.json (single source of truth for the deck) and prints a summary.
"""
import json
from pathlib import Path

import numpy as np

import ahp

CRIT = ["Pay", "Learning", "Stability", "Life"]
ALT = ["Defence", "Automotive", "Energy", "Academia"]

# criteria, order Pay, Learning, Stability, Life
CRIT_UPPER = [[1 / 2, 3, 2],   # Pay vs Learning, Stability, Life
              [5, 3],          # Learning vs Stability, Life
              [1 / 2]]         # Stability vs Life
# first draft with a contradiction: Learning > Pay, Pay > Life, but Life > Learning
CRIT_UPPER_BAD = [[1 / 2, 3, 2],
                  [5, 1 / 3],
                  [1 / 2]]

# alternatives per criterion, order Defence, Automotive, Energy, Academia
ALT_UPPER = {
    "Pay":       [[1, 2, 5], [2, 4], [3]],
    "Learning":  [[3, 1, 1], [1 / 3, 1 / 3], [1]],
    "Stability": [[3, 2, 1], [1, 1 / 3], [1 / 2]],
    "Life":      [[1 / 2, 1 / 4, 1 / 4], [1 / 2, 1 / 3], [1]],
}


def run():
    C = ahp.from_upper(CRIT_UPPER)
    pc = ahp.power_iteration(C, tol=1e-4)
    W = ahp.power_iteration(C, tol=1e-12).w
    cc = ahp.consistency(C)
    bad = ahp.from_upper(CRIT_UPPER_BAD)
    cb = ahp.consistency(bad)
    L, local = [], {}
    for c in CRIT:
        A = ahp.from_upper(ALT_UPPER[c])
        w = ahp.power_iteration(A, tol=1e-12).w
        k = ahp.consistency(A)
        local[c] = {"w": w.round(4).tolist(), "cr": round(k.cr, 4)}
        L.append(w)
    L = np.array(L).T  # alternatives x criteria
    g = ahp.synthesize(W, L)
    t = ahp.topsis(L, W)
    sens = {}
    for j, c in enumerate(CRIT):
        x = ahp.crossover(W, L, j)
        sens[c] = None if x is None else {
            "at": round(x, 4),
            "new_leader": ALT[ahp.leader(ahp.shift_weight(W, j, min(1, x + 1e-3) if x > W[j] else max(0, x - 1e-3)), L)]}
    sweep = {c: [[round(x, 3)] + ahp.synthesize(ahp.shift_weight(W, j, x), L).round(4).tolist()
                 for x in np.linspace(0, 0.9, 19)] for j, c in enumerate(CRIT)}
    out = {
        "criteria": CRIT, "alternatives": ALT,
        "criteria_matrix": C.round(4).tolist(),
        "criteria_weights": W.round(4).tolist(),
        "criteria_cr": round(cc.cr, 4), "criteria_lambda": round(cc.lam, 4),
        "power_iteration": {"history": [h.round(4).tolist() for h in pc.history],
                            "deltas": [round(d, 5) for d in pc.deltas]},
        "bad_matrix": bad.round(4).tolist(), "bad_cr": round(cb.cr, 4), "bad_lambda": round(cb.lam, 4),
        "local": local,
        "global": g.round(4).tolist(),
        "ranking": [ALT[i] for i in np.argsort(-g)],
        "topsis": t.round(4).tolist(),
        "topsis_ranking": [ALT[i] for i in np.argsort(-t)],
        "sensitivity": sens,
        "sweep": sweep,
    }
    # worked examples shown on screen
    x0 = pc.history[0]
    Ax = C @ x0
    out["first_round"] = {"x0": x0.round(4).tolist(), "Ax": Ax.round(4).tolist(), "sum": round(float(Ax.sum()), 4),
                          "x1": (Ax / Ax.sum()).round(4).tolist()}
    td = ahp.topsis_details(L, W)
    out["topsis_detail"] = {"d_plus": td["d_plus"].round(4).tolist(), "d_minus": td["d_minus"].round(4).tolist()}
    iD = ALT.index("Defence")
    out["defence_sum"] = {"terms": (W * L[iD]).round(4).tolist(), "w": W.round(2).tolist(), "s": L[iD].round(2).tolist(),
                          "total": round(float(g[iD]), 4)}
    out["alt_example"] = {"criterion": "Pay", "pair": ["Defence", "Academia"],
                          "value": ahp.from_upper(ALT_UPPER["Pay"])[ALT.index("Defence"), ALT.index("Academia")]}
    # slider demo for the deck: raise Life to 25 % (others keep their proportions)
    wf = ahp.shift_weight(W, CRIT.index("Life"), 0.25)
    gf = ahp.synthesize(wf, L)
    out["flip_demo"] = {"criterion": "Life", "weights": wf.round(4).tolist(), "global": gf.round(4).tolist(),
                        "ranking": [ALT[i] for i in np.argsort(-gf)]}
    return out


if __name__ == "__main__":
    out = run()
    p = Path(__file__).resolve().parent.parent / "data" / "numbers.json"
    p.parent.mkdir(exist_ok=True)
    p.write_text(json.dumps(out, indent=1))
    # same numbers for the browser (scenes read window.NUM; never type numbers by hand)
    (p.parent / "numbers.js").write_text("window.NUM = " + json.dumps(out) + ";\n")
    print("weights", dict(zip(CRIT, out["criteria_weights"])), "CR", out["criteria_cr"], "lambda", out["criteria_lambda"])
    print("bad CR", out["bad_cr"])
    print("iterations", len(out["power_iteration"]["deltas"]), out["power_iteration"]["deltas"])
    for c in CRIT:
        print(c, dict(zip(ALT, out["local"][c]["w"])), "CR", out["local"][c]["cr"])
    print("global", dict(zip(ALT, out["global"])), out["ranking"])
    print("topsis", dict(zip(ALT, out["topsis"])), out["topsis_ranking"])
    print("sensitivity", out["sensitivity"])
