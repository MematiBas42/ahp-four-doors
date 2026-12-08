"""Tests for the AHP / TOPSIS core (run: cd calc && python -m pytest -q)."""
import numpy as np
import pytest

import ahp


def recip(upper, n):
    """Build a reciprocal matrix from upper-triangle judgments {(i, j): a_ij}."""
    A = np.ones((n, n))
    for (i, j), v in upper.items():
        A[i, j] = v
        A[j, i] = 1.0 / v
    return A


def test_from_upper_builds_reciprocal_matrix():
    A = ahp.from_upper([[2, 3], [4]])  # n = 3: a01=2, a02=3, a12=4
    assert A.shape == (3, 3)
    assert np.allclose(np.diag(A), 1)
    assert A[0, 1] == 2 and A[1, 0] == pytest.approx(0.5)
    assert A[1, 2] == 4 and A[2, 1] == pytest.approx(0.25)
    assert np.allclose(A * A.T, 1)


def test_power_iteration_matches_numpy_principal_eigenvector():
    A = recip({(0, 1): 3, (0, 2): 5, (0, 3): 7, (1, 2): 2, (1, 3): 4, (2, 3): 3}, 4)
    res = ahp.power_iteration(A, tol=1e-12)
    vals, vecs = np.linalg.eig(A)
    k = np.argmax(vals.real)
    v = np.abs(vecs[:, k].real)
    v /= v.sum()
    assert np.allclose(res.w, v, atol=1e-9)
    assert res.lam == pytest.approx(vals.real[k], rel=1e-9)
    assert res.w.sum() == pytest.approx(1.0)


def test_power_iteration_records_history_that_converges():
    A = recip({(0, 1): 3, (0, 2): 5, (1, 2): 2}, 3)
    res = ahp.power_iteration(A, tol=1e-6)
    assert len(res.history) == res.iterations + 1  # x0 plus one entry per iteration
    assert np.allclose(res.history[0], 1 / 3)       # starts from the uniform vector
    deltas = res.deltas
    assert deltas[-1] < 1e-6
    assert all(d2 <= d1 + 1e-15 for d1, d2 in zip(deltas, deltas[1:]))


def test_perfectly_consistent_matrix_has_cr_zero():
    w = np.array([0.5, 0.25, 0.15, 0.10])
    A = w[:, None] / w[None, :]
    c = ahp.consistency(A)
    assert c.lam == pytest.approx(4.0)
    assert c.ci == pytest.approx(0.0, abs=1e-12)
    assert c.cr == pytest.approx(0.0, abs=1e-12)
    res = ahp.power_iteration(A)
    assert np.allclose(res.w, w)


def test_saaty_random_index_and_cr_formula():
    assert ahp.RI[3] == pytest.approx(0.58)
    assert ahp.RI[4] == pytest.approx(0.90)
    A = recip({(0, 1): 2, (0, 2): 1 / 3, (1, 2): 3}, 3)  # cyclic: 0>1>2>0
    c = ahp.consistency(A)
    assert c.ci == pytest.approx((c.lam - 3) / 2)
    assert c.cr == pytest.approx(c.ci / 0.58)
    assert c.cr > 0.10


def test_synthesis_is_weighted_sum_of_local_priorities():
    W = np.array([0.6, 0.4])
    L = np.array([[0.7, 0.2], [0.3, 0.8]])  # rows = alternatives, cols = criteria
    g = ahp.synthesize(W, L)
    assert np.allclose(g, [0.6 * 0.7 + 0.4 * 0.2, 0.6 * 0.3 + 0.4 * 0.8])
    assert g.sum() == pytest.approx(1.0)


def test_topsis_textbook_dominance():
    # alternative 0 dominates on every benefit criterion -> closeness 1, last one dominated -> 0
    X = np.array([[9.0, 9.0], [5.0, 5.0], [1.0, 1.0]])
    c = ahp.topsis(X, np.array([0.5, 0.5]))
    assert c[0] == pytest.approx(1.0)
    assert c[2] == pytest.approx(0.0)
    assert c[0] > c[1] > c[2]


def test_topsis_handles_cost_criteria():
    X = np.array([[10.0, 1.0], [10.0, 5.0]])
    c = ahp.topsis(X, np.array([0.5, 0.5]), benefit=np.array([True, False]))
    assert c[0] > c[1]


def test_weight_sweep_shifts_one_weight_and_keeps_proportions():
    W = np.array([0.4, 0.3, 0.2, 0.1])
    w2 = ahp.shift_weight(W, 0, 0.7)
    assert w2[0] == pytest.approx(0.7)
    assert w2.sum() == pytest.approx(1.0)
    rest = W[1:] / W[1:].sum()
    assert np.allclose(w2[1:] / w2[1:].sum(), rest)


def test_topsis_details_match_closeness():
    X = np.array([[9.0, 2.0], [5.0, 5.0], [1.0, 8.0]])
    W = np.array([0.6, 0.4])
    d = ahp.topsis_details(X, W)
    assert np.allclose(d["closeness"], ahp.topsis(X, W))
    assert np.allclose(d["closeness"], d["d_minus"] / (d["d_plus"] + d["d_minus"]))
    assert (d["d_plus"] >= 0).all() and (d["d_minus"] >= 0).all()


def test_crossover_finds_weight_where_leader_changes():
    W = np.array([0.5, 0.5])
    L = np.array([[0.2, 0.9], [0.8, 0.1]])  # alt1 wins on crit0, alt0 wins on crit1
    x = ahp.crossover(W, L, 0)
    w = ahp.shift_weight(W, 0, x)
    g = ahp.synthesize(w, L)
    assert g[0] == pytest.approx(g[1], abs=1e-6)
