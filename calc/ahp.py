"""AHP core: reciprocal matrices, power iteration, Saaty consistency, synthesis, TOPSIS, sensitivity.

References: Saaty (1980) The Analytic Hierarchy Process; Saaty (1990) EJOR 48(1) 9-26;
Hwang & Yoon (1981) Multiple Attribute Decision Making (TOPSIS).
"""
from dataclasses import dataclass, field

import numpy as np

# Saaty random consistency index (Saaty, 1980), n -> RI
RI = {1: 0.0, 2: 0.0, 3: 0.58, 4: 0.90, 5: 1.12, 6: 1.24, 7: 1.32, 8: 1.41, 9: 1.45, 10: 1.49}


def from_upper(rows):
    """rows[i] = judgments a_i,(i+1..n-1). Returns the full reciprocal matrix."""
    n = len(rows) + 1
    A = np.ones((n, n))
    for i, row in enumerate(rows):
        assert len(row) == n - 1 - i, "upper-triangle row has wrong length"
        for k, v in enumerate(row):
            j = i + 1 + k
            A[i, j] = float(v)
            A[j, i] = 1.0 / float(v)
    return A


@dataclass
class PowerResult:
    w: np.ndarray
    lam: float
    iterations: int
    history: list = field(default_factory=list)

    @property
    def deltas(self):
        h = self.history
        return [float(np.abs(h[k + 1] - h[k]).max()) for k in range(len(h) - 1)]


def power_iteration(A, tol=1e-8, max_iter=500):
    """Principal eigenvector by power iteration: x_{k+1} = A x_k / sum(A x_k), start uniform."""
    A = np.asarray(A, float)
    n = A.shape[0]
    x = np.full(n, 1.0 / n)
    hist = [x.copy()]
    for k in range(1, max_iter + 1):
        y = A @ x
        y = y / y.sum()
        hist.append(y.copy())
        if np.abs(y - x).max() < tol:
            x = y
            break
        x = y
    lam = float((A @ x).sum() / x.sum())  # x normalised to sum 1 -> lambda = sum(Ax)
    return PowerResult(w=x, lam=lam, iterations=len(hist) - 1, history=hist)


@dataclass
class Consistency:
    lam: float
    ci: float
    cr: float


def consistency(A):
    A = np.asarray(A, float)
    n = A.shape[0]
    lam = power_iteration(A, tol=1e-13).lam
    ci = (lam - n) / (n - 1) if n > 1 else 0.0
    cr = ci / RI[n] if RI[n] > 0 else 0.0
    return Consistency(lam=lam, ci=ci, cr=cr)


def synthesize(W, L):
    """Global priorities: L (alternatives x criteria) @ W."""
    return np.asarray(L, float) @ np.asarray(W, float)


def topsis(X, W, benefit=None):
    """Closeness coefficient (Hwang & Yoon, 1981) with vector normalisation."""
    return topsis_details(X, W, benefit)["closeness"]


def topsis_details(X, W, benefit=None):
    """TOPSIS with intermediate results: d_plus (distance to ideal), d_minus (to anti-ideal), closeness."""
    X = np.asarray(X, float)
    W = np.asarray(W, float)
    if benefit is None:
        benefit = np.ones(X.shape[1], bool)
    R = X / np.sqrt((X ** 2).sum(axis=0))
    V = R * W
    best = np.where(benefit, V.max(axis=0), V.min(axis=0))
    worst = np.where(benefit, V.min(axis=0), V.max(axis=0))
    dp = np.sqrt(((V - best) ** 2).sum(axis=1))
    dm = np.sqrt(((V - worst) ** 2).sum(axis=1))
    return {"d_plus": dp, "d_minus": dm, "closeness": dm / (dp + dm)}


def shift_weight(W, j, x):
    """Set weight j to x, rescale the others so their proportions stay and the sum is 1."""
    W = np.asarray(W, float)
    rest = np.delete(np.arange(len(W)), j)
    out = np.empty_like(W)
    out[j] = x
    out[rest] = W[rest] / W[rest].sum() * (1 - x)
    return out


def leader(W, L):
    return int(np.argmax(synthesize(W, L)))


def crossover(W, L, j, lo=0.0, hi=1.0, n=2001):
    """Smallest weight x on criterion j (scanning lo..hi) where the leader differs from the leader at
    the current weights; refined by bisection on the score gap. Returns None if it never changes."""
    W = np.asarray(W, float)
    base = leader(W, L)
    xs = np.linspace(lo, hi, n)
    # scan away from the current weight in both directions; return the nearest switch
    cur = W[j]
    cands = []
    for direction in (xs[xs >= cur], xs[xs <= cur][::-1]):
        prev = cur
        for x in direction:
            if leader(shift_weight(W, j, x), L) != base:
                a, b = prev, x
                other = leader(shift_weight(W, j, x), L)
                for _ in range(60):
                    m = (a + b) / 2
                    g = synthesize(shift_weight(W, j, m), L)
                    if g[base] >= g[other]:
                        a = m
                    else:
                        b = m
                cands.append((a + b) / 2)
                break
            prev = x
    if not cands:
        return None
    return min(cands, key=lambda c: abs(c - cur))
