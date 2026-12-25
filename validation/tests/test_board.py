import numpy as np

from pa_validation.board import currents, scatter, solved


def test_one_lamp_on_four_cells_has_nearly_all_their_volts() -> None:
    cells = [
        {"id": f"c{i}", "kind": "cell", "plus": str(i), "minus": str(i + 1)}
        | {"emf": 1.5, "internalResistance": 0.25}
        for i in range(4)
    ]
    now = currents([*cells, {"id": "l", "kind": "lamp", "a": "0", "b": "4"}])
    assert np.isclose(now["l"], now["c0"], rtol=1e-9)
    assert 0.0595 < now["l"] < 0.06


def test_a_fuse_opens_a_short_circuit() -> None:
    cell = {"id": "c", "kind": "cell", "plus": "0", "minus": "1", "emf": 1.5}
    fuse = {"id": "f", "kind": "fuse", "a": "0", "b": "1", "ohms": 0.3, "rating": 0.5}
    out = solved([cell | {"internalResistance": 0.25}, fuse])
    assert out["melted"] == ["f"]
    assert out["currents"] == {"c": 0.0, "f": 0.0}


def test_what_flows_into_a_post_flows_out_of_it() -> None:
    rng = np.random.default_rng(7)
    for _ in range(5):
        parts = scatter(rng)
        now = currents(parts)
        posts: dict[str, float] = {}
        for p in parts:
            i = now[str(p["id"])]
            cell = p["kind"] == "cell"
            here, there = (p["minus"], p["plus"]) if cell else (p["a"], p["b"])
            posts[str(here)] = posts.get(str(here), 0) - i
            posts[str(there)] = posts.get(str(there), 0) + i
        assert max(abs(i) for i in posts.values()) < 1e-8
