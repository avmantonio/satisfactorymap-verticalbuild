"""Compile local comparisons and sampled silhouette/clearance measurements.

Images/reference-derived GLBs stay external. --evidence may point to a NEW
scratch research JSON containing numerical summaries/hashes only.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import binary_erosion, distance_transform_edt, label
from scipy.spatial import ConvexHull


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def fingerprint(path):
    return {"name": path.name, "bytes": path.stat().st_size,
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}


def mask(path):
    with Image.open(path) as image:
        data = np.array(image.convert("RGBA"))
    result = data[:, :, 3] >= 128
    if result.all() or not result.any():
        raise ValueError("No usable transparent-background silhouette: " + str(path))
    return result


def silhouette(reference, candidate):
    a = reference & ~binary_erosion(reference)
    b = candidate & ~binary_erosion(candidate)
    distance = np.concatenate((distance_transform_edt(~b)[a], distance_transform_edt(~a)[b]))
    return {"iou": float((reference & candidate).sum() / (reference | candidate).sum()),
            "boundaryP95Pixels": float(np.percentile(distance, 95)), "boundaryMaxPixels": float(distance.max())}


def clearance_roi(reference):
    # Empty rays between left/right source silhouettes. Largest eroded connected
    # region is a source-selected projected opening, NOT a walkability proof.
    region = np.zeros(reference.shape, dtype=bool)
    for y, row in enumerate(reference):
        xs = np.flatnonzero(row)
        if len(xs) > 1:
            region[y, xs[0]:xs[-1]+1] = ~row[xs[0]:xs[-1]+1]
    region = binary_erosion(region, iterations=3)
    labels, count = label(region)
    if count == 0:
        return None
    sizes = np.bincount(labels.ravel())
    sizes[0] = 0
    largest = int(np.argmax(sizes))
    return labels == largest if sizes[largest] >= 100 else None


def sheet(directory, groups, columns, output, subtitle):
    width, height = 384, 320
    top, row_header = 85, 50
    canvas = Image.new("RGB", (len(columns)*width, top+len(groups)*(height+row_header)), "#edf0ed")
    draw = ImageDraw.Draw(canvas)
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 17)
        small = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 14)
    except OSError:
        font = small = ImageFont.load_default()
    draw.text((14, 8), subtitle, fill="#18241e", font=font)
    draw.text((14, 33), "LOCAL RESEARCH / official reference-derived candidates / not release assets", fill="#6a4e25", font=small)
    for x, title in enumerate(columns):
        draw.text((x*width+14, 60), title, fill="#18241e", font=small)
    for y, (title, files) in enumerate(groups):
        yy = top+y*(height+row_header)
        draw.text((14, yy+10), title, fill="#18241e", font=font)
        for x, file in enumerate(files):
            with Image.open(directory/file) as source:
                image = source.convert("RGBA")
                image.thumbnail((width, height))
                background = Image.new("RGBA", image.size, "#edf0ed")
                background.alpha_composite(image)
                canvas.paste(background.convert("RGB"), (x*width, yy+row_header))
    canvas.save(output)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--study", type=Path, required=True)
    parser.add_argument("--visual", type=Path, required=True)
    parser.add_argument("--evidence", type=Path, required=True)
    args = parser.parse_args()
    if args.evidence.exists():
        parser.error("Preserve frozen evidence; choose new output")
    render = load(args.visual / "render-report.json")
    if not render.get("complete"):
        raise ValueError("Render batch incomplete")
    groups = []
    metrics = []
    for sector in render["sectors"]:
        variants = sector["variants"]
        for view in range(2):
            reference = mask(args.visual / variants[0]["images"][view])
            rows = []
            for candidate in variants[1:]:
                rows.append({"candidate": candidate["id"], **silhouette(reference, mask(args.visual/candidate["images"][view]))})
            metrics.append({"sector": sector["id"], "view": view, "candidates": rows})
            groups.append((sector["id"] + (" / oblique" if view == 0 else " / side"),
                           [r["images"][view] for r in variants]))
    sheet(args.visual, groups, ["Reference", "Coarse: grid16 + rock2k", "Grid8 + rock8k", "TIN error4 + rock8k", "TIN error2 + rock20k"],
          args.visual/"sector-comparison.png", "Three 254 m terrain crops - fixed cameras and roundtripped GLBs")
    arch = render["archFeature"]
    arch_metrics, arch_groups = [], []
    for view in range(4):
        reference = mask(args.visual / arch[0]["images"][view])
        roi = clearance_roi(reference)
        rows = []
        for candidate in arch[1:]:
            occupied = mask(args.visual/candidate["images"][view])
            row = {"id": candidate["id"], **silhouette(reference, occupied)}
            if roi is not None:
                row["sourceClearanceOccludedFraction"] = float(occupied[roi].mean())
            rows.append(row)
        mutation = None
        if roi is not None:
            yy, xx = np.nonzero(reference)
            points = np.column_stack((xx, yy))
            hull = points[ConvexHull(points).vertices]
            mutant = Image.new("1", (reference.shape[1], reference.shape[0]))
            ImageDraw.Draw(mutant).polygon([tuple(p) for p in hull.tolist()], fill=1)
            mutation = float(np.array(mutant)[roi].mean())
            if mutation < .9:
                raise ValueError("Opening guard not sensitive to filled-silhouette negative control")
        arch_metrics.append({"view": view, "sourceClearancePixels": int(roi.sum()) if roi is not None else 0,
                             "candidates": rows, "filledSilhouetteControlOccludedFraction": mutation})
        arch_groups.append(("ArcLarge_03 / view " + str(view), [r["images"][view] for r in arch]))
    sheet(args.visual, arch_groups, ["Reference", "80 triangles", "240 triangles"], args.visual/"arch-comparison.png",
          "Actual ArcLarge_03 - four views / projected clearance check")
    evidence = {"kind": "research pilot; no production terrain, user approval or full topology proof",
                "heights": load(args.study/"heights.json"), "adaptive": load(args.study/"adaptive.json"),
                "seams": load(args.study/"seams.json"), "render": render, "sectorSilhouettes": metrics,
                "archProjectedClearance": arch_metrics,
                "acquisition": {k: v for k,v in load(args.study/"acquisition.json").items()
                                if k not in ("textures", "meshes")},
                "inputHashes": [fingerprint(args.study/name) for name in ("plan.json", "acquisition.json", "heights.json", "adaptive.json", "seams.json")],
                "comparisonImages": [fingerprint(args.visual/name) for name in ("sector-comparison.png", "arch-comparison.png")],
                "limits": ["Source native visibility masks/templates/attachments/instancing not resolved",
                           "Official rock reductions are LOCAL diagnostics, not redistributable authored geometry",
                           "Height errors are sampled at native vertices, not continuous surface guarantees",
                           "Two sector views/four isolated arch views are not complete landmark acceptance",
                           "Only one adjacent-sector boundary tested; mixed resolutions and world chunking remain open",
                           "No browser/Tauri runtime, memory budget or save/factory frame proof"]}
    args.evidence.parent.mkdir(parents=True, exist_ok=True)
    args.evidence.write_text(json.dumps(evidence, indent=2)+"\n", encoding="utf-8")
    print("Evidence", args.evidence)
    print("Comparisons", args.visual/"sector-comparison.png", args.visual/"arch-comparison.png")
    print("Arch clearance", json.dumps(arch_metrics, indent=2))


if __name__ == "__main__":
    main()
