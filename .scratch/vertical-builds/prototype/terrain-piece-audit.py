"""Offline world-piece census; no extractor, renderer or production output.

Inputs are the external diagnostics produced by a bounded properties scan:
--persistent Persistent_Level.json --scan-dir piece-scan-v3
--perimeter worldBounds.json --report NEW.json

Verifies raw cell hashes, counts source classes/references, and measures root
StaticMeshComponent bounding boxes using source asset bounds and UE transforms.
Bounding boxes are NOT solid volume, contact proof or visual terrain approval.
All hierarchy levels are included. Foliage/Exploration grids are not scanned.
"""
import argparse
import hashlib
import itertools
import json
import math
import re
from collections import Counter, defaultdict
from pathlib import Path


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def family(path):
    for marker in ("/Rock/", "/Foliage/"):
        if marker in path:
            return marker.strip("/") + "/" + path.split(marker, 1)[1].split("/")[0]
    return "Caves" if "/Caves/" in path else "other"


def rotation_matrix(pitch, yaw, roll):
    p, y, r = map(math.radians, (pitch, yaw, roll))
    cp, sp, cy, sy, cr, sr = math.cos(p), math.sin(p), math.cos(y), math.sin(y), math.cos(r), math.sin(r)
    return ((cp * cy, cp * sy, sp),
            (sr * sp * cy - cr * sy, sr * sp * sy + cr * cy, -sr * cp),
            (-(cr * sp * cy + sr * sy), cy * sr - cr * sp * sy, cr * cp))


def world_bounds(component, source):
    props = component.get("Properties", {})
    location = props.get("RelativeLocation", {})
    rotation = props.get("RelativeRotation", {})
    scale = [props.get("RelativeScale3D", {}).get(k, 1) for k in ("X", "Y", "Z")]
    matrix = rotation_matrix(*(rotation.get(k, 0) for k in ("Pitch", "Yaw", "Roll")))
    origin, extent = source["Origin"], source["BoxExtent"]
    corners = []
    for signs in itertools.product((-1, 1), repeat=3):
        local = [(origin[k] + sign * extent[k]) * scale[i]
                 for i, (k, sign) in enumerate(zip(("X", "Y", "Z"), signs))]
        corners.append([(location.get(k, 0) + sum(local[j] * matrix[j][i] for j in range(3))) / 100
                        for i, k in enumerate(("X", "Y", "Z"))])
    low = [min(p[i] for p in corners) for i in range(3)]
    high = [max(p[i] for p in corners) for i in range(3)]
    scaled = [2 * extent[k] * abs(scale[i]) / 100 for i, k in enumerate(("X", "Y", "Z"))]
    return low, high, scaled


def inside(point, polygon):
    x, y = point
    result = False
    for (ax, ay), (bx, by) in zip(polygon, polygon[1:] + polygon[:1]):
        if (ay > y) != (by > y) and x < (bx - ax) * (y - ay) / (by - ay) + ax:
            result = not result
    return result


def overlaps_perimeter(low, high, polygon):
    # Conservative broadphase: boundary-touching/straddling boxes remain candidates.
    corners = [(low[0], low[1]), (high[0], low[1]), (high[0], high[1]), (low[0], high[1])]
    if any(inside(p, polygon) for p in corners):
        return True
    for (ax, ay), (bx, by) in zip(polygon, polygon[1:] + polygon[:1]):
        t0, t1 = 0., 1.
        for a, delta, lo, hi in ((ax, bx - ax, low[0], high[0]), (ay, by - ay, low[1], high[1])):
            if delta == 0:
                if not lo <= a <= hi:
                    break
            else:
                u, v = sorted(((lo - a) / delta, (hi - a) / delta))
                t0, t1 = max(t0, u), min(t1, v)
                if t0 > t1:
                    break
        else:
            if t0 <= t1:
                return True
    return False


