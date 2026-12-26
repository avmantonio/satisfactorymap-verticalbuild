"""Study-only transfer step: move approved actor-local GLBs into the viewer.

Not part of the normal build: tools/build_site.py never imports this module.
Run explicitly when a study delivery is approved, then commit the transferred
GLBs and catalog under map/static/map/regional_models/:

    python tools/regional_deliveries.py

Never glob the extraction cache.
"""

import hashlib
import json
from pathlib import Path


# Study folder under models3d/, approval record, exact class -> current
# delivery. A class listed by an earlier study must leave that study when a
# later study replaces it, so publication has one source per class.
STUDIES = (
    ("conveyor-lifts-study", "r4/visual-approval.json", {
        f"Build_ConveyorLiftMk{tier}_C": f"r4/mk{tier}/model.glb" for tier in range(1, 7)
    }),
    ("", "segunda-pasada-aprobaciones.json", {
        "Build_Blender_C": "blender-packager-volume-pilots/blender/Blender_solid_proxy.glb",
        "Build_Packager_C": "blender-packager-volume-pilots/packager/Packager_solid_proxy.glb",
        "Build_OilRefinery_C": "refinery-manufacturer-volume-pilots/refinery/Refinery_solid_proxy.glb",
        "Build_ManufacturerMk1_C": "refinery-manufacturer-volume-pilots/manufacturer/Manufacturer_solid_proxy.glb",
        "Build_GeneratorFuel_C": "fuel-coal-volume-pilots/fuel/FuelGenerator_solid_proxy.glb",
        "Build_GeneratorCoal_C": "fuel-coal-volume-pilots/coal/CoalGenerator_solid_proxy.glb",
        "Build_GeneratorNuclear_C": "nuclear-geothermal-volume-pilots/nuclear/NuclearPowerPlant_solid_proxy_r02.glb",
        "Build_GeneratorGeoThermal_C": "nuclear-geothermal-volume-pilots/geothermal/GeothermalGenerator_solid_proxy.glb",
        "Build_SmelterMk1_C": "smelter-water-extractor-volume-pilots/smelter/revisions/r03-pipe-receiver/delivery/smelter.glb",
        "Build_WaterPump_C": "smelter-water-extractor-volume-pilots/water-extractor/revisions/r03-clean-volumes/delivery/water-extractor.glb",
        "Build_MinerMk2_C": "storage-miners-volume-pilots/miner-mk2/r01/miner-mk2.glb",
        "Build_MinerMk3_C": "storage-miners-volume-pilots/miner-mk3/r01/miner-mk3.glb",
        "Build_StorageContainerMk1_C": "storage-miners-volume-pilots/storage-mk1/r04/storage-mk1.glb",
        "Build_StorageContainerMk2_C": "storage-miners-volume-pilots/storage-mk2/r04/storage-mk2.glb",
        "Build_ConveyorAttachmentMerger_C": "conveyor-routing-lowpoly/r2/merger/model.glb",
        "Build_ConveyorAttachmentMergerPriority_C": "conveyor-routing-lowpoly/r2/priority/model.glb",
        "Build_ConveyorAttachmentSplitter_C": "conveyor-routing-lowpoly/r2/splitter/model.glb",
        "Build_ConveyorAttachmentSplitterSmart_C": "conveyor-routing-lowpoly/r2/smart/model.glb",
        "Build_ConveyorAttachmentSplitterProgrammable_C": "conveyor-routing-lowpoly/r2/programmable/model.glb",
        "Build_ConveyorAttachmentMergerLift_C": "conveyor-routing-lowpoly/r2/mergerlift/model.glb",
        "Build_ConveyorAttachmentMergerPriorityLift_C": "conveyor-routing-lowpoly/r2/prioritylift/model.glb",
        "Build_ConveyorAttachmentSplitterLift_C": "conveyor-routing-lowpoly/r2/splitterlift/model.glb",
        "Build_ConveyorAttachmentSplitterSmartLift_C": "conveyor-routing-lowpoly/r2/smartlift/model.glb",
        "Build_ConveyorAttachmentSplitterProgrammableLift_C": "conveyor-routing-lowpoly/r2/programmablelift/model.glb",
        "Build_LookoutTower_C": "proxy-families/estaciones/Build_LookoutTower_C/Build_LookoutTower_C_proxy.glb",
    }),
    ("advanced-production-volume-pilots", "current-deliveries.json", {
        "Build_HadronCollider_C": "particle-accelerator/ParticleAccelerator_solid_proxy.glb",
        "Build_Converter_C": "converter/Converter_solid_proxy.glb",
        "Build_QuantumEncoder_C": "revisions/r03/quantum-encoder/QuantumEncoder_solid_proxy.glb",
    }),
    ("depot-well-extractor-volume-pilots", "approvals.json", {
        "Build_CentralStorage_C": "depot/model.glb",
        "Build_FrackingExtractor_C": "well-extractor/model.glb",
        "Build_FrackingSmasher_C": "well-pressurizer/model.glb",
    }),
    ("portals-alien-power-volume-pilots", "visual-approval.json", {
        "Build_Portal_C": "main-portal/model.glb",
        "Build_PortalSatellite_C": "satellite-portal/model.glb",
        "Build_AlienPowerBuilding_C": "alien-power-augmenter/model.glb",
    }),
    ("sink-train-station-volume-pilots", "approval-R1.json", {
        "Build_ResourceSink_C": "awesome-sink/awesome-sink.glb",
        "Build_TrainStation_C": "train-station/train-station.glb",
        "Build_TrainDockingStation_C": "freight-platform-solid/freight-platform-solid.glb",
        "Build_TrainDockingStationLiquid_C": "freight-platform-fluid/freight-platform-fluid.glb",
    }),
    ("truck-stations-hub-volume-pilots", "approval-R1.json", {
        "Build_TruckStation_C": "truck-station/model.glb",
        "Build_FluidTruckStation_C": "fluid-truck-station/model.glb",
        "Build_TradingPost_C": "hub/model.glb",
        "Build_HubTerminal_C": "hub-terminal/model.glb",
    }),
    # Clean rebuild of the basic-production trio; replaces the former
    # machinery Constructor delivery and the procedural Foundry/Assembler.
    ("core-production-clean-rebuild-r2", "approval-R2.json", {
        "Build_ConstructorMk1_C": "constructor/model.glb",
        "Build_FoundryMk1_C": "foundry/model.glb",
        "Build_AssemblerMk1_C": "assembler/model.glb",
    }),
)


