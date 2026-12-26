"""Evaluate native height crops with actual triangle interpolation, not bilinear.

Consumes the external terrain-sector-pilot.py plan. Writes local data/images and
numerical evidence only. No production defaults or source visibility acceptance.
"""
import argparse
import hashlib
import json
import time
from pathlib import Path

import numpy as np
from PIL import Image


def anchors(size, spacing):
    return np.array(list(range(0, size - 1, spacing)) + [size - 1])


def reconstruct(heights, spacing):
    side = heights.shape[0]
    grid = anchors(side, spacing)
    low = np.clip(np.searchsorted(grid, np.arange(side), side="right") - 1, 0, len(grid) - 2)
    high = low + 1
    fraction = (np.arange(side) - grid[low]) / (grid[high] - grid[low])
    x0, y0 = np.meshgrid(grid[low], grid[low])
    x1, y1 = np.meshgrid(grid[high], grid[high])
    fx, fy = np.meshgrid(fraction, fraction)
    a, b, c, d = heights[y0, x0], heights[y0, x1], heights[y1, x0], heights[y1, x1]
    # Mesh diagonal 00->11, with the same winding in both triangles.
    result = np.where(fx >= fy, a * (1 - fx) + b * (fx - fy) + d * fy,
                      a * (1 - fy) + c * (fy - fx) + d * fx)
    return result, grid


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--study", type=Path, required=True)
    args = p.parse_args()
    target = args.study / "heights.json"
    if target.exists():
        p.error("Preserve existing evidence; use a new study")
    plan = json.loads((args.study / "plan.json").read_text(encoding="utf-8"))
    start = time.perf_counter()
    report = {"kind": "native base heights only; source masks and independent rock topology not validated", "sectors": []}
    for sector in plan["sectors"]:
        native = np.full((255, 255), np.nan)
        duplicates = []
        tile_checks = []
        for tile in sector["landscape"]:
            png = Path(tile["png"])
            if png.parent.name != tile["owner"]:
                raise ValueError("Ambiguous same-name texture export resolved the wrong Landscape owner")
            if hashlib.sha256(png.read_bytes()).hexdigest() != tile["pngSha256"]:
                raise ValueError("PNG changed")
            with Image.open(png) as image:
                if image.mode != "RGBA" or image.size != (128, 128):
                    raise ValueError("Unsupported native texture")
                rgba = np.array(image, dtype=np.uint16)
            bias = tile["heightmapScaleBias"]
            if any(abs(bias[k] - v) > 1e-8 for k, v in dict(X=1/128, Y=1/128, Z=0, W=0).items()):
                raise ValueError("Atlas/subtexture layout requires explicit decoding")
            local = ((rgba[:, :, 0] << 8).astype(np.int32) + rgba[:, :, 1] - 32768) / 128
            box = tile["cachedLocalBox"]
            discrepancy = max(abs(float(local.min()) - box["Min"]["Z"]), abs(float(local.max()) - box["Max"]["Z"]))
            if discrepancy > 1e-4:
                raise ValueError("Native decoded range disagrees with cached bounds")
            x, y = [round(value - lo) for value, lo in zip(tile["xyM"], sector["minXYM"])]
            decoded = local + tile["zOffsetM"]
            region = native[y:y+128, x:x+128]
            present = np.isfinite(region)
            duplicates.extend(np.abs(region[present] - decoded[present]).tolist())
            if present.any() and np.max(np.abs(region[present] - decoded[present])) > 1 / 128 + 1e-6:
                raise ValueError("Native seam mismatch; do not smooth it away")
            region[~present] = decoded[~present]
            tile_checks.append({"component": tile["component"], "pngSha256": tile["pngSha256"],
                                "cachedRangeMaxDiscrepancyM": discrepancy})
        if not np.isfinite(native).all():
            raise ValueError("Missing native data")
        np.save(args.study / (sector["id"] + "-native.npy"), native)
        candidates = []
        for spacing in (32, 16, 8, 4, 2, 1):
            tick = time.perf_counter()
            reconstructed, grid = reconstruct(native, spacing)
            error = np.abs(native - reconstructed)
            side = len(grid)
            candidates.append({"spacingM": spacing, "vertices": side * side, "triangles": 2 * (side - 1)**2,
                               "p50ErrorM": float(np.percentile(error, 50)), "p95ErrorM": float(np.percentile(error, 95)),
                               "maxErrorM": float(error.max()), "reconstructSeconds": time.perf_counter() - tick,
                               "rawFloat32PositionUint32IndexBytes": side * side * 12 + 2 * (side - 1)**2 * 12})
        report["sectors"].append({"id": sector["id"], "minXYM": sector["minXYM"], "extentM": 254,
                                  "worldHeightRangeM": [float(native.min()), float(native.max())],
                                  "nativeSeamMaxDifferenceM": max(duplicates, default=0),
                                  "tileChecks": tile_checks, "candidates": candidates})
    report["seconds"] = time.perf_counter() - start
    target.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