def percentiles(values):
    if not values:
        return None
    values = sorted(values)
    return {key: values[math.ceil(q * (len(values) - 1))]
            for key, q in (("min", 0), ("p50", .5), ("p95", .95), ("max", 1))}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--persistent", type=Path, required=True)
    parser.add_argument("--scan-dir", type=Path, required=True)
    parser.add_argument("--perimeter", type=Path, required=True)
    parser.add_argument("--report", type=Path, required=True)
    args = parser.parse_args()
    if args.report.exists():
        parser.error("Choose a new report; existing evidence is not overwritten")
    progress = load(args.scan_dir / "export-progress.json")
    plan = load(args.scan_dir / "selection-plan.json")
    if not progress["complete"] or len(progress["results"]) != plan["count"]:
        raise ValueError("Incomplete source scan")
    if digest(args.persistent) != plan["sourceSha256"]:
        raise ValueError("Persistent source changed")
    persistent = load(args.persistent)
    spatial = [row for row in persistent if row["Type"] == "WorldPartitionRuntimeCellDataSpatialHash"]
    polygon = [[x / 100, y / 100] for x, y in load(args.perimeter)["perimeter"]["polygon"]]
    sources = load(args.scan_dir / "asset-bounds-results.json")
    bounds = {row["path"].replace("FactoryGame/Content/", "/Game/", 1): row["boundsCm"]
              for row in sources if "boundsCm" in row}
    for entry in sources:
        if "file" in entry and digest(args.scan_dir / entry["file"]) != entry["sha256"]:
            raise ValueError("Asset reference changed: " + entry["path"])
    classes = defaultdict(Counter)
    levels, packages, references, families, skipped, transforms = Counter(), Counter(), Counter(), Counter(), Counter(), Counter()
    cells_digest = hashlib.sha256()
    root_instances = []
    for entry in progress["results"]:
        raw = (args.scan_dir / entry["file"]).read_bytes()
        actual = hashlib.sha256(raw).hexdigest()
        if actual != entry["sha256"]:
            raise ValueError("Raw cell changed: " + entry["cell"])
        cells_digest.update((entry["cell"] + ":" + actual + "\n").encode())
        rows = json.loads(raw)
        classes[entry["grid"]].update(row["Type"] for row in rows)
        levels[f"{entry['grid']}:{entry['hierarchyLevel']}"] += 1
        packages[entry["grid"]] += 1
        actors = {row["Name"]: row for row in rows if row["Type"] not in (
            "StaticMeshComponent", "SceneComponent", "InstancedStaticMeshComponent")}
        for row in rows:
            if row["Type"] != "StaticMeshComponent":
                continue
            props = row.get("Properties", {})
            ref = props.get("StaticMesh", {})
            if not isinstance(ref, dict) or not ref.get("ObjectPath"):
                skipped["missing-mesh-reference"] += 1
                continue
            mesh = re.sub(r"\.\d+$", "", ref["ObjectPath"])
            references[mesh] += 1
            families[family(mesh)] += 1
            if props.get("AttachParent"):
                skipped["attached-child-needs-transform-composition"] += 1
                continue
            source = bounds.get(mesh)
            if source is None:
                skipped["missing-source-bounds"] += 1
                continue
            if "Origin" not in source or "BoxExtent" not in source:
                skipped["bounds-with-omitted-serialized-origin-or-extent"] += 1
                continue
            low, high, scaled = world_bounds(row, source)
            owner_name = row.get("Outer", {}).get("ObjectName", "").rsplit(".", 1)[-1].rstrip("'")
            actor = actors.get(owner_name, {})
            intersects = overlaps_perimeter(low, high, polygon)
            transforms["root-boxes-overlapping-perimeter" if intersects else "root-boxes-outside-perimeter"] += 1
            root_instances.append({"cell": entry["cell"], "asset": mesh, "ownerClass": actor.get("Type"),
                                   "label": actor.get("ActorLabel"), "family": family(mesh),
                                   "worldAabbMinM": low, "worldAabbMaxM": high,
                                   "worldAabbSpanM": [b - a for a, b in zip(low, high)],
                                   "scaledLocalBoxSpanM": scaled, "maxScaledSpanM": max(scaled),
                                   "perimeterOverlap": intersects})
    grouped = defaultdict(list)
    for instance in root_instances:
        if instance["perimeterOverlap"]:
            grouped[instance["family"]].append(instance)
    sensitivity = {}
    for group, instances in sorted(grouped.items()):
        sensitivity[group] = {"measuredRootComponents": len(instances),
                              "maxScaledExtentM": percentiles([r["maxScaledSpanM"] for r in instances]),
                              "retainedBySizeOnly": {str(t): sum(r["maxScaledSpanM"] >= t for r in instances)
                                                     for t in (16, 32, 50, 64, 100)}}
    examples = {}
    for token in ("/Arc/", "Bridge_01", "PlateauShell", "BalloonTree", "/Rubble/"):
        candidates = [r for r in root_instances if token in r["asset"] and r["perimeterOverlap"]]
        if candidates:
            candidates.sort(key=lambda r: r["maxScaledSpanM"])
            examples[token] = [candidates[0], candidates[len(candidates) // 2], candidates[-1]]
    arc_assets = {p: n for p, n in sorted(references.items()) if "/Arc/" in p}
    report = {
        "kind": "source properties/bounds census, not solid geometry or visual acceptance",
        "sourceSha256": digest(args.persistent), "perimeterSha256": digest(args.perimeter),
        "scanIndexSha256": digest(args.scan_dir / "export-progress.json"),
        "verifiedCellDigest": cells_digest.hexdigest(),
        "completeWithinDeclaredScope": True,
        "scope": plan["scope"], "missingReferencedPackages": plan["missingReferencedPackages"],
        "gridMetadataCounts": dict(Counter(r["Properties"].get("GridName") for r in spatial)),
        "scannedPackages": dict(packages), "scannedHierarchyLevels": dict(levels),
        "rawPropertiesBytes": progress["rawBytes"], "classesByGrid": {g: dict(c) for g, c in classes.items()},
        "sourceAssetBounds": {"success": len(bounds), "failures": [r for r in sources if "error" in r]},
        "directStaticMeshComponents": {"uniqueReferencedAssets": len(references), "byAssetFamily": dict(families),
                                       "arcAssets": arc_assets, "skippedForWorldBounds": dict(skipped),
                                       "rootBoxesMeasured": len(root_instances), "rootBoxPerimeterOverlap": dict(transforms)},
        "perimeterOverlappingRootBoxSizeSensitivity": sensitivity,
        "examples": examples,
        "limits": ["MainGrid and LandscapeGrid only; not Foliage/Exploration grids or all source classes",
                   "Counts are source actors/components, not unique physical landforms; no automatic semantic acceptance",
                   "Root boxes only: attached components, spline deformations and instanced placements need separate composition",
                   "World AABB is a conservative spatial bound; box volume is not solid material volume or proof of contact",
                   "Existing generated perimeter/source version parity is not proven; overlap is only candidate broadphase",
                   "No source mesh geometry or terrain texture was exported by this census"],
    }
    args.report.parent.mkdir(parents=True, exist_ok=True)
    args.report.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print("Wrote", args.report)
    print("Packages", dict(packages), "root boxes", len(root_instances), "skipped", dict(skipped))
    print("Source families", dict(families))
    print("Size sensitivity", json.dumps(sensitivity, indent=2))


if __name__ == "__main__":
    main()
