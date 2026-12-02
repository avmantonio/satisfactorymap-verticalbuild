"""Parity-trial Tauri shell (S-03): rebuilt WebView, native command, enter/exit.

Not localhost Chrome. Shared dist or cargo library tests alone do not close this.

    python tools/ui_regional_tauri.py
    python tools/ui_behaviour.py --suite tauri
"""

from __future__ import annotations

import json
import os
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TAURI_DIR = os.path.join(REPO, "rust_parser", "tauri")
CONF_PATH = os.path.join(TAURI_DIR, "tauri.conf.json")
SAVE_CLIENT = os.path.join(REPO, "map", "static", "map", "save_client.js")
MAIN_RS = os.path.join(TAURI_DIR, "src", "main.rs")
DIST_INDEX = os.path.join(REPO, "dist", "index.html")
BUILD_RS = os.path.join(TAURI_DIR, "build.rs")


def cargo_target_dir():
    env_dir = os.environ.get("CARGO_TARGET_DIR")
    if env_dir:
        return env_dir
    completed = subprocess.run(
        ["cargo", "metadata", "--format-version", "1", "--no-deps"],
        cwd=os.path.join(REPO, "rust_parser"),
        capture_output=True,
        text=True,
        check=True,
    )
    return json.loads(completed.stdout)["target_directory"]


def sav_tauri_exe():
    name = "sav_tauri.exe" if os.name == "nt" else "sav_tauri"
    return os.path.join(cargo_target_dir(), "release", name)
RECT = {"minX": 699, "maxX": 761, "minY": 5328, "maxY": 5390}
BAND = {"min": -80, "max": 120}
INIT_SCRIPT = """(() => {
  window.__uiRegionalDraws = new WeakMap();
  window.__tauriInvokeLog = [];
  window.__uiWorkerScripts = [];
  const origWorker = window.Worker;
  if (origWorker) {
    window.Worker = function(scriptUrl, options) {
      window.__uiWorkerScripts.push(String(scriptUrl));
      return new origWorker(scriptUrl, options);
    };
    window.Worker.prototype = origWorker.prototype;
  }
  const spyInvoke = () => {
    const core = window.__TAURI__ && window.__TAURI__.core;
    if (!core || core.__uiSpied) return;
    core.__uiSpied = true;
    const orig = core.invoke.bind(core);
    core.invoke = (cmd, args) => {
      window.__tauriInvokeLog.push(String(cmd));
      return orig(cmd, args);
    };
  };
  spyInvoke();
  const wrapClient = () => {
    if (!window.SaveClient || SaveClient.__uiSpied) return;
    SaveClient.__uiSpied = true;
    const wrap = (name, label) => {
      const orig = SaveClient[name];
      if (typeof orig !== "function") return;
      SaveClient[name] = function(...args) {
        window.__tauriInvokeLog.push(label);
        return orig.apply(this, args);
      };
    };
    wrap("loadSavePath", "load");
    wrap("queryRegionalScene", "regional_scene");
  };
  wrapClient();
  document.addEventListener("DOMContentLoaded", () => { spyInvoke(); wrapClient(); });
  for (const Type of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
    if (!Type) continue;
    for (const name of ["drawArrays", "drawElements", "drawArraysInstanced", "drawElementsInstanced"]) {
      const original = Type.prototype[name];
      if (!original) continue;
      Type.prototype[name] = function(...args) {
        const result = original.apply(this, args);
        if (this.canvas && this.canvas.matches(".regionalSceneCanvas")) {
          const counts = window.__uiRegionalDraws;
          counts.set(this.canvas, (counts.get(this.canvas) || 0) + 1);
        }
        return result;
      };
    }
  }
})()"""


def free_port():
    sock = socket.socket()
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
    sock.close()
    return port


def wait_js(page, expression, timeout_ms=120000, interval=0.2):
    """Poll via CDP Runtime.evaluate. Playwright wait_for_function uses page
    eval() and Tauri CSP forbids unsafe-eval."""
    deadline = time.monotonic() + timeout_ms / 1000.0
    last = None
    while time.monotonic() < deadline:
        try:
            last = page.evaluate(expression)
            if last:
                return last
        except Exception as error:
            last = error
        time.sleep(interval)
    raise TimeoutError("timed out waiting for %s (%s)" % (expression, last))


def wait_cdp(port, timeout=90):
    url = "http://127.0.0.1:%d/json/version" % port
    deadline = time.monotonic() + timeout
    last = None
    while time.monotonic() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=1) as response:
                return json.loads(response.read().decode("utf-8"))
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError) as error:
            last = error
            time.sleep(0.25)
    raise RuntimeError("WebView2 CDP did not open on port %d (%s)" % (port, last))


