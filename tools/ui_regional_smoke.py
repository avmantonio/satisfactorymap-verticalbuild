"""Daily regional 3D contracts, not an exhaustive option matrix.

Known region from solo_autosave_1.sav. Only fixture setup and observation use
app APIs; entry, exit, filters, altitude and camera use the real controls.
"""


def observe_draws(page):
    """Observe the GPU boundary, not the renderer's self-reported drawn flag."""
    page.add_init_script("""(() => {
      window.__uiRegionalDraws = new WeakMap();
      for (const Type of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) {
        if (!Type) continue;
        for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
          const original = Type.prototype[name];
          if (!original) continue;
          Type.prototype[name] = function(...args) {
            const result = original.apply(this, args);
            if (this.canvas && this.canvas.matches('.regionalSceneCanvas')) {
              const counts = window.__uiRegionalDraws;
              counts.set(this.canvas, (counts.get(this.canvas) || 0) + 1);
            }
            return result;
          };
        }
      }
    })()""")


def sidebar_count_snapshot(page):
    return page.evaluate("""() => ({
      rows: Filters.getBuildingSearchEntries().map((row) => ({
        category: row.category,
        subcategory: row.subcategory || '',
        label: row.label,
        count: row.countElement && row.countElement.textContent,
      })),
      groups: Array.from(document.querySelectorAll(
        '#categoryNavColumn .categoryNavRow .groupLabel, '
        + '#categoryDetailPane .categoryDetailGroup .filterGroup .groupLabel'
      ), (label) => label.textContent),
    })""")


def audit_regional_sidebar_counts(page):
    return page.evaluate("""() => {
      const entries = Filters.getBuildingSearchEntries();
      const occupants = RegionalViewer.visitOccupants();
      const resolved = Filters.resolveRegionalVisibility(occupants);
      const byType = new Map();
      occupants.forEach((occupant) => {
        const row = resolved[occupant.id];
        if (row && row.typePath) byType.set(row.typePath, (byType.get(row.typePath) || 0) + 1);
      });
      const countTypes = (rows) => {
        const paths = new Set();
        rows.forEach((row) => (row.typePaths || []).forEach((path) => paths.add(path)));
        let total = 0;
        paths.forEach((path) => { total += byType.get(path) || 0; });
        return total;
      };
      const rowMismatches = [];
      const zeroRegionalRows = entries.filter((entry) => countTypes([entry]) === 0).length;
      entries.forEach((entry) => {
        const row = entry.checkbox && entry.checkbox.closest('.filterRow');
        const count = row && row.querySelector('.count');
        const expected = countTypes([entry]);
        if (!count || Number(count.textContent) !== expected) {
          rowMismatches.push({ label: entry.label, expected, actual: count && count.textContent });
        }
      });

      const categories = new Map();
      entries.forEach((entry) => {
        if (!categories.has(entry.category)) categories.set(entry.category, []);
        categories.get(entry.category).push(entry);
      });
      const navRows = Array.from(document.querySelectorAll('#categoryNavColumn .categoryNavRow'));
      const detailGroups = Array.from(document.querySelectorAll('#categoryDetailPane .categoryDetailGroup'));
      const categoryMismatches = [];
      const subcategoryMismatches = [];
      let changedCategoryTotals = 0;
      let changedSubcategoryTotals = 0;
      categories.forEach((rows, category) => {
        const expected = countTypes(rows);
        if (expected !== rows.reduce((sum, row) => sum + Number(row.count || 0), 0)) {
          changedCategoryTotals++;
        }
        const navIndex = navRows.findIndex((nav) => {
          const label = nav.querySelector('.groupLabel');
          return label && label.textContent === category + ' (' + expected + ')';
        });
        if (navIndex < 0) {
          categoryMismatches.push({ category, expected, actual: null });
          return;
        }
        const subcategories = new Map();
        rows.forEach((entry) => {
          if (!entry.subcategory) return;
          if (!subcategories.has(entry.subcategory)) subcategories.set(entry.subcategory, []);
          subcategories.get(entry.subcategory).push(entry);
        });
        const labels = detailGroups[navIndex]
          ? Array.from(detailGroups[navIndex].querySelectorAll('.filterGroup .groupTitle .groupLabel'))
          : [];
        subcategories.forEach((subRows, subcategory) => {
          const subExpected = countTypes(subRows);
          if (subExpected !== subRows.reduce((sum, row) => sum + Number(row.count || 0), 0)) {
            changedSubcategoryTotals++;
          }
          const wanted = subcategory + ' (' + subExpected + ')';
          if (!labels.some((label) => label.textContent === wanted)) {
            subcategoryMismatches.push({ category, subcategory, expected: subExpected });
          }
        });
      });
      return {
        rowMismatches,
        categoryMismatches,
        subcategoryMismatches,
        scopedRows: entries.length,
        changedRows: entries.filter((entry) => Number(entry.countElement.textContent) !== entry.count).length,
        zeroRegionalRows,
        changedCategoryTotals,
        changedSubcategoryTotals,
      };
    }""")