def approved_hash(record, approval, relative):
    folder = Path(relative).parent
    if record == "r4/visual-approval.json":
        if approval["visualApproval"] is True and approval["revision"] == "r4":
            return approval["sha256"][relative]
    elif record == "current-deliveries.json":
        pilot = approval["pilots"][folder.name]
        if pilot["visual_status"] == "accepted_by_user" and pilot["directory"] == folder.as_posix():
            return pilot["glb_sha256"]
    elif record == "approvals.json":
        if approval["visualApproval"] == "approved":
            return approval["models"][folder.name]["model.glb"]
    elif approval["visual_approval"] == "approved":
        if record == "visual-approval.json" and approval["approved_by"] == "user":
            return approval["glb_sha256"][folder.name]
        if record == "segunda-pasada-aprobaciones.json" and approval["approved_by"] == "user":
            return approval["approved_sha256"][relative]
        if record == "approval-R1.json" and approval["revision"] == "R1":
            return approval["approved_sha256"][relative]
        if record == "approval-R2.json" and approval["revision"] == "R2":
            return approval["approved_sha256"][relative]
    return None


def publish_models(source, target):
    catalog = {}
    for study, record, models in STUDIES:
        root = Path(source) / study
        if not root.exists():
            continue
        try:
            approval = json.loads((root / record).read_text(encoding="utf-8-sig"))
        except (OSError, ValueError) as error:
            print(f"Skipping {study}: {error}")
            continue
        for name, relative in models.items():
            try:
                expected = approved_hash(record, approval, relative)
                data = (root / relative).read_bytes()
            except (KeyError, TypeError, OSError) as error:
                print(f"Skipping {name}: {error}")
                continue
            digest = hashlib.sha256(data).hexdigest()
            if digest != expected:
                print(f"Skipping {name}: no matching visual approval")
                continue
            filename = f"{name}.{digest[:16]}.glb"
            (Path(target) / filename).write_bytes(data)
            catalog[name] = filename
    (Path(target) / "deliveries.js").write_text(
        "// Approved deliveries transferred into the viewer by the study step\n"
        "// (tools/regional_deliveries.py); the normal build copies this catalog as-is.\n"
        "export const deliveries = " + json.dumps(catalog, indent=2) + ";\n", encoding="utf-8")
    print(f"Regional viewer: {len(catalog)} approved models")


if __name__ == "__main__":
    repo = Path(__file__).resolve().parent.parent
    target = repo / "map" / "static" / "map" / "regional_models"
    target.mkdir(parents=True, exist_ok=True)
    publish_models(repo / "game_data" / "generated" / "models3d", target)
