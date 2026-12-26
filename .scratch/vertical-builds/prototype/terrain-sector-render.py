"""Run in Blender: local-only official-reference reduction and fixed-view evidence.

blender -b --python terrain-sector-render.py -- --study EXTERNAL --output NEW
No output of this experiment is an authorized redistributable terrain asset.
"""
import argparse
import hashlib
import importlib.util
import json
import math
import sys
import time
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.dont_write_bytecode = True


def load(path):
    return json.loads(path.read_text(encoding="utf-8"))


def fingerprint(path):
    return {"bytes": path.stat().st_size, "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}


def delete_objects(objects):
    for obj in objects:
        bpy.data.objects.remove(obj, do_unlink=True)


def import_meshes(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=str(path))
    imported = set(bpy.data.objects) - before
    return [o for o in imported if o.type == "MESH"], imported


def mesh_from(name, vertices, faces, material):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    mesh.materials.append(material)
    return mesh


def object_from(name, mesh):
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def arrays(mesh):
    mesh.calc_loop_triangles()
    return ([tuple(v.co) for v in mesh.vertices], [tuple(t.vertices) for t in mesh.loop_triangles])


def count(mesh):
    mesh.calc_loop_triangles()
    return len(mesh.loop_triangles)


def mesh_bounds(mesh):
    points = np.array([tuple(v.co) for v in mesh.vertices])
    return [points.min(axis=0).tolist(), points.max(axis=0).tolist()]


def clean_mesh(mesh):
    # Decimate/crop can leave degenerate triangles or unused vertices. Rebuild
    # only physical triangles, with fresh topology/normals before GLB roundtrip.
    vertices, triangles = arrays(mesh)
    faces = [f for f in triangles if len(set(f)) == 3
             and (Vector(vertices[f[1]]) - Vector(vertices[f[0]])).cross(
                 Vector(vertices[f[2]]) - Vector(vertices[f[0]])).length > 1e-10]
    used = sorted({i for face in faces for i in face})
    remap = {old: new for new, old in enumerate(used)}
    result = mesh_from(mesh.name + "-clean", [vertices[i] for i in used],
                       [tuple(remap[i] for i in face) for face in faces], mesh.materials[0])
    result.validate(clean_customdata=True)
    result.update(calc_edges=True)
    return result


def reduce_mesh(mesh, target):
    tick = time.perf_counter()
    obj = object_from("reduction-work", mesh.copy())
    bpy.context.view_layer.objects.active = obj
    modifier = obj.modifiers.new("Local reference simplification", "DECIMATE")
    modifier.ratio = min(1., target / count(mesh))
    modifier.use_collapse_triangulate = True
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    result = clean_mesh(obj.data)
    delete_objects([obj])
    return result, time.perf_counter() - tick


def sampled_distance(reference, candidate):
    rv, rf = arrays(reference)
    cv, cf = arrays(candidate)
    rb, cb = BVHTree.FromPolygons(rv, rf, all_triangles=True), BVHTree.FromPolygons(cv, cf, all_triangles=True)
    distances = []
    for points, tree in ((rv, cb), (cv, rb)):
        step = max(1, len(points) // 1024)
        distances.extend(tree.find_nearest(Vector(p))[3] for p in points[::step])
    return {"samples": len(distances), "p95M": float(np.percentile(distances, 95)), "maxM": max(distances),
            "kind": "bidirectional vertex witnesses, not area-weighted or continuous Hausdorff"}


def grid_mesh(heights, spacing, material):
    axis = list(range(0, 254, spacing)) + [254]
    vertices = [(x - 127, y - 127, float(heights[y, x])) for y in axis for x in axis]
    side = len(axis)
    faces = []
    for y in range(side - 1):
        for x in range(side - 1):
            i = y * side + x
            faces.extend(((i, i + 1, i + side + 1), (i, i + side + 1, i + side)))
    return mesh_from("base-grid", vertices, faces, material)


def adaptive_mesh(study, sector, tolerance, material):
    with np.load(study / f"{sector}-adaptive-{tolerance}.npz") as data:
        vertices = data["vertices"].copy()
        vertices[:, :2] -= 127
        return mesh_from("base-TIN", vertices.tolist(), data["faces"].tolist(), material)


def export_roundtrip(path, meshes):
    objects = [object_from("terrain-" + str(i), mesh) for i, mesh in enumerate(meshes)]
    expected = np.array([mesh_bounds(m) for m in meshes])
    expected_bounds = np.array([expected[:, 0, :].min(axis=0), expected[:, 1, :].max(axis=0)])
    expected_triangles = sum(count(m) for m in meshes)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True,
                              export_animations=False, export_cameras=False, export_lights=False)
    delete_objects(objects)
    imported, all_imported = import_meshes(path)
    actual_triangles = sum(count(o.data) for o in imported)
    points = np.array([tuple(o.matrix_world @ v.co) for o in imported for v in o.data.vertices])
    actual_bounds = np.array([points.min(axis=0), points.max(axis=0)])
    delta = float(np.max(np.abs(actual_bounds - expected_bounds)))
    if delta > 1e-4 or actual_triangles != expected_triangles:
        raise ValueError(f"GLB roundtrip changed bounds/counts: delta={delta}, triangles={expected_triangles}->{actual_triangles}")
    return imported, all_imported, {**fingerprint(path), "triangles": actual_triangles,
                                    "boundsMaxRoundtripDeltaM": delta}


def render(objects, camera, file):
    bpy.context.scene.camera = camera
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH":
            obj.hide_render = obj not in objects
    bpy.context.scene.render.filepath = str(file)
    bpy.ops.render.render(write_still=True)


def camera_at(name, target, direction, scale):
    camera = bpy.data.objects.new(name, bpy.data.cameras.new(name))
    bpy.context.collection.objects.link(camera)
    camera.location = Vector(target) + Vector(direction)
    camera.rotation_euler = (Vector(target) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = scale
    camera.data.clip_end = 10000
    return camera


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--study", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    if args.output.exists():
        parser.error("Choose new output; preserve previous comparisons")
    args.output.mkdir(parents=True)
    start = time.perf_counter()
    plan = load(args.study / "plan.json")
    acquisition = load(args.study / "acquisition.json")
    spec = importlib.util.spec_from_file_location("piece_audit", Path(__file__).with_name("terrain-piece-audit.py"))
    audit = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(audit)
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    rock = bpy.data.materials.new("Untextured source rock")
    rock.diffuse_color = (.48, .43, .34, 1)
    ground = bpy.data.materials.new("Native base height study")
    ground.diffuse_color = (.30, .42, .35, 1)
    # Smoke test installed GLB exporter/importer before the batch.
    triangle = mesh_from("roundtrip-smoke", [(0, 0, 0), (1, 0, 0), (0, 1, 1)], [(0, 1, 2)], rock)
    _, smoke_objects, smoke = export_roundtrip(args.output / "LOCAL-smoke.glb", [triangle])
    delete_objects(smoke_objects)
    cache, source_checks = {}, []
    by_asset = {r["asset"]: r for r in acquisition["meshes"]}
    source_bounds = {r["asset"]: r["sourceBoundsCm"] for s in plan["sectors"] for r in s["pieces"]}
    for asset, entry in by_asset.items():
        file = Path(entry["file"])
        if fingerprint(file)["sha256"] != entry["sha256"]:
            raise ValueError("Reference GLB changed")
        objects, imported = import_meshes(file)
        vertices, faces = [], []
        for obj in objects:
            offset = len(vertices)
            # Verified Cue4Parse GLB->Blender is UE (X,-Y,Z)/100.
            # Restore native XYZ metres and reverse winding for the reflection.
            vertices.extend((p.x, -p.y, p.z) for p in (obj.matrix_world @ v.co for v in obj.data.vertices))
            obj.data.calc_loop_triangles()
            faces.extend(tuple(offset + i for i in reversed(t.vertices)) for t in obj.data.loop_triangles)
        source = source_bounds[asset]
        expected = np.array([[(source["Origin"][k] + sign * source["BoxExtent"][k]) / 100 for k in ("X", "Y", "Z")]
                             for sign in (-1, 1)])
        points = np.array(vertices)
        actual = np.array([points.min(axis=0), points.max(axis=0)])
        delta = float(np.max(np.abs(actual - expected)))
        # ExtendedBounds can include padding/WPO margins and need not be tight
        # around exported LOD0. Check containment, never resize geometry to fit.
        outside = float(max(0, np.max(expected[0] - actual[0]), np.max(actual[1] - expected[1])))
        if outside > max(.5, .005 * float(np.max(expected[1] - expected[0]))):
            raise ValueError("Source axes/units/containment mismatch: " + asset + " excess=" + str(outside))
        source_checks.append({"asset": asset, "extendedBoundsMaxDifferenceM": delta,
                              "extendedBoundsOutsideExcessM": outside, "sha256": entry["sha256"]})
        cache[asset] = (vertices, faces)
        delete_objects(imported)
    scene = bpy.context.scene
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "MATERIAL"
    scene.display.shading.show_shadows = True
    scene.display.shading.show_cavity = False
    scene.render.resolution_x, scene.render.resolution_y = 768, 640
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    report = {"kind": "LOCAL ONLY reference-derived experiment, not redistributable authored terrain",
              "blender": bpy.app.version_string, "smoke": smoke, "sourceChecks": source_checks, "sectors": []}
    for sector in plan["sectors"]:
        tick = time.perf_counter()
        x0, y0 = sector["minXYM"]
        vertices, faces = [], []
        for piece in sector["pieces"]:
            vv, ff = cache[piece["asset"]]
            props = piece["transform"]
            rotation = props.get("RelativeRotation", {})
            matrix = Matrix(audit.rotation_matrix(*(rotation.get(k, 0) for k in ("Pitch", "Yaw", "Roll")))).transposed()
            scale = props.get("RelativeScale3D", {})
            matrix = matrix @ Matrix.Diagonal(Vector([scale.get(k, 1) for k in ("X", "Y", "Z")]))
            location = props.get("RelativeLocation", {})
            translation = Vector((location.get("X", 0)/100-x0-127, location.get("Y", 0)/100-y0-127, location.get("Z", 0)/100))
            offset = len(vertices)
            vertices.extend(tuple(matrix @ Vector(v) + translation) for v in vv)
            negative = matrix.determinant() < 0
            faces.extend(tuple(offset + i for i in (reversed(f) if negative else f)) for f in ff)
        mesh = mesh_from("clipped-native-rocks", vertices, faces, rock)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1e-5)
        for position, normal in (((-127, 0, 0), (1, 0, 0)), ((127, 0, 0), (-1, 0, 0)),
                                 ((0, -127, 0), (0, 1, 0)), ((0, 127, 0), (0, -1, 0))):
            bmesh.ops.bisect_plane(bm, geom=list(bm.verts) + list(bm.edges) + list(bm.faces),
                                  dist=1e-5, plane_co=position, plane_no=normal, clear_inner=True)
        bmesh.ops.triangulate(bm, faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        mesh = clean_mesh(mesh)
        bounds = mesh_bounds(mesh)
        if any(bounds[0][i] < -127.001 or bounds[1][i] > 127.001 for i in (0, 1)):
            raise ValueError("Crop failed")
        native = np.load(args.study / (sector["id"] + "-native.npy"))
        cameras = [camera_at("oblique", (0, 0, (native.min()+bounds[1][2])/2), (350, -500, 370),
                             max(410, (bounds[1][2]-native.min())*1.6)),
                   camera_at("side", (0, 0, (native.min()+bounds[1][2])/2), (0, -650, 25),
                             max(330, (bounds[1][2]-native.min())*1.4))]
        reductions = {}
        distances = {}
        for budget in (2000, 8000, 20000):
            reduced, seconds = reduce_mesh(mesh, budget)
            reductions[budget] = reduced
            distances[budget] = {"seconds": seconds, "triangles": count(reduced),
                                 "surfaceDistance": sampled_distance(mesh, reduced)}
        rows = []
        variants = [("reference", grid_mesh(native, 1, ground), mesh),
                    ("coarse", grid_mesh(native, 16, ground), reductions[2000]),
                    ("uniform8", grid_mesh(native, 8, ground), reductions[8000]),
                    ("adaptive4", adaptive_mesh(args.study, sector["id"], 4, ground), reductions[8000]),
                    ("adaptive2", adaptive_mesh(args.study, sector["id"], 2, ground), reductions[20000])]
        for label, base, rocks in variants:
            path = args.output / f"LOCAL-{sector['id']}-{label}.glb"
            imported, imported_all, metrics = export_roundtrip(path, [base, rocks])
            images = []
            for camera in cameras:
                image = args.output / f"{sector['id']}-{label}-{camera.name}.png"
                render(imported, camera, image)
                images.append(image.name)
            rows.append({"id": label, **metrics, "groundTriangles": count(base), "rockTriangles": count(rocks), "images": images})
            delete_objects(imported_all)
        report["sectors"].append({"id": sector["id"], "sourcePieceReferences": len(sector["pieces"]),
                                  "sourceRockTrianglesAfterCrop": count(mesh), "sourceRockBoundsM": bounds,
                                  "cropBuildRenderSeconds": time.perf_counter()-tick,
                                  "reductions": distances, "variants": rows})
        report["secondsSoFar"] = time.perf_counter()-start
        (args.output / "render-report.json").write_text(json.dumps(report, indent=2)+"\n", encoding="utf-8")
        delete_objects(cameras)
        print("SECTOR COMPLETE", sector["id"], rows, flush=True)
    # Isolated actual ArcLarge_03: four fixed views, preserving candidate failures.
    asset = next(a for a in cache if a.endswith("/ArcLarge_03"))
    vv, ff = cache[asset]
    arch = mesh_from("arch-feature", vv, ff, rock)
    bb = mesh_bounds(arch)
    centre = (Vector(bb[0]) + Vector(bb[1])) / 2
    span = max(b-a for a,b in zip(bb[0],bb[1]))
    cameras = [camera_at("arch-view-"+str(i), centre, (math.sin(i*math.pi/2)*200, -math.cos(i*math.pi/2)*200, 5), span*1.35)
               for i in range(4)]
    report["archFeature"] = []
    for label, budget in (("reference", None), ("coarse", 80), ("adaptive4", 240)):
        candidate = arch if budget is None else reduce_mesh(arch, budget)[0]
        obj = object_from("arch-feature", candidate)
        images = []
        for camera in cameras:
            file = args.output / f"arch-feature-{label}-{camera.name}.png"
            render([obj], camera, file)
            images.append(file.name)
        report["archFeature"].append({"id": label, "triangles": count(candidate), "images": images})
        delete_objects([obj])
    report["totalSeconds"] = time.perf_counter()-start
    report["complete"] = True
    (args.output / "render-report.json").write_text(json.dumps(report, indent=2)+"\n", encoding="utf-8")
    print("COMPLETE", report["totalSeconds"], flush=True)


if __name__ == "__main__":
    main()