def run(page, check, *, capture=None, review=False):
    page.set_default_timeout(30000)
    page.evaluate("""() => {
      HeightRegion.commitRectangle(
        { minX: 699, maxX: 761, minY: 5328, maxY: 5390 },
        { min: -80, max: 120 }, SaveClient.getSessionStamp().saveEpoch);
      HeightView.dismiss();
      const rows = SelectionTool.collectInBox(699, 761, 5328, 5390);
      if (!rows.length) throw new Error('solo fixture region has no selectable objects');
      SelectionTool.setRecords([rows[0]]);
    }""")

    def snapshot():
        return page.evaluate("""() => ({
          region: HeightRegion.getCommitted(),
          heightViewOpen: HeightView.isOpen(),
          selection: SelectionTool.identitySnapshot(),
          edits: EditorTool.opCount(), stamp: SaveClient.getSessionStamp(),
          centre: [MapApp.map.getCenter().lat, MapApp.map.getCenter().lng, MapApp.map.getZoom()],
          altitude: { min: MapApp.altitudeRange.min, max: MapApp.altitudeRange.max }
        })""")

    def idle():
        page.wait_for_function("RegionalViewer.state() === 'idle' && SaveClient.isReady()", timeout=120000)
        page.locator("#regionalViewer").wait_for(state="hidden")
        resources = page.evaluate("RegionalViewer.evidence().adapter")
        check("exit releases regional resources", not any(resources.values()), resources)
        check("exit removes regional canvas", page.locator("canvas.regionalSceneCanvas").count() == 0)
        check("2D map is usable again", page.locator("#map").is_visible())
        check("global class/category counters are restored", sidebar_count_snapshot(page) == global_filter_counts)
        check("2.5D panel restores its prior visibility",
              page.locator("#heightView").is_visible() == before["heightViewOpen"])

    def enter():
        page.locator("#regionalEnterBtn").click()
        page.wait_for_function("RegionalViewer.state() === 'active'", timeout=120000)
        page.locator("#regionalViewerHost canvas").wait_for(state="visible")
        check("2.5D is suspended while 3D is active", not page.evaluate("HeightView.isOpen()"))
        page.locator("#heightView").wait_for(state="hidden")
        page.wait_for_function("""() => {
          const canvas = document.querySelector('#regionalViewerHost canvas');
          return canvas && window.__uiRegionalDraws.get(canvas) > 0;
        }""", timeout=10000)
        view = page.evaluate("RegionalViewer.inspect()")
        check("3D submits visible geometry to WebGL",
              any(row["drawn"] for row in view["occupants"]))
        return view

    # 1. Start with 2.5D open and a subset selected. Back must restore both,
    # not select all occupants again when rebuilding the height view.
    page.locator("#regionalReopenBtn").click()
    page.locator("#heightView").wait_for(state="visible")
    before = snapshot()
    global_filter_counts = sidebar_count_snapshot(page)
    first = enter()
    if capture:
        page.screenshot(path=capture)
    if review:
        page.pause()
    regional_audit = audit_regional_sidebar_counts(page)
    check("regional class, category and subcategory counters match the 3D region",
          not regional_audit["rowMismatches"]
          and not regional_audit["categoryMismatches"]
          and not regional_audit["subcategoryMismatches"]
          and regional_audit["changedRows"] > 0
          and regional_audit["zeroRegionalRows"] > 0
          and regional_audit["changedCategoryTotals"] > 0
          and regional_audit["changedSubcategoryTotals"] > 0,
          regional_audit)
    regional_filter_counts = sidebar_count_snapshot(page)
    ids = sorted(row["id"] for row in first["occupants"])
    canvas = page.locator("#regionalViewerHost canvas")
    canvas.focus()
    canvas.press("ArrowLeft")
    camera = page.evaluate("RegionalViewer.inspect().camera")
    check("keyboard orbit changes the camera", camera["position"] != first["camera"]["position"])

    page.locator("#uncheckAllButton").click()
    page.wait_for_function("RegionalViewer.inspect().occupants.every(row => !row.drawn)")
    check("shared filters hide 3D objects without removing membership",
          sorted(page.evaluate("RegionalViewer.inspect().occupants.map(row => row.id)")) == ids)
    check("regional counters do not follow visibility toggles",
          sidebar_count_snapshot(page) == regional_filter_counts
          and not audit_regional_sidebar_counts(page)["rowMismatches"])
    page.locator("#checkAllButton").click()
    page.wait_for_function("RegionalViewer.inspect().occupants.some(row => row.drawn)")

    section_before = page.evaluate("RegionalViewer.inspect().outline")
    bounds = page.evaluate("Altitude.getRange()")
    page.locator("#altitudeMinMetre").fill(str((bounds["min"] + bounds["max"]) / 2))
    page.locator("#altitudeMinMetre").press("Tab")
    section = page.evaluate("RegionalViewer.inspect()")
    check("altitude changes the visible section, not the committed region",
          section["outline"] != section_before
          and sorted(row["id"] for row in section["occupants"]) == ids
          and page.evaluate("HeightRegion.getCommitted()") == before["region"])
    check("regional counters do not follow the visual Z slice",
          sidebar_count_snapshot(page) == regional_filter_counts
          and not audit_regional_sidebar_counts(page)["rowMismatches"])
    page.locator("#regionalResetBtn").click()
    reset = page.evaluate("RegionalViewer.inspect().camera")
    midpoint = [(lo + hi) / 2 for lo, hi in zip(section["outline"]["min"], section["outline"]["max"])]
    check("reset camera frames the current section",
          all(abs(actual - expected) < 0.001 for actual, expected in zip(reset["target"], midpoint)))
    page.locator("#regionalBackBtn").click()
    idle()
    check("visiting 3D preserves region, selection, save, undo and 2D view", snapshot() == before)

    # 2. Cancel a dispatched query; a late response must not resurrect it.
    page.evaluate("""() => {
      window.__uiLateRegional = null;
      SaveClient.installRegionalQueryTransport(() => new Promise(resolve => {
        window.__uiLateRegional = resolve;
      }));
    }""")
    page.locator("#regionalEnterBtn").click()
    page.wait_for_function("typeof window.__uiLateRegional === 'function'")
    page.locator("#regionalViewerCancelBtn").click()
    page.evaluate("window.__uiLateRegional(new Uint8Array([0, 1, 2, 3]))")
    page.wait_for_function("!SaveClient.isRegionalQueryPending()")
    idle()
    check("cancelled late response leaves the save and 2D state intact", snapshot() == before)
    second = enter()
    check("a fresh visit works after cancellation", sorted(row["id"] for row in second["occupants"]) == ids)
    page.keyboard.press("Escape")
    idle()
    check("Escape returns without changing 2D state", snapshot() == before)

    # 3. Enter with 2.5D closed: failure, retry and Back must keep it closed.
    page.evaluate("HeightView.dismiss()")
    before = snapshot()
    page.evaluate("""async () => {
      const script = document.querySelector('script[src*="regional_viewer.js"]');
      const query = new URL(script.src).search;
      const scene = await import('/regional_scene.js' + query);
      scene.setRegionalSceneTestFailure('shader');
    }""")
    page.locator("#regionalEnterBtn").click()
    page.locator("#regionalViewerDialog").wait_for(state="visible", timeout=120000)
    idle()
    check("renderer failure preserves the save and 2D state", snapshot() == before)
    page.locator("#regionalViewerDialogRetry").click()
    page.wait_for_function("RegionalViewer.state() === 'active'", timeout=120000)
    page.wait_for_function("""() => {
      const canvas = document.querySelector('#regionalViewerHost canvas');
      return canvas && window.__uiRegionalDraws.get(canvas) > 0;
    }""", timeout=10000)
    page.locator("#regionalBackBtn").click()
    idle()
    check("retry recovers a usable viewer and returns safely", snapshot() == before)

    enter()
    page.locator("#regionalViewerHost canvas").evaluate("""(canvas) => {
      canvas.dispatchEvent(new Event('webglcontextlost', { cancelable: true }));
    }""")
    page.locator("#regionalViewerDialog").wait_for(state="visible")
    idle()
    check("active renderer failure restores global counters", sidebar_count_snapshot(page) == global_filter_counts)
    page.evaluate("document.getElementById('regionalViewerDialog').close()")
