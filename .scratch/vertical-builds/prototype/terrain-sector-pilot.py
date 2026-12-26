"""Bounded LOCAL terrain experiment; exports never enter generated/ or releases.

Collect three 254 m research crops, native height samples and selected rock
references. Official geometry is a diagnostic reference, NOT a release supply.
Use --help. Reuses the existing Cue4Parse transport, without installing tooling.
"""
import argparse
import hashlib
import importlib.util
import json
import sys
import time
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

sys.dont_write_bytecode = True


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    result = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(result)
    return result


def main():
    p = argparse.ArgumentParser(description=__doc__)
    for name in ("scan-dir", "transport-helper", "extractor", "config", "output"):
        p.add_argument("--" + name, type=Path, required=True)
    p.add_argument("--reuse-study", type=Path)
    args = p.parse_args()
    if args.output.exists():
        p.error("New output directory required; preserve previous experiments")
    if "generated" in args.output.parts:
        p.error("Reference exports must stay outside generated/")
    args.output.mkdir(parents=True)
    start = time.perf_counter()
    audit = module("piece_audit", Path(__file__).with_name("terrain-piece-audit.py"))
    client = module("existing_transport", args.transport_helper)
    progress = load(args.scan_dir / "export-progress.json")
    if not progress["complete"]:
        raise ValueError("Source census incomplete")
    sources = load(args.scan_dir / "asset-bounds-results.json")
    metadata = {r["path"].replace("FactoryGame/Content/", "/Game/", 1): r for r in sources}
    vista_by_asset = {}
    for asset, source in metadata.items():
        file = args.scan_dir / source["file"]
        if sha(file) != source["sha256"]:
            raise ValueError("Asset properties changed: " + asset)
        materials = [m for row in load(file) for m in row.get("Properties", {}).get("StaticMaterials", [])]
        vista_by_asset[asset] = "vista" in json.dumps(materials).casefold()
    sectors = [{"id": "plateau", "minXYM": [2286, -2286]},
               {"id": "steep", "minXYM": [2032, -2286]},
               {"id": "arch", "minXYM": [1397, -1143]}]
    for sector in sectors:
        sector.update(extentM=254, landscape=[], pieces=[], excludedVista=[])
    for entry in progress["results"]:
        file = args.scan_dir / entry["file"]
        if sha(file) != entry["sha256"]:
            raise ValueError("Source changed: " + entry["cell"])
        rows = load(file)
        if entry["grid"] == "LandscapeGrid":
            proxies = {r["Name"]: r for r in rows if r["Type"] == "LandscapeStreamingProxy"}
            roots = {r["Outer"]["ObjectName"].rsplit(".", 1)[-1].rstrip("'"): r
                     for r in rows if r["Type"] == "SceneComponent" and r["Name"] == "RootComponent0"}
            for row in rows:
                if row["Type"] != "LandscapeComponent":
                    continue
                props = row["Properties"]
                owner = row["Outer"]["ObjectName"].rsplit(".", 1)[-1].rstrip("'")
                root = roots[owner]["Properties"]
                offset = proxies[owner]["Properties"].get("LandscapeSectionOffset", {})
                location = root["RelativeLocation"]
                xy = [location[k] / 100 + props.get("SectionBase" + k, 0) - offset.get(k, 0) for k in ("X", "Y")]
                for sector in sectors:
                    if not all(lo <= value < lo + 254 for lo, value in zip(sector["minXYM"], xy)):
                        continue
                    if root["RelativeScale3D"] != dict(X=100., Y=100., Z=100.) or root.get("RelativeRotation"):
                        raise ValueError("Unsupported Landscape root transform")
                    if props["ComponentSizeQuads"] != 127 or props["NumSubsections"] != 1:
                        raise ValueError("Unsupported native Landscape layout")
                    for i, k in enumerate(("X", "Y")):
                        if abs(location[k] / 100 + props.get("RelativeLocation", {}).get(k, 0) - xy[i]) > 1e-6:
                            raise ValueError("Section/root-relative positions disagree")
                    texture = props["HeightmapTexture"]["ObjectName"].rsplit(".", 1)[-1].rstrip("'")
                    sector["landscape"].append({"cell": entry["cell"], "sourceSha256": entry["sha256"],
                                                "component": row["Name"], "owner": owner, "xyM": xy,
                                                "zOffsetM": location.get("Z", 0) / 100,
                                                "heightTexture": texture, "cachedLocalBox": props["CachedLocalBox"],
                                                "heightmapScaleBias": props["HeightmapScaleBias"],
                                                "sourcePropertiesFile": str(file.resolve())})
        if entry["grid"] != "MainGrid":
            continue
        actors = {r["Name"]: r for r in rows if "Component" not in r["Type"]}
        for row in rows:
            if row["Type"] != "StaticMeshComponent":
                continue
            props = row.get("Properties", {})
            mesh = (props.get("StaticMesh") or {}).get("ObjectPath", "").rsplit(".", 1)[0]
            source = metadata.get(mesh)
            if audit.family(mesh) not in ("Rock/Cliff", "Rock/Arc", "Rock/DesertRock") or not source:
                continue
            if props.get("AttachParent") or "Origin" not in source.get("boundsCm", {}):
                continue
            low, high, scaled = audit.world_bounds(row, source["boundsCm"])
            owner = row.get("Outer", {}).get("ObjectName", "").rsplit(".", 1)[-1].rstrip("'")
            actor = actors.get(owner, {})
            vista = vista_by_asset[mesh]
            for sector in sectors:
                if not all(low[i] <= sector["minXYM"][i] + 254 and high[i] >= sector["minXYM"][i] for i in (0, 1)):
                    continue
                piece = {"cell": entry["cell"], "sourceSha256": entry["sha256"], "component": row["Name"],
                         "actor": owner, "actorClass": actor.get("Type"), "label": actor.get("ActorLabel"),
                         "asset": mesh, "sourceAssetSha256": source["sha256"], "transform": props,
                         "worldBoundsM": [low, high], "scaledLocalBoxSpanM": scaled,
                         "sourceBoundsCm": source["boundsCm"]}
                sector["excludedVista" if vista else "pieces"].append(piece)
    for sector in sectors:
        if len(sector["landscape"]) != 4:
            raise ValueError("Incomplete native crop: " + sector["id"])
    plan = {"startedUtc": datetime.now(timezone.utc).isoformat(), "sectors": sectors,
            "purpose": "local source/reference simplification experiment, not production or approval",
            "scanIndexSha256": sha(args.scan_dir / "export-progress.json"),
            "limits": ["Rock/Cliff, Rock/Arc and Rock/DesertRock root components only",
                       "Explicit Vista materials excluded; other semantic false positives possible",
                       "Attachments, template references, spline/instancing and visibility masks not resolved",
                       "254m research crops, not selected runtime chunk size; no factory/save alignment proof"]}
    (args.output / "plan.json").write_text(json.dumps(plan, indent=2) + "\n", encoding="utf-8")
    assets = sorted({r["asset"] for s in sectors for r in s["pieces"]})
    print("PLAN", [(s["id"], len(s["pieces"]), len(s["excludedVista"])) for s in sectors], "assets", len(assets), flush=True)
    if len(assets) > 48:
        raise ValueError("Bounded pilot asset limit exceeded")
    results = {"textures": [], "meshes": [], "scanPlanSeconds": time.perf_counter() - start}
    reused = load(args.reuse_study / "acquisition.json") if args.reuse_study else {"textures": [], "meshes": []}
    reuse_textures = {r["path"]: r for r in reused["textures"]}
    reuse_meshes = {r["asset"]: r for r in reused["meshes"]}
    with client.Extractor([str(args.extractor), "serve", "--config", str(args.config)], timeout=120) as ex:
        ex.initialize()
        for sector in sectors:
            for tile in sector["landscape"]:
                name = tile["heightTexture"]
                path = "FactoryGame/Content/FactoryGame/Map/GameLevel01/Persistent_Level/_Generated_/" + tile["cell"] + "." + name
                previous = reuse_textures.get(path)
                if previous and sha(Path(previous["file"])) == previous["sha256"]:
                    tile["png"], tile["pngSha256"] = previous["file"], previous["sha256"]
                    results["textures"].append({**previous, "reused": True, "seconds": 0})
                    continue
                out = args.output / "textures" / tile["cell"]
                tick = time.perf_counter()
                status = {"path": path}
                try:
                    status["toolResult"] = ex.call_tool("export_textures", {"game": "satisfactory", "path": path,
                                                                          "format": "png", "outDir": str(out)})
                except Exception as error:
                    # Known tool accounting defect; retained as FAILED diagnostic output.
                    # Independent content/range checks are mandatory in the next stage.
                    status["toolFailure"] = str(error)[:1800]
                pngs = list(out.rglob(name + ".png"))
                if len(pngs) != 1:
                    raise ValueError("No unique diagnostic PNG: " + path)
                tile["png"] = str(pngs[0].resolve())
                tile["pngSha256"] = sha(pngs[0])
                status.update(seconds=time.perf_counter() - tick, file=tile["png"], sha256=tile["pngSha256"])
                results["textures"].append(status)
        for i, asset in enumerate(assets):
            previous = reuse_meshes.get(asset)
            if previous and sha(Path(previous["file"])) == previous["sha256"]:
                results["meshes"].append({**previous, "reused": True, "seconds": 0})
                continue
            tick = time.perf_counter()
            result = ex.call_tool("export_mesh", {"game": "satisfactory", "path": asset,
                                                  "format": "gltf", "lods": "highest", "materials": False,
                                                  "outDir": str(args.output / "mesh-references")})
            files = result.get("rootFiles", [])
            if result.get("failures") or len(files) != 1:
                raise ValueError("Mesh export failed: " + asset)
            file = Path(files[0])
            results["meshes"].append({"asset": asset, "file": str(file), "sha256": sha(file),
                                      "seconds": time.perf_counter() - tick, "bytes": file.stat().st_size})
            print("MESH", i + 1, "/", len(assets), file.name, flush=True)
    results.update(totalSeconds=time.perf_counter() - start,
                   textureToolFailures=sum("toolFailure" in r for r in results["textures"]))
    for sector in sectors:
        sector["families"] = dict(Counter(audit.family(r["asset"]) for r in sector["pieces"]))
    (args.output / "plan.json").write_text(json.dumps(plan, indent=2) + "\n", encoding="utf-8")
    (args.output / "acquisition.json").write_text(json.dumps(results, indent=2) + "\n", encoding="utf-8")
    print("COMPLETE", results["totalSeconds"], "seconds; texture tool failures", results["textureToolFailures"], flush=True)


if __name__ == "__main__":
    main()
