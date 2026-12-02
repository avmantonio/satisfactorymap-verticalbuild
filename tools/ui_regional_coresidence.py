"""Stress-trial wasm co-residence on the named large-save cube.

Not the daily suite. Not an 8,000-occupant search. If this cube is empty or
REGION_TOO_LARGE, stop — do not pick another rectangle.

  py tools/ui_regional_coresidence.py --native-only
  py tools/ui_behaviour.py --serve --suite coresidence --save map/uploads/BuildITBIIIIIG_210726-231135.sav
"""

from __future__ import annotations

import json
import os
import sys
import tempfile
import time

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIXTURE = os.path.join(REPO, "tools", "fixtures", "regional-stress-coresidence.json")
RECT = {"minX": 1484, "maxX": 1494, "minY": 4441, "maxY": 4476}
BAND = {"min": -80, "max": 200}


def _dump_bin():
    base = os.path.join(
        REPO, "rust_parser", "target", "release", "examples", "regional_scene_dump"
    )
    if os.path.isfile(base + ".exe"):
        return base + ".exe"
    if os.path.isfile(base):
        return base
    sys.exit("regional_scene_dump missing; cargo build -p sav_tauri --release --example regional_scene_dump")


def native_precheck():
    """One admission query of the named cube. Stop if empty or refused."""
    sys.path.insert(0, os.path.join(REPO, "tools"))
    import check_regional_parity as parity

    with open(FIXTURE, encoding="utf-8") as fh:
        spec = json.load(fh)
    case = spec["cases"][0]
    save = os.path.join(REPO, spec["save"].replace("/", os.sep))
    if not os.path.isfile(save):
        sys.exit("named save missing: %s — do not hunt another file" % save)
    request = parity.case_request(case, 0)
    dump_dir = tempfile.mkdtemp(prefix="regional-coresidence-")
    out_path = os.path.join(dump_dir, case["id"] + ".bin")
    print("native admission: %s" % case["id"], flush=True)
    print("save: %s" % save, flush=True)
    print("rectMapPx: %s  cutZM: %s" % (case["rectMapPx"], case["cutZM"]), flush=True)
    started = time.monotonic()
    raw = parity.native_dump(_dump_bin(), save, request, out_path)
    elapsed_ms = int((time.monotonic() - started) * 1000)
    decoded = parity.native_to_decoded(raw)
    print("dump %d ms  kind=%s n=%s code=%s" % (
        elapsed_ms, decoded.get("kind"), decoded.get("n"), decoded.get("code")), flush=True)
    if decoded.get("kind") == "error":
        print("STOP: named cube returned %s — do not pick another rectangle" % decoded.get("code"), flush=True)
        return 2
    n = int(decoded.get("n") or 0)
    if n < 1:
        print("STOP: named cube admitted 0 occupants — do not pick another rectangle", flush=True)
        return 2
    print("native admission count: %d" % n, flush=True)
    return 0


def run(page, check):
    page.set_default_timeout(300000)
    timing = page.evaluate(
        """async (cube) => {
          const fail = [];
          const liveZero = (label) => {
            const live = RegionalViewer.evidence().adapter;
            const leftover = Object.keys(live).filter((k) => (live[k] || 0) > 0);
            if (leftover.length) fail.push(label + ':' + JSON.stringify(live));
            if (document.querySelector('#regionalViewerHost canvas, canvas.regionalSceneCanvas')) {
              fail.push(label + '-canvas');
            }
          };
          const waitUntil = (pred, label, ms) => new Promise((resolve, reject) => {
            const start = Date.now();
            const tick = () => {
              Promise.resolve().then(pred).then((ok) => {
                if (ok) resolve(true);
                else if (Date.now() - start > (ms || 180000)) reject(new Error(label || 'timeout'));
                else setTimeout(tick, 40);
              }, reject);
            };
            tick();
          });
          const stamp = SaveClient.getSessionStamp();
          const width0 = document.getElementById('map').getBoundingClientRect().width;
          HeightRegion.commitRectangle(cube.rect, cube.band, stamp.saveEpoch);
          HeightView.dismiss();
          const t0 = performance.now();
          await RegionalViewer.enter();
          await waitUntil(() => RegionalViewer.state() === 'active', 'active', 180000);
          const enterMs = Math.round(performance.now() - t0);
          const inspect = RegionalViewer.inspect() || {};
          const n = (inspect.occupants && inspect.occupants.length) || 0;
          const widthActive = document.getElementById('map').getBoundingClientRect().width;
          RegionalViewer.exit('back');
          await waitUntil(() => RegionalViewer.state() === 'idle' && SaveClient.isReady(), 'idle', 180000);
          liveZero('after-exit');
          const width1 = document.getElementById('map').getBoundingClientRect().width;
          return {
            fail, enterMs, n,
            width0, widthActive, width1,
            buckets: MapApp.layer.buckets.length,
            wasm: (performance && performance.memory && performance.memory.usedJSHeapSize) || null
          };
        }""",
        {"rect": RECT, "band": BAND},
    )
    check("named cube nonempty", (timing.get("n") or 0) > 0, "n=" + str(timing.get("n")))
    check("enter reached active", "active" not in str(timing.get("fail") or []), timing.get("fail"))
    check("2D width restored", abs((timing.get("width1") or 0) - (timing.get("width0") or 0)) <= 1,
          "%s vs %s" % (timing.get("width1"), timing.get("width0")))
    check("teardown live resources", not any(
        str(item).startswith("after-exit") for item in (timing.get("fail") or [])
    ), timing.get("fail"))
    print("  timing enterMs=%s occupants=%s buckets=%s" % (
        timing.get("enterMs"), timing.get("n"), timing.get("buckets")), flush=True)


if __name__ == "__main__":
    if "--native-only" in sys.argv:
        sys.exit(native_precheck())
    sys.exit("pass --native-only, or run via ui_behaviour.py --suite coresidence")
