"""Offline terrain research audit; not a production extractor or renderer.

Reads local, game-derived exports and writes ONLY hashes, counts and numerical
measurements. Keep raw JSON/PNG/GLB outside generated/: package_game_data.py
recursively packs that entire directory. Requires Pillow for the PNG check.

python terrain-research-audit.py --persistent Persistent_Level.json \
    --landscape-cell CELL.json --height-png Heightmap_0.png \
    --mesh landscape.glb --mesh hlod.glb --report terrain-source-evidence.json

The height check is deliberately specific to the inspected sample:
LandscapeComponent_1220, raw RG height channels, local scale 100 and Z=100 cm.
A passing sample is NOT whole-map coverage, transform or fidelity acceptance.
"""
import argparse
import hashlib
import json
import math
import struct
from collections import Counter
from pathlib import Path


def fingerprint(path):
    return {"name": path.name, "bytes": path.stat().st_size,
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def percentile(values, fraction):
    ordered = sorted(values)
    return ordered[math.ceil(fraction * (len(ordered) - 1))]


def sample_error(heights, size, spacing):
    # Include the last endpoint explicitly: 127 is not divisible by 2/4/8/16.
    anchors = list(range(0, size - 1, spacing)) + [size - 1]
    intervals = {}
    for lo, hi in zip(anchors, anchors[1:]):
        for coordinate in range(lo, hi):
            intervals[coordinate] = (lo, hi, (coordinate - lo) / (hi - lo))
    intervals[size - 1] = (size - 1, size - 1, 0.0)
    errors = []
    for y in range(size):
        y0, y1, fy = intervals[y]
        for x in range(size):
            x0, x1, fx = intervals[x]
            a = heights[y0 * size + x0] * (1 - fx) + heights[y0 * size + x1] * fx
            b = heights[y1 * size + x0] * (1 - fx) + heights[y1 * size + x1] * fx
            errors.append(abs(a * (1 - fy) + b * fy - heights[y * size + x]))
    return {"spacingM": spacing, "samplesPerSide": len(anchors),
            "medianAbsErrorM": percentile(errors, .5),
            "p95AbsErrorM": percentile(errors, .95), "maxAbsErrorM": max(errors)}


def mesh_summary(path):
    raw = path.read_bytes()
    magic, version, total = struct.unpack_from("<III", raw)
    if (magic, version, total) != (0x46546C67, 2, len(raw)):
        raise ValueError("Invalid GLB header")
    length, kind = struct.unpack_from("<II", raw, 12)
    if kind != 0x4E4F534A:
        raise ValueError("Missing GLB JSON chunk")
    doc = json.loads(raw[20:20 + length])
    accessors = doc["accessors"]
    primitives = [p for mesh in doc["meshes"] for p in mesh["primitives"]]
    if any(p.get("mode", 4) != 4 for p in primitives):
        raise ValueError("Expected triangle primitives")
    return {**fingerprint(path), "images": len(doc.get("images", [])),
            "triangles": sum(accessors[p["indices"]]["count"] // 3 for p in primitives),
            "positions": [{k: accessors[p["attributes"]["POSITION"]].get(k)
                           for k in ("count", "min", "max")} for p in primitives],
            "coordinateWarning": "GLB accessor axes are not save XYZ; compare with source bounds before conversion."}


def analytical_costs():
    # Existing geometry.rs calibration, not rounded wiki extents.
    span_m = 8192 * 22.887 * 4 / 100
    rows = []
    for cell_m in (16, 8, 4, 2, 1):
        side = math.ceil(span_m / cell_m) + 1
        regions = []
        for width_m in (400, 2000):
            q = math.ceil(width_m / cell_m)
            vertices, triangles = (q + 1) ** 2, 2 * q * q
            index_bytes = 2 if vertices <= 65536 else 4
            # Position float32[3], normal float32[3], normalized RGB uint8[3].
            # Actual Three.js attributes can cost more. No driver/CPU overhead.
            gpu_bytes = vertices * 27 + triangles * 3 * index_bytes
            regions.append({"widthM": width_m, "vertices": vertices,
                            "triangles": triangles, "indexBits": index_bytes * 8,
                            "attributeAndIndexBytes": gpu_bytes})
        rows.append({"cellM": cell_m, "samplesPerSide": side,
                     "wholeCropUint16Bytes": side * side * 2,
                     "wholeCropValidityBitsetBytes": (side * side + 7) // 8,
                     "regions": regions})
    return {"mapCropSpanM": span_m,
            "kind": "analytical; no FPS, GPU timing or heap measurements", "rows": rows}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--persistent", required=True, type=Path)
    parser.add_argument("--landscape-cell", required=True, type=Path)
    parser.add_argument("--height-png", required=True, type=Path)
    parser.add_argument("--mesh", action="append", default=[], type=Path)
    parser.add_argument("--report", required=True, type=Path)
    args = parser.parse_args()
    if args.report.exists():
        parser.error("Report already exists; choose a new report to preserve evidence")
    objects = load(args.persistent)
    cells = load(args.landscape_cell)
    classes = Counter(row["Type"] for row in objects)
    meshes = [row for row in objects if row["Type"] == "StaticMesh"]
    hlods = [row for row in objects if row["Type"] == "WorldPartitionHLOD"]
    landscape_meshes = [row for row in meshes if any(
        "LandscapeGrid" in mat.get("MaterialSlotName", "")
        for mat in row.get("Properties", {}).get("StaticMaterials", []))]
    def triangles(rows):
        return sum(sum(s["NumTriangles"] for s in row.get(
            "RenderData", {}).get("LODs", [{}])[0].get("Sections", [])) for row in rows)
    component = next(row for row in cells if row["Type"] == "LandscapeComponent"
                     and row["Name"] == "LandscapeComponent_1220")
    props = component["Properties"]
    if props["ComponentSizeQuads"] != 127:
        raise ValueError("Sample shape changed")
    proxies = [row for row in cells if row["Type"] == "LandscapeStreamingProxy"]
    proxy_name = component["Outer"]["ObjectName"].split(".")[-1].rstrip("'")
    proxy = next(row for row in proxies if row["Name"] == proxy_name)
    root_ref = proxy["Properties"]["RootComponent"]["ObjectName"]
    root_name = root_ref.split(".")[-1].rstrip("'")
    root = next(row for row in cells if row["Type"] == "SceneComponent"
                and row["Name"] == root_name and proxy_name in row["Outer"]["ObjectName"])
    transform = root["Properties"]
    if transform["RelativeScale3D"] != {"X": 100., "Y": 100., "Z": 100.}:
        raise ValueError("Sample scale changed")
    from PIL import Image
    with Image.open(args.height_png) as image:
        if image.size != (128, 128) or image.mode != "RGBA":
            raise ValueError("Expected raw RGBA 128x128 height sample")
        local_z = [((r << 8) + g - 32768) / 128
                   for r, g, b, a in image.getdata()]
    expected = props["CachedLocalBox"]
    if not (abs(min(local_z) - expected["Min"]["Z"]) < .0001
            and abs(max(local_z) - expected["Max"]["Z"]) < .0001):
        raise ValueError("Decoded height range disagrees with source bounds")
    z_offset_m = transform["RelativeLocation"]["Z"] / 100
    report = {
        "kind": "research evidence, not implementation or visual approval",
        "inputs": [fingerprint(p) for p in (args.persistent, args.landscape_cell, args.height_png)],
        "persistent": {"objects": len(objects), "classes": dict(classes),
                       "hlodActorLabelPrefixes": dict(Counter(row.get("ActorLabel", "").split("/")[0] for row in hlods)),
                       "embeddedStaticMeshes": len(meshes), "allEmbeddedFirstLodTriangles": triangles(meshes),
                       "landscapeGridMaterialMeshCount": len(landscape_meshes),
                       "landscapeGridMaterialFirstLodTriangles": triangles(landscape_meshes),
                       "classifierWarning": "Material names are evidence, not a semantic landform allowlist."},
        "landscapeCell": {"classes": dict(Counter(row["Type"] for row in cells)),
                          "sampleComponent": component["Name"], "sampleTransform": transform,
                          "heightPng": {"decodedLocalZRange": [min(local_z), max(local_z)],
                                        "decodedWorldZMRange": [min(local_z) + z_offset_m, max(local_z) + z_offset_m],
                                        "cachedBoundsRangeMatches": True},
                          "spacingExperiment": [sample_error(local_z, 128, n) for n in (1, 2, 4, 8, 16)],
                          "limitation": "One 127m square underwater patch; excludes hard landforms, boundaries, normals and topology."},
        "glbDiagnostics": [mesh_summary(p) for p in args.mesh],
        "costs": analytical_costs(),
        "notProven": ["whole-map coverage", "whole-map transform", "node grounding", "landmark topology",
                      "selected resolution", "runtime budget", "redistribution permission"],
    }
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print("Wrote numerical research evidence:", args.report)
    print(json.dumps(report["landscapeCell"]["spacingExperiment"], indent=2))


if __name__ == "__main__":
    main()