def static_checks(check):
    with open(CONF_PATH, encoding="utf-8") as fh:
        conf = json.load(fh)
    csp = conf["app"]["security"]["csp"]
    check("Tauri CSP is self-only for scripts", "script-src 'self'" in csp, csp)
    check("Tauri CSP has no CDN host", "https://cdn" not in csp and "unpkg.com" not in csp, csp)
    check("Tauri CSP allows ipc connect", "ipc:" in csp, csp)
    check("Tauri embeds shared dist", conf["build"]["frontendDist"].replace("\\", "/") == "../../dist")
    with open(SAVE_CLIENT, encoding="utf-8") as fh:
        client = fh.read()
    check(
        "SaveClient maps queryRegionalScene to invoke regional_scene",
        'case "queryRegionalScene"' in client and 'invoke("regional_scene"' in client,
    )
    with open(MAIN_RS, encoding="utf-8") as fh:
        main = fh.read()
    check("native regional_scene command is registered", "async fn regional_scene" in main and "regional_scene," in main)
    check("rebuilt dist exists", os.path.isfile(DIST_INDEX), DIST_INDEX)


def ensure_dist(check):
    data_js = os.path.join(REPO, "map", "static", "map", "data.js")
    dist_js = os.path.join(REPO, "dist", "data.js")
    if not os.path.isfile(DIST_INDEX) or (
        os.path.isfile(data_js) and os.path.isfile(dist_js)
        and os.path.getmtime(data_js) > os.path.getmtime(dist_js)
    ):
        print("building dist/ (--skip-wasm)", flush=True)
        subprocess.check_call(
            [sys.executable, os.path.join(REPO, "tools", "build_site.py"), "--skip-wasm"],
            cwd=REPO,
        )
    check("dist/index.html present after build", os.path.isfile(DIST_INDEX))
    with open(os.path.join(REPO, "dist", "data.js"), encoding="utf-8") as fh:
        dist_data = fh.read()
    check("dist exposes MapApp.loadSavePath for desktop", "MapApp.loadSavePath = loadLocalPath" in dist_data)


def ensure_exe(check):
    exe = sav_tauri_exe()
    dist_newer = os.path.isfile(DIST_INDEX) and (
        not os.path.isfile(exe) or os.path.getmtime(DIST_INDEX) > os.path.getmtime(exe)
    )
    if not os.path.isfile(exe) or dist_newer:
        print("building sav_tauri --release (embeds current dist/)", flush=True)
        if dist_newer:
            os.utime(BUILD_RS, None)
        subprocess.check_call(
            ["cargo", "build", "-p", "sav_tauri", "--release"],
            cwd=os.path.join(REPO, "rust_parser"),
        )
    else:
        print("reusing %s" % exe, flush=True)
    check("sav_tauri.exe exists", os.path.isfile(exe), exe)
    return exe


def native_binding_test(check):
    print("cargo test -p sav_tauri --release --test regional_scene", flush=True)
    completed = subprocess.run(
        ["cargo", "test", "-p", "sav_tauri", "--release", "--test", "regional_scene"],
        cwd=os.path.join(REPO, "rust_parser"),
        capture_output=True,
        text=True,
    )
    check(
        "native AppSession regional_scene tests",
        completed.returncode == 0,
        (completed.stdout + completed.stderr)[-800:],
    )


