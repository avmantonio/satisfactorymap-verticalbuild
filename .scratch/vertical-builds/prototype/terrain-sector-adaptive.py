"""Local bounded TIN experiment: spend detail at measured height errors.

Delaunay meshes are continuous within each crop, not a proven cross-tile scheme.
Tolerance is sampled at native vertices, NOT a continuous Hausdorff guarantee.
"""
import argparse
import json
import time
from pathlib import Path

import numpy as np
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import Delaunay


def fit(heights, tolerance, max_points=6000, max_iterations=40):
    side = heights.shape[0]
    grid = np.array(list(range(0, side - 1, 32)) + [side - 1])
    x, y = np.meshgrid(grid, grid)
    selected = set(zip(x.ravel().tolist(), y.ravel().tolist()))
    xx, yy = np.meshgrid(np.arange(side), np.arange(side))
    query = np.column_stack((xx.ravel(), yy.ravel()))
    start = time.perf_counter()
    for iteration in range(max_iterations):
        xy = np.array(sorted(selected))
        z = heights[xy[:, 1], xy[:, 0]]
        tri = Delaunay(xy)
        result = LinearNDInterpolator(tri, z)(query).reshape(heights.shape)
        error = np.abs(result - heights)
        if not np.isfinite(error).all():
            raise ValueError("Incomplete TIN")
        if error.max() <= tolerance or len(selected) >= max_points or iteration == max_iterations - 1:
            break
        # Add at most one worst native witness per current triangle. Avoid dumping
        # many adjacent samples into an error band that one new vertex can repair.
        simplex = tri.find_simplex(query)
        bad = np.flatnonzero(error.ravel() > tolerance)
        order = bad[np.argsort(error.ravel()[bad])[::-1]]
        used = set()
        added = 0
        for index in order:
            cell = int(simplex[index])
            if cell in used:
                continue
            used.add(cell)
            selected.add(tuple(query[index]))
            added += 1
            if added >= 256 or len(selected) >= max_points:
                break
    vertices = np.column_stack((xy, z))
    faces = tri.simplices.copy()
    # scipy's 2D simplices are counterclockwise: +Z-facing surface.
    return vertices, faces, {"toleranceM": tolerance, "vertices": len(vertices), "triangles": len(faces),
                             "iterations": iteration + 1, "p95ErrorM": float(np.percentile(error, 95)),
                             "maxErrorM": float(error.max()), "sampledToleranceMet": bool(error.max() <= tolerance),
                             "seconds": time.perf_counter() - start}


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--study", type=Path, required=True)
    args = p.parse_args()
    report = args.study / "adaptive.json"
    if report.exists() or (args.study / "seams.json").exists():
        p.error("Do not overwrite prior evidence")
    plan = json.loads((args.study / "plan.json").read_text(encoding="utf-8"))
    result = {"kind": "bounded local TIN, sampled error, not production stitching", "sectors": []}
    for sector in plan["sectors"]:
        heights = np.load(args.study / (sector["id"] + "-native.npy"))
        rows = []
        for tolerance in (8, 4, 2):
            vertices, faces, metrics = fit(heights, tolerance)
            file = args.study / f"{sector['id']}-adaptive-{tolerance}.npz"
            np.savez_compressed(file, vertices=vertices, faces=faces)
            rows.append(metrics)
            print(sector["id"], metrics, flush=True)
        result["sectors"].append({"id": sector["id"], "candidates": rows})
    report.write_text(json.dumps(result, indent=2) + "\n", encoding="utf-8")
    # The chosen steep/plateau crops are adjacent at x=2286 m and share Y.
    left = np.load(args.study / "steep-native.npy")
    right = np.load(args.study / "plateau-native.npy")
    seams = {"nativeMaxDifferenceM": float(np.max(np.abs(left[:, -1] - right[:, 0]))), "adaptive": []}
    for tolerance in (8, 4, 2):
        values = []
        for sector, x in (("steep", 254), ("plateau", 0)):
            with np.load(args.study / f"{sector}-adaptive-{tolerance}.npz") as data:
                v = data["vertices"]
                query = np.column_stack((np.full(255, x), np.arange(255)))
                values.append(LinearNDInterpolator(v[:, :2], v[:, 2])(query))
        difference = np.abs(values[0] - values[1])
        seams["adaptive"].append({"toleranceM": tolerance,
                                  "maxIndependentBorderDifferenceM": float(difference.max()),
                                  "p95IndependentBorderDifferenceM": float(np.percentile(difference, 95))})
    (args.study / "seams.json").write_text(json.dumps(seams, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