def run_window(page, save, check):
    page.set_default_timeout(120000)
    csp_errors = []
    page.on("pageerror", lambda error: csp_errors.append(str(error)))
    page.on(
        "console",
        lambda msg: csp_errors.append(msg.text)
        if msg.type == "error" else None,
    )
    wait_js(page, """() => !!(window.SaveClient && window.MapApp
      && SaveClient.isTauri && typeof MapApp.loadSavePath === 'function')""", 60000)
    page.evaluate(INIT_SCRIPT)
    check("desktop shell sets SaveClient.isTauri", page.evaluate("() => SaveClient.isTauri() === true"))
    check("window.__TAURI__ is present", page.evaluate("() => !!(window.__TAURI__ && window.__TAURI__.core && window.__TAURI__.core.invoke)"))
    page.evaluate("path => MapApp.loadSavePath(path)", save)
    wait_js(page, """() => !!(window.SaveClient && SaveClient.isReady() && window.MapApp
      && MapApp.layer && MapApp.layer.buckets && MapApp.layer.buckets.length > 0)""", 300000)
    identity = page.evaluate("""() => ({
      tauri: SaveClient.isTauri(),
      file: MapApp.currentFile || "",
      buckets: MapApp.layer.buckets.length,
      workers: window.__uiWorkerScripts.slice(),
      invokes: window.__tauriInvokeLog.slice()
    })""")
    check("native path load used tauri: currentFile", str(identity["file"]).startswith("tauri:"), identity["file"])
    check("load invoked native load command", "load" in identity["invokes"], identity["invokes"])
    check("Tauri load did not spawn worker.js", not any("worker.js" in script for script in identity["workers"]), identity["workers"])
    check("empty state hidden after native load", not page.is_visible("#dockEmptyState"))
    check("2D map is visible after native load", page.is_visible("#map"))
    width_before = page.evaluate("document.getElementById('map').getBoundingClientRect().width")

    page.evaluate(
        """({rect, band}) => {
          HeightRegion.commitRectangle(rect, band, SaveClient.getSessionStamp().saveEpoch);
          HeightView.dismiss();
        }""",
        {"rect": RECT, "band": BAND},
    )
    page.locator("#regionalEnterBtn").click()
    wait_js(page, "() => RegionalViewer.state() === 'active'", 120000)
    page.locator("#regionalViewerHost canvas").wait_for(state="visible")
    wait_js(page, """() => {
      const canvas = document.querySelector('#regionalViewerHost canvas');
      return !!(canvas && window.__uiRegionalDraws.get(canvas) > 0);
    }""", 15000)
    view = page.evaluate("RegionalViewer.inspect()")
    occupants = view.get("occupants") or []
    check("enter reached active with occupants", bool(occupants), len(occupants))
    check("3D submits visible geometry to WebGL", any(row.get("drawn") for row in occupants))
    invokes = page.evaluate("window.__tauriInvokeLog.slice()")
    check("enter used native regional_scene command", "regional_scene" in invokes, invokes)
    ids = sorted(row["id"] for row in occupants)
    page.locator("#uncheckAllButton").click()
    wait_js(page, "() => RegionalViewer.inspect().occupants.every(row => !row.drawn)")
    check(
        "shared filters hide 3D without membership loss",
        sorted(page.evaluate("RegionalViewer.inspect().occupants.map(row => row.id)")) == ids,
    )
    page.locator("#checkAllButton").click()
    wait_js(page, "() => RegionalViewer.inspect().occupants.some(row => row.drawn)")
    page.locator("#regionalBackBtn").click()
    wait_js(page, "() => RegionalViewer.state() === 'idle' && SaveClient.isReady()", 120000)
    page.locator("#regionalViewer").wait_for(state="hidden")
    resources = page.evaluate("RegionalViewer.evidence().adapter")
    check("exit releases regional resources", not any(resources.values()), resources)
    check("exit removes regional canvas", page.locator("canvas.regionalSceneCanvas").count() == 0)
    width_after = page.evaluate("document.getElementById('map').getBoundingClientRect().width")
    check("2D map width restored after exit", abs(width_before - width_after) <= 1, "%s -> %s" % (width_before, width_after))
    check("2D buckets still present after exit", page.evaluate("MapApp.layer.buckets.length > 0"))
    check("committed Height-view region survives exit", page.evaluate("!!HeightRegion.getCommitted()"))
    check("no CSP/page errors in the Tauri webview", not csp_errors, csp_errors[:5])


def run_suite(save, check, headed=True):
    static_checks(check)
    ensure_dist(check)
    native_binding_test(check)
    exe = ensure_exe(check)
    if not os.path.isfile(exe):
        return
    port = free_port()
    env = os.environ.copy()
    env["WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS"] = (
        "--remote-debugging-port=%d --remote-allow-origins=*" % port
    )
    print("launching %s  CDP :%d" % (exe, port), flush=True)
    proc = subprocess.Popen([exe], cwd=REPO, env=env)
    try:
        wait_cdp(port)
        from playwright.sync_api import sync_playwright
        with sync_playwright() as playwright:
            browser = playwright.chromium.connect_over_cdp("http://127.0.0.1:%d" % port)
            try:
                page = None
                deadline = time.monotonic() + 60
                while time.monotonic() < deadline and page is None:
                    for context in browser.contexts:
                        if context.pages:
                            page = context.pages[0]
                            break
                    if page is None:
                        time.sleep(0.25)
                if page is None:
                    check("Tauri webview page attached", False, "no CDP page")
                    return
                run_window(page, save, check)
            finally:
                try:
                    browser.close()
                except Exception:
                    pass
    finally:
        proc.terminate()
        try:
            proc.wait(timeout=15)
        except subprocess.TimeoutExpired:
            proc.kill()


def pick_save(explicit=None):
    if explicit:
        path = os.path.abspath(explicit)
        if not os.path.isfile(path):
            sys.exit("save missing: " + path)
        return path
    solo = os.path.join(REPO, "map", "uploads", "solo_autosave_1.sav")
    if not os.path.isfile(solo):
        sys.exit("Regional Tauri suite requires map/uploads/solo_autosave_1.sav")
    return solo


def main():
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--save")
    args = parser.parse_args()
    save = pick_save(args.save)
    fails = []

    def check(name, ok, detail=""):
        print(("  PASS  " if ok else "  FAIL  ") + name
              + (("  -- " + str(detail)) if detail else ""), flush=True)
        if not ok:
            fails.append(name)

    started = time.monotonic()
    try:
        run_suite(save, check)
    except Exception as error:
        check("scenario completed", False, str(error))
    print("  %.1fs elapsed" % (time.monotonic() - started), flush=True)
    print("\n%d check(s) failed" % len(fails))
    for name in fails:
        print("  " + name)
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
