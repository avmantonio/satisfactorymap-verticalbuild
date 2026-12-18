//! Contract tests for the regional scene core (ticket 60 phase 1 / HEC-01, HEC-02,
//! producer half of HEC-03). These are core extract tests, not a runtime viewer pass.

use sav_core::editor::{effective_body, session};
use sav_core::level::parse_full_save_lean;
use sav_core::mapdata;
use sav_core::object::ClassTables;
use sav_core::regional_scene::membership::{admit, Aabb};
use sav_core::regional_scene::wire::{OccupantRow, SceneFrameInput, TypeRow};
use sav_core::reader::StrRef;
use sav_core::regional_scene::{
    admission_weight, assemble_ladder_height_m, assemble_top_transform, classify_volume,
    encode_scene_frame, encoded_frame_size, extract_from_records, is_conveyor_lift_class,
    is_ladder_class, is_path_capable, is_regional_class, read_lightweight_scale,
    read_path_geom_from_props, regional_scene, repair_absent_support_heights, visit_source_records,
    LocalVolume, PathGeom, PathState, PathVertex, RecordKind, RegionalErrorCode, RegionalRequest,
    RelativeRotation, SizeKind, SourceKind, SourceRecord, TopTransform, ADMISSION_BUDGET,
    ADMISSION_LIMIT, MAX_FRAME_BYTES, WEIGHT_LOGISTICS, WEIGHT_MACHINERY, WEIGHT_STRUCTURAL,
};
use sav_core::store::{
    ArrayValue, Header, PropList, Property, PropertyValue, StructValue,
};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::path::PathBuf;

fn vectors() -> Value {
    let path = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("tests/fixtures/regional-scene-v1-vectors.json");
    serde_json::from_str(&std::fs::read_to_string(path).unwrap()).unwrap()
}

fn request_json(value: &Value) -> RegionalRequest {
    RegionalRequest::from_json(&serde_json::to_string(value).unwrap()).unwrap()
}

fn identity_quat() -> [f64; 4] {
    [0.0, 0.0, 0.0, 1.0]
}

fn origin_occupant(id: &str, position_m: [f64; 3], volume: Option<LocalVolume>) -> SourceRecord {
    SourceRecord {
        id: id.to_string(),
        type_path: "/Fixture/Build_Box.Build_Box_C".into(),
        source_kind: SourceKind::Actor,
        position_m,
        quaternion: Some(identity_quat()),
        scale: Some([1.0, 1.0, 1.0]),
        volume,
        path: PathGeom::NotPath,
        top_transform: None,
        height_m: None,
    }
}

fn named_box(extent: [f64; 3], offset: [f64; 3]) -> LocalVolume {
    LocalVolume {
        size_kind: SizeKind::NamedBox,
        extent_m: extent,
        offset_m: offset,
        class_reserve_length: false,
    }
}

fn region_box() -> Aabb {
    Aabb::from_bounds([0.0, 0.0, 0.0], [16.0, 16.0, 20.0])
}

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

fn sha256_hex(bytes: &[u8]) -> String {
    hex(&Sha256::digest(bytes))
}

fn parse_source_kind(s: &str) -> SourceKind {
    match s {
        "actor" => SourceKind::Actor,
        "lightweight" => SourceKind::Lightweight,
        other => panic!("bad sourceKind {other}"),
    }
}

fn parse_record_kind(s: &str) -> RecordKind {
    match s {
        "occupant" => RecordKind::Occupant,
        "path" => RecordKind::Path,
        other => panic!("bad recordKind {other}"),
    }
}

fn parse_size_kind(s: &str) -> SizeKind {
    match s {
        "named-box" => SizeKind::NamedBox,
        "clearance-reserve" => SizeKind::ClearanceReserve,
        "unknown" => SizeKind::Unknown,
        other => panic!("bad sizeKind {other}"),
    }
}

fn parse_path_state(s: &str) -> PathState {
    match s {
        "not-path" => PathState::NotPath,
        "linear" => PathState::Linear,
        "unavailable" => PathState::Unavailable,
        other => panic!("bad pathState {other}"),
    }
}

fn parse_top_transform(value: &Value) -> Option<TopTransform> {
    if value.is_null() {
        return None;
    }
    let obj = value.as_object().expect("topTransform object");
    let t = obj["translationM"].as_array().unwrap();
    let r = obj["rotation"].as_array().unwrap();
    Some(TopTransform {
        translation_m: [
            t[0].as_f64().unwrap(),
            t[1].as_f64().unwrap(),
            t[2].as_f64().unwrap(),
        ],
        rotation: [
            r[0].as_f64().unwrap(),
            r[1].as_f64().unwrap(),
            r[2].as_f64().unwrap(),
            r[3].as_f64().unwrap(),
        ],
        rotation_present: obj["rotationPresent"].as_bool().unwrap(),
        connected_owners: [None; 2],
        passthrough_ends: obj
            .get("passthroughEnds")
            .and_then(|v| v.as_array())
            .map(|a| [a[0].as_bool().unwrap(), a[1].as_bool().unwrap()])
            .unwrap_or([false; 2]),
    })
}

fn f32_row(values: &[Value], n: usize) -> Vec<f32> {
    assert_eq!(values.len(), n);
    values.iter().map(|v| v.as_f64().unwrap() as f32).collect()
}

fn encode_vector(vector: &Value) -> Vec<u8> {
    let request = request_json(&vector["request"]);
    let region = request.effective_region().unwrap();
    let meta = &vector["metadata"];
    let types = meta["types"]
        .as_array()
        .unwrap()
        .iter()
        .map(|row| TypeRow {
            type_path: row["typePath"].as_str().unwrap().to_string(),
            label: row["label"].as_str().unwrap().to_string(),
            category: row["category"].as_str().unwrap().to_string(),
            subcategory: row["subcategory"].as_str().map(str::to_string),
        })
        .collect();
    let occupants: Vec<OccupantRow> = meta["occupants"]
        .as_array()
        .unwrap()
        .iter()
        .map(|row| OccupantRow {
            id: row["id"].as_str().unwrap().to_string(),
            type_index: row["typeIndex"].as_u64().unwrap() as u32,
            source_kind: parse_source_kind(row["sourceKind"].as_str().unwrap()),
            record_kind: parse_record_kind(row["recordKind"].as_str().unwrap()),
            size_kind: parse_size_kind(row["sizeKind"].as_str().unwrap()),
            pose_flags: row["poseFlags"].as_u64().unwrap() as u8,
            path_state: parse_path_state(row["pathState"].as_str().unwrap()),
            uncertainty: row["uncertainty"]
                .as_array()
                .unwrap()
                .iter()
                .map(|v| v.as_str().unwrap().to_string())
                .collect(),
            top_transform: parse_top_transform(&row["topTransform"]),
            height_m: if row["heightM"].is_null() {
                None
            } else {
                Some(row["heightM"].as_f64().unwrap())
            },
        })
        .collect();
    let poses = vector["poses"]
        .as_array()
        .unwrap()
        .iter()
        .map(|row| {
            let vals = f32_row(row.as_array().unwrap(), 16);
            let mut pose = [0.0f32; 16];
            pose.copy_from_slice(&vals);
            pose
        })
        .collect();
    let fragments = vector["fragments"]
        .as_array()
        .unwrap()
        .iter()
        .map(|row| {
            let vals = row.as_array().unwrap();
            [
                vals[0].as_u64().unwrap() as u32,
                vals[1].as_u64().unwrap() as u32,
                vals[2].as_u64().unwrap() as u32,
                vals[3].as_u64().unwrap() as u32,
            ]
        })
        .collect();
    let vertices = vector["vertices"]
        .as_array()
        .unwrap()
        .iter()
        .map(|row| {
            let vals = f32_row(row.as_array().unwrap(), 9);
            let mut vertex = [0.0f32; 9];
            vertex.copy_from_slice(&vals);
            vertex
        })
        .collect();
    let vertex_flags = vector["vertexFlags"]
        .as_array()
        .unwrap()
        .iter()
        .map(|v| v.as_u64().unwrap() as u32)
        .collect();
    let (effective_min, effective_max, empty_reason) = if region.disjoint_z {
        (None, None, Some("DISJOINT_Z"))
    } else if occupants.is_empty() {
        (Some(region.min_m), Some(region.max_m), Some("NO_OCCUPANTS"))
    } else {
        (Some(region.min_m), Some(region.max_m), None)
    };
    encode_scene_frame(&SceneFrameInput {
        request_id: request.request_id,
        origin_m: region.origin_m,
        effective_min,
        effective_max,
        empty_reason,
        types,
        occupants,
        poses,
        fragments,
        vertices,
        vertex_flags,
    })
    .unwrap()
}

#[test]
fn a001_request_validation_rejects_malformed_intervals() {
    let err = RegionalRequest::from_json(
        r#"{"schemaVersion":1,"requestId":"regional:x","xyM":{"minX":0,"maxX":0,"minY":0,"maxY":16},"cutZM":{"min":0,"max":1},"altitudeCapM":null}"#,
    )
    .unwrap_err();
    assert_eq!(err.code, RegionalErrorCode::InvalidRegion);
    assert_eq!(err.details["field"], "xyM");
    assert_eq!(err.request_id.as_deref(), Some("regional:x"));

    let err = RegionalRequest::from_json(
        r#"{"schemaVersion":1,"requestId":"regional:x","xyM":{"minX":0,"maxX":16,"minY":0,"maxY":16},"cutZM":{"min":4,"max":1},"altitudeCapM":null}"#,
    )
    .unwrap_err();
    assert_eq!(err.details["field"], "cutZM");

    let err = RegionalRequest::from_json(
        r#"{"schemaVersion":2,"requestId":"regional:x","xyM":{"minX":0,"maxX":16,"minY":0,"maxY":16},"cutZM":{"min":0,"max":1},"altitudeCapM":null}"#,
    )
    .unwrap_err();
    assert_eq!(err.code, RegionalErrorCode::UnsupportedSchema);
    assert_eq!(err.details["receivedVersion"], 2);

    let err = RegionalRequest::from_json(
        r#"{"schemaVersion":1,"requestId":"regional:x","xyM":{"minX":0,"maxX":16,"minY":0,"maxY":16},"cutZM":{"min":0,"max":1},"altitudeCapM":null,"filters":[]}"#,
    )
    .unwrap_err();
    assert_eq!(err.details["field"], "filters");

    let err = RegionalRequest::from_json("not-json").unwrap_err();
    assert!(err.request_id.is_none());
}

#[test]
fn a001_lightweight_scale_at_record_offset_56() {
    let mut buf = vec![0u8; 96];
    buf[56..64].copy_from_slice(&2.5f64.to_le_bytes());
    buf[64..72].copy_from_slice(&(-1.0f64).to_le_bytes());
    buf[72..80].copy_from_slice(&0.0f64.to_le_bytes());
    assert_eq!(read_lightweight_scale(&buf, 0, 96), Some([2.5, -1.0, 0.0]));
    assert_eq!(read_lightweight_scale(&buf, 0, 70), None);
    assert_eq!(read_lightweight_scale(&buf[..70], 0, 96), None);
}

#[test]
fn a001_eligibility_keeps_unknown_classes_and_drops_hidden() {
    assert!(is_regional_class(
        "/Game/FactoryGame/Buildable/Building/Foundation/Build_Foundation_8x4_01.Build_Foundation_8x4_01_C"
    ));
    assert!(is_regional_class("/Mods/Space/Build_Widget.Build_Widget_C"));
    assert!(!is_regional_class(
        "/Game/FactoryGame/Buildable/Vehicle/Tractor/BP_Tractor.BP_Tractor_C"
    ));
    assert!(!is_regional_class(
        "/Script/FactoryGame.FGConveyorChainActor"
    ));
    assert!(!is_regional_class(
        "/Game/FactoryGame/Buildable/Factory/Pipeline/FlowIndicator/Build_PipelineFlowIndicator.Build_PipelineFlowIndicator_C"
    ));
    assert!(is_regional_class(
        "/Game/FactoryGame/Buildable/Factory/ConveyorLiftMk1/Build_ConveyorLiftMk1.Build_ConveyorLiftMk1_C"
    ));
    assert!(is_regional_class(
        "/Game/FactoryGame/Buildable/Factory/PowerLine/Build_PowerLine.Build_PowerLine_C"
    ));
}

#[test]
fn a001_foundation_is_named_box_with_unfloored_offset() {
    let volume = classify_volume(
        "/Game/FactoryGame/Buildable/Building/Foundation/Build_Foundation_8x4_01.Build_Foundation_8x4_01_C",
        None,
        None,
    )
    .unwrap();
    assert_eq!(volume.size_kind, SizeKind::NamedBox);
    assert_eq!(volume.extent_m, [8.0, 8.0, 4.0]);
    assert_eq!(volume.offset_m, [0.0, 0.0, 0.0]);
}

#[test]
fn a001_zero_scale_is_readable_not_unit() {
    let rec = SourceRecord {
        id: "zero".into(),
        type_path: "/Fixture/Build_Box.Build_Box_C".into(),
        source_kind: SourceKind::Actor,
        position_m: [8.0, 8.0, 10.0],
        quaternion: Some(identity_quat()),
        scale: Some([0.0, 0.0, 0.0]),
        volume: Some(named_box([8.0, 8.0, 4.0], [0.0, 0.0, 2.0])),
        path: PathGeom::NotPath,
        top_transform: None,
        height_m: None,
    };
    let admitted = admit(&rec, region_box()).unwrap().unwrap();
    assert_eq!(admitted.record.scale, Some([0.0, 0.0, 0.0]));
    assert!(admitted.uncertainty.iter().all(|u| u.as_str() != "scale-unknown"));
}

#[test]
fn a002_rotated_scaled_offset_box_and_origin_only_unknowns() {
    let rec = SourceRecord {
        id: "rot".into(),
        type_path: "/Fixture/Build_Box.Build_Box_C".into(),
        source_kind: SourceKind::Actor,
        position_m: [16.0, 8.0, 10.0],
        quaternion: Some([0.0, 0.0, (0.5_f64).sqrt(), (0.5_f64).sqrt()]),
        scale: Some([2.0, 1.0, 1.0]),
        volume: Some(named_box([4.0, 2.0, 2.0], [1.0, 0.0, 0.0])),
        path: PathGeom::NotPath,
        top_transform: None,
        height_m: None,
    };
    assert!(admit(&rec, region_box()).unwrap().is_some());

    let outside = SourceRecord {
        id: "out".into(),
        type_path: "/Fixture/Build_Box.Build_Box_C".into(),
        source_kind: SourceKind::Actor,
        position_m: [40.0, 40.0, 10.0],
        quaternion: Some(identity_quat()),
        scale: Some([1.0, 1.0, 1.0]),
        volume: Some(named_box([2.0, 2.0, 2.0], [0.0, 0.0, 0.0])),
        path: PathGeom::NotPath,
        top_transform: None,
        height_m: None,
    };
    assert!(admit(&outside, region_box()).unwrap().is_none());

    let unknown_inside = SourceRecord {
        id: "unk-in".into(),
        type_path: "/Fixture/Build_Unknown.Build_Unknown_C".into(),
        source_kind: SourceKind::Actor,
        position_m: [1.0, 1.0, 1.0],
        quaternion: None,
        scale: None,
        volume: Some(named_box([20.0, 20.0, 20.0], [0.0, 0.0, 0.0])),
        path: PathGeom::NotPath,
        top_transform: None,
        height_m: None,
    };
    let admitted = admit(&unknown_inside, region_box()).unwrap().unwrap();
    assert!(admitted.uncertainty.iter().any(|u| u.as_str() == "scale-unknown"));
    assert!(admitted.uncertainty.iter().any(|u| u.as_str() == "orientation-unknown"));

    let unknown_outside = SourceRecord {
        position_m: [40.0, 1.0, 1.0],
        id: "unk-out".into(),
        ..unknown_inside
    };
    assert!(admit(&unknown_outside, region_box()).unwrap().is_none());
}

#[test]
fn a002_closed_contacts_slab_and_path_fragments() {
    let face = origin_occupant("face", [16.0, 8.0, 10.0], Some(named_box([2.0, 2.0, 2.0], [0.0, 0.0, 0.0])));
    assert!(admit(&face, region_box()).unwrap().is_some());

    let corner = origin_occupant("corner", [0.0, 0.0, 0.0], None);
    assert!(admit(&corner, region_box()).unwrap().is_some());

    let slab = Aabb::from_bounds([0.0, 0.0, 5.0], [16.0, 16.0, 5.0]);
    let path = SourceRecord {
        id: "path".into(),
        type_path: "/Fixture/Build_Path.Build_Path_C".into(),
        source_kind: SourceKind::Actor,
        position_m: [0.0, 0.0, 0.0],
        quaternion: Some(identity_quat()),
        scale: Some([1.0, 1.0, 1.0]),
        volume: None,
        path: PathGeom::Linear(vec![vec![
            PathVertex { world_m: [0.0, 0.0, 0.0], arrive_m: None, leave_m: None },
            PathVertex { world_m: [0.0, 0.0, 10.0], arrive_m: None, leave_m: Some([0.0, 0.0, 1.0]) },
        ]]),
        top_transform: None,
        height_m: None,
    };
    let admitted = admit(&path, slab).unwrap().unwrap();
    assert_eq!(admitted.path_state, PathState::Linear);
    assert_eq!(admitted.fragments.len(), 1);
    assert_eq!(admitted.fragments[0].vertices.len(), 1);
    assert!(admitted.fragments[0].vertices[0].generated);
    assert_eq!(admitted.fragments[0].vertices[0].world_m, [0.0, 0.0, 5.0]);

    let crossing = SourceRecord {
        id: "cross".into(),
        path: PathGeom::Linear(vec![vec![
            PathVertex { world_m: [-4.0, 8.0, 10.0], arrive_m: None, leave_m: None },
            PathVertex { world_m: [20.0, 8.0, 10.0], arrive_m: Some([1.0, 0.0, 0.0]), leave_m: None },
        ]]),
        ..path.clone()
    };
    let admitted = admit(&crossing, region_box()).unwrap().unwrap();
    assert_eq!(admitted.fragments.len(), 1);
    assert_eq!(admitted.fragments[0].vertices.len(), 2);
    assert!(admitted.fragments[0].vertices[0].generated);
    assert!(admitted.fragments[0].vertices[1].generated);

    let two_frag = SourceRecord {
        id: "two".into(),
        path: PathGeom::Linear(vec![
            vec![
                PathVertex { world_m: [-4.0, 2.0, 10.0], arrive_m: None, leave_m: None },
                PathVertex { world_m: [8.0, 2.0, 10.0], arrive_m: None, leave_m: None },
            ],
            vec![
                PathVertex { world_m: [8.0, 8.0, 10.0], arrive_m: None, leave_m: None },
                PathVertex { world_m: [-4.0, 8.0, 10.0], arrive_m: None, leave_m: None },
            ],
        ]),
        ..path
    };
    let admitted = admit(&two_frag, region_box()).unwrap().unwrap();
    assert_eq!(admitted.record.id, "two");
    assert!(admitted.fragments.len() >= 2, "expected disjoint fragments, got {}", admitted.fragments.len());

    let detour = SourceRecord {
        id: "detour".into(),
        path: PathGeom::Linear(vec![vec![
            PathVertex { world_m: [-4.0, 2.0, 10.0], arrive_m: None, leave_m: None },
            PathVertex { world_m: [8.0, 2.0, 10.0], arrive_m: None, leave_m: None },
            PathVertex { world_m: [8.0, 40.0, 10.0], arrive_m: None, leave_m: None },
            PathVertex { world_m: [40.0, 40.0, 10.0], arrive_m: None, leave_m: None },
            PathVertex { world_m: [40.0, 8.0, 10.0], arrive_m: None, leave_m: None },
            PathVertex { world_m: [8.0, 8.0, 10.0], arrive_m: None, leave_m: None },
            PathVertex { world_m: [-4.0, 8.0, 10.0], arrive_m: None, leave_m: None },
        ]]),
        ..two_frag
    };
    let admitted = admit(&detour, region_box()).unwrap().unwrap();
    assert!(
        admitted.fragments.len() >= 2,
        "outside detour must not bridge fragments, got {}",
        admitted.fragments.len()
    );
}

#[test]
fn a002_leave_reenter_without_outside_chord_is_two_fragments() {
    // Shared source vertex (20,5,5) is outside [0,10]³; both chords still clip.
    // Bridging the two boundary intersections would invent a segment across
    // the outside section.
    let cube = Aabb::from_bounds([0.0, 0.0, 0.0], [10.0, 10.0, 10.0]);
    let reenter = SourceRecord {
        id: "reenter".into(),
        type_path: "/Fixture/Build_Path.Build_Path_C".into(),
        source_kind: SourceKind::Actor,
        position_m: [0.0, 0.0, 0.0],
        quaternion: Some(identity_quat()),
        scale: Some([1.0, 1.0, 1.0]),
        volume: None,
        path: PathGeom::Linear(vec![vec![
            PathVertex { world_m: [1.0, 1.0, 5.0], arrive_m: None, leave_m: None },
            PathVertex { world_m: [20.0, 5.0, 5.0], arrive_m: None, leave_m: None },
            PathVertex { world_m: [1.0, 9.0, 5.0], arrive_m: None, leave_m: None },
        ]]),
        top_transform: None,
        height_m: None,
    };
    let admitted = admit(&reenter, cube).unwrap().unwrap();
    assert_eq!(
        admitted.fragments.len(),
        2,
        "leave/re-enter without a wholly-outside chord must yield two fragments, got {}",
        admitted.fragments.len()
    );
    let first_end = admitted.fragments[0].vertices.last().unwrap().world_m;
    let second_start = admitted.fragments[1].vertices.first().unwrap().world_m;
    assert_ne!(
        first_end, second_start,
        "must not invent a connector between disjoint boundary intersections"
    );
    for frag in &admitted.fragments {
        assert!(!frag.vertices.is_empty());
        for vertex in &frag.vertices {
            assert!(cube.contains_point(vertex.world_m));
        }
    }
}

#[test]
fn a002_negative_scale_and_unavailable_path() {
    let rec = SourceRecord {
        id: "mirror".into(),
        type_path: "/Fixture/Build_Box.Build_Box_C".into(),
        source_kind: SourceKind::Actor,
        position_m: [8.0, 8.0, 10.0],
        quaternion: Some(identity_quat()),
        scale: Some([-1.0, 1.0, 1.0]),
        volume: Some(named_box([4.0, 4.0, 4.0], [1.0, 0.0, 0.0])),
        path: PathGeom::NotPath,
        top_transform: None,
        height_m: None,
    };
    assert!(admit(&rec, region_box()).unwrap().is_some());

    let unavailable = SourceRecord {
        id: "nopath".into(),
        type_path: "/Fixture/Build_Path.Build_Path_C".into(),
        source_kind: SourceKind::Actor,
        position_m: [8.0, 8.0, 10.0],
        quaternion: Some(identity_quat()),
        scale: Some([1.0, 1.0, 1.0]),
        volume: None,
        path: PathGeom::Unavailable,
        top_transform: None,
        height_m: None,
    };
    let admitted = admit(&unavailable, region_box()).unwrap().unwrap();
    assert_eq!(admitted.path_state, PathState::Unavailable);
    assert!(admitted.fragments.is_empty());
    assert!(admitted.uncertainty.iter().any(|u| u.as_str() == "path-unavailable"));
}

#[test]
fn a002_count_and_extract_identities_agree() {
    let request = RegionalRequest::from_json(
        r#"{"schemaVersion":1,"requestId":"regional:ids","xyM":{"minX":0,"maxX":16,"minY":0,"maxY":16},"cutZM":{"min":0,"max":20},"altitudeCapM":null}"#,
    )
    .unwrap();
    let records = vec![
        origin_occupant("a", [1.0, 1.0, 1.0], None),
        origin_occupant("b", [40.0, 1.0, 1.0], None),
        origin_occupant("c", [2.0, 2.0, 2.0], Some(named_box([2.0, 2.0, 2.0], [0.0, 0.0, 0.0]))),
    ];
    let aabb = region_box();
    let mut counted = Vec::new();
    for rec in &records {
        if admit(rec, aabb).unwrap().is_some() {
            counted.push(rec.id.clone());
        }
    }
    let (frame, trace) = extract_from_records(&records, &request);
    let frame = frame.unwrap();
    assert_eq!(counted, ["a", "c"]);
    assert_eq!(trace.admitted, 2);
    assert_eq!(trace.pose_rows_reserved, 2);
    assert!(frame.len() > 128);
}

#[test]
fn a003_canonical_vectors_are_byte_exact() {
    for vector in vectors()["vectors"].as_array().unwrap() {
        let name = vector["name"].as_str().unwrap();
        let frame = encode_vector(vector);
        let expected = &vector["expected"];
        assert_eq!(frame.len() as u64, expected["totalBytes"].as_u64().unwrap(), "{name} totalBytes");
        assert_eq!(hex(&frame[..128]), expected["headerHex"].as_str().unwrap(), "{name} header");
        assert_eq!(sha256_hex(&frame), expected["frameSha256"].as_str().unwrap(), "{name} frame hash");
        let offsets = expected["offsets"].as_array().unwrap();
        let pose = offsets[0].as_u64().unwrap() as usize;
        assert_eq!(sha256_hex(&frame[pose..]), expected["numericSha256"].as_str().unwrap(), "{name} numeric hash");
        let request = request_json(&vector["request"]);
        let region = request.effective_region().unwrap();
        assert_eq!(
            region.origin_m,
            [
                vector["originM"][0].as_f64().unwrap(),
                vector["originM"][1].as_f64().unwrap(),
                vector["originM"][2].as_f64().unwrap()
            ],
            "{name} origin"
        );
    }
}

fn typed_occupant(id: &str, type_path: &str, position_m: [f64; 3]) -> SourceRecord {
    SourceRecord {
        id: id.to_string(),
        type_path: type_path.to_string(),
        source_kind: SourceKind::Actor,
        position_m,
        quaternion: Some(identity_quat()),
        scale: Some([1.0, 1.0, 1.0]),
        volume: None,
        path: PathGeom::NotPath,
        top_transform: None,
        height_m: None,
    }
}

#[test]
fn a003_weighted_budget_admits_structural_and_caps_machinery_before_output_buffers() {
    let foundation = "/Game/FactoryGame/Buildable/Building/Foundation/Build_Foundation_8x4_01.Build_Foundation_8x4_01_C";
    let wall = "/Game/FactoryGame/Buildable/Building/Wall/Build_Wall_8x4_01.Build_Wall_8x4_01_C";
    let pillar = "/Game/FactoryGame/Buildable/Building/Pillar/Build_PillarMiddle.Build_PillarMiddle_C";
    let constructor = "/Game/FactoryGame/Buildable/Factory/ConstructorMk1/Build_ConstructorMk1.Build_ConstructorMk1_C";
    let refinery = "/Game/FactoryGame/Buildable/Factory/OilRefinery/Build_OilRefinery.Build_OilRefinery_C";
    let belt = "/Game/FactoryGame/Buildable/Factory/ConveyorBeltMk1/Build_ConveyorBeltMk1.Build_ConveyorBeltMk1_C";

    assert_eq!(admission_weight(foundation, RecordKind::Occupant), WEIGHT_STRUCTURAL);
    assert_eq!(admission_weight(wall, RecordKind::Occupant), WEIGHT_STRUCTURAL);
    assert_eq!(admission_weight(pillar, RecordKind::Occupant), WEIGHT_STRUCTURAL);
    assert_eq!(admission_weight(belt, RecordKind::Path), WEIGHT_LOGISTICS);
    assert_eq!(admission_weight("/Fixture/Build_Box.Build_Box_C", RecordKind::Occupant), WEIGHT_LOGISTICS);
    assert_eq!(admission_weight(constructor, RecordKind::Occupant), WEIGHT_MACHINERY);
    assert_eq!(admission_weight(refinery, RecordKind::Occupant), WEIGHT_MACHINERY);

    let request = RegionalRequest::from_json(
        r#"{"schemaVersion":1,"requestId":"regional:cap","xyM":{"minX":0,"maxX":16,"minY":0,"maxY":16},"cutZM":{"min":0,"max":20},"altitudeCapM":null}"#,
    )
    .unwrap();

    // Pure structural: up to ADMISSION_LIMIT (24,000) admits, 24,001 rejects.
    let structural_max: Vec<SourceRecord> = (0..ADMISSION_LIMIT)
        .map(|i| typed_occupant(&format!("f{i}"), foundation, [1.0, 1.0, 1.0]))
        .collect();
    let (frame, trace) = extract_from_records(&structural_max, &request);
    let frame = frame.expect("24000 structural must admit");
    assert_eq!(trace.admitted, ADMISSION_LIMIT);
    assert_eq!(trace.budget_used, ADMISSION_BUDGET);
    assert_eq!(trace.pose_rows_reserved, ADMISSION_LIMIT);
    assert!(frame.len() > 128);

    let mut structural_over = structural_max;
    structural_over.push(typed_occupant("overflow", foundation, [1.0, 1.0, 1.0]));
    let (result, trace) = extract_from_records(&structural_over, &request);
    let err = result.expect_err("24001 structural must refuse");
    assert_eq!(err.code, RegionalErrorCode::RegionTooLarge);
    assert_eq!(err.details["limit"], ADMISSION_LIMIT);
    assert_eq!(err.details["count"], ADMISSION_LIMIT as i64 + 1);
    assert_eq!(err.details["budgetLimit"], ADMISSION_BUDGET);
    assert_eq!(err.details["budget"], ADMISSION_BUDGET as i64 + 1);
    assert_eq!(err.details["countKind"], "minimum");
    assert_eq!(trace.admitted, ADMISSION_LIMIT + 1);
    assert_eq!(trace.pose_rows_reserved, 0);
    assert_eq!(trace.fragment_rows_reserved, 0);
    assert_eq!(trace.vertex_rows_reserved, 0);

    // Pure heavy machinery: 4,000 admits (4000 * 6 = 24000), 4,001 rejects.
    let machinery_cap = ADMISSION_BUDGET / WEIGHT_MACHINERY;
    let machinery_ok: Vec<SourceRecord> = (0..machinery_cap)
        .map(|i| typed_occupant(&format!("m{i}"), constructor, [1.0, 1.0, 1.0]))
        .collect();
    let (frame, trace) = extract_from_records(&machinery_ok, &request);
    frame.expect("4000 machinery must admit");
    assert_eq!(trace.admitted, machinery_cap);
    assert_eq!(trace.budget_used, ADMISSION_BUDGET);

    let mut machinery_over = machinery_ok;
    machinery_over.push(typed_occupant("m_over", constructor, [1.0, 1.0, 1.0]));
    let (result, trace) = extract_from_records(&machinery_over, &request);
    let err = result.expect_err("4001 machinery must refuse");
    assert_eq!(err.code, RegionalErrorCode::RegionTooLarge);
    assert_eq!(err.details["count"], machinery_cap as i64 + 1);
    assert_eq!(err.details["budget"], (ADMISSION_BUDGET + WEIGHT_MACHINERY) as i64);
    assert_eq!(trace.pose_rows_reserved, 0);

    // Unknown / logistics weight (3): 8,000 admits, 8,001 rejects.
    let unknown_cap = ADMISSION_BUDGET / WEIGHT_LOGISTICS;
    let records_8000: Vec<SourceRecord> = (0..unknown_cap)
        .map(|i| origin_occupant(&format!("id{i}"), [1.0, 1.0, 1.0], None))
        .collect();
    let (frame, trace) = extract_from_records(&records_8000, &request);
    frame.expect("8000 unknown must admit");
    assert_eq!(trace.admitted, unknown_cap);
    assert_eq!(trace.budget_used, ADMISSION_BUDGET);

    let mut records_8001 = records_8000;
    records_8001.push(origin_occupant("overflow", [1.0, 1.0, 1.0], None));
    let (result, trace) = extract_from_records(&records_8001, &request);
    let err = result.expect_err("8001 unknown must refuse");
    assert_eq!(err.code, RegionalErrorCode::RegionTooLarge);
    assert_eq!(err.details["count"], unknown_cap as i64 + 1);
    assert_eq!(trace.pose_rows_reserved, 0);
}

#[test]
fn a003_frame_guard_rejects_pathological_size_without_truncation() {
    let err = encoded_frame_size(128, 1, 1, 2_000_000, Some("regional:big")).unwrap_err();
    assert_eq!(err.code, RegionalErrorCode::ResourceExhausted);
    assert_eq!(err.details["maxFrameBytes"], MAX_FRAME_BYTES);
    let ok = encoded_frame_size(126, 0, 0, 0, Some("regional:empty")).unwrap();
    assert!(ok[4] <= MAX_FRAME_BYTES);
}

fn first_vertex_count_over_frame_bound() -> u32 {
    let mut lo = 0u32;
    let mut hi = 3_000_000u32;
    assert!(encoded_frame_size(0, 1, 1, hi, Some("regional:path-bound")).is_err());
    while lo + 1 < hi {
        let mid = lo + (hi - lo) / 2;
        if encoded_frame_size(0, 1, 1, mid, Some("regional:path-bound")).is_err() {
            hi = mid;
        } else {
            lo = mid;
        }
    }
    hi
}

#[test]
fn a003_path_under_occupant_cap_rejects_before_vertex_buffers() {
    let request = RegionalRequest::from_json(
        r#"{"schemaVersion":1,"requestId":"regional:path-bound","xyM":{"minX":0,"maxX":16,"minY":0,"maxY":16},"cutZM":{"min":0,"max":20},"altitudeCapM":null}"#,
    )
    .unwrap();
    let vertex_count = first_vertex_count_over_frame_bound() as usize;
    let mut chain = Vec::with_capacity(vertex_count);
    for i in 0..vertex_count {
        chain.push(PathVertex {
            world_m: [1.0, 1.0, 1.0 + i as f64 * 1e-8],
            arrive_m: None,
            leave_m: None,
        });
    }
    let records = vec![SourceRecord {
        id: "long-path".into(),
        type_path: "/Fixture/Build_Path.Build_Path_C".into(),
        source_kind: SourceKind::Actor,
        position_m: [1.0, 1.0, 1.0],
        quaternion: Some(identity_quat()),
        scale: Some([1.0, 1.0, 1.0]),
        volume: None,
        path: PathGeom::Linear(vec![chain]),
        top_transform: None,
        height_m: None,
    }];
    let (result, trace) = extract_from_records(&records, &request);
    let err = result.expect_err("oversized path must refuse");
    assert_eq!(err.code, RegionalErrorCode::ResourceExhausted);
    assert_eq!(err.details["maxFrameBytes"], MAX_FRAME_BYTES);
    assert_eq!(trace.admitted, 1);
    assert_eq!(trace.pose_rows_reserved, 0);
    assert_eq!(trace.fragment_rows_reserved, 0);
    assert_eq!(trace.vertex_rows_reserved, 0);
}

#[test]
fn a003_disjoint_empty_and_invalid_origin() {
    let request = RegionalRequest::from_json(
        r#"{"schemaVersion":1,"requestId":"regional:empty","xyM":{"minX":0,"maxX":16,"minY":0,"maxY":16},"cutZM":{"min":0,"max":20},"altitudeCapM":{"min":30,"max":40}}"#,
    )
    .unwrap();
    let (frame, trace) = extract_from_records(
        &[origin_occupant("a", [1.0, 1.0, 1.0], None)],
        &request,
    );
    let frame = frame.unwrap();
    assert_eq!(trace.admitted, 0);
    assert_eq!(trace.pose_rows_reserved, 0);
    assert_eq!(u32::from_le_bytes(frame[24..28].try_into().unwrap()), 0);

    let bad = SourceRecord {
        id: "nan".into(),
        type_path: "/Fixture/Build_Box.Build_Box_C".into(),
        source_kind: SourceKind::Actor,
        position_m: [f64::NAN, 0.0, 0.0],
        quaternion: Some(identity_quat()),
        scale: Some([1.0, 1.0, 1.0]),
        volume: None,
        path: PathGeom::NotPath,
        top_transform: None,
        height_m: None,
    };
    let request = RegionalRequest::from_json(
        r#"{"schemaVersion":1,"requestId":"regional:nan","xyM":{"minX":0,"maxX":16,"minY":0,"maxY":16},"cutZM":{"min":0,"max":20},"altitudeCapM":null}"#,
    )
    .unwrap();
    let (result, _) = extract_from_records(&[bad], &request);
    assert_eq!(result.unwrap_err().code, RegionalErrorCode::SourceDataInvalid);
}

fn save_path(name: &str) -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../map/uploads").join(name)
}

#[test]
fn a003_query_does_not_mutate_body_payload_or_undo() {
    let bytes = std::fs::read(save_path("All_080726-163150.sav")).expect("test save present");
    let tables = ClassTables::embedded();
    let store = parse_full_save_lean(&bytes, &tables, None).unwrap();
    let body_before = effective_body(&store).to_vec();
    let (payload_before, _) = mapdata::build_all_json(&store, None).unwrap();
    let request = RegionalRequest::from_json(
        r#"{"schemaVersion":1,"requestId":"regional:store","xyM":{"minX":-100000,"maxX":100000,"minY":-100000,"maxY":100000},"cutZM":{"min":-10000,"max":10000},"altitudeCapM":null}"#,
    )
    .unwrap();
    let _frame = regional_scene(&store, &request).unwrap();
    assert_eq!(effective_body(&store), body_before.as_slice(), "retained body mutated");
    let (payload_after, _) = mapdata::build_all_json(&store, None).unwrap();
    assert_eq!(payload_before, payload_after, "2D payload mutated");
    let rebuilt = session::rebuild(
        body_before.clone(),
        &store.file_header,
        &store.info,
        &tables,
        &[],
        None,
    )
    .unwrap();
    assert_eq!(effective_body(&rebuilt), body_before.as_slice(), "undo/pristine body changed");
}

#[test]
fn a001_store_reader_flags_lightweight_scale_and_excludes_hidden() {
    let bytes = std::fs::read(save_path("All_080726-163150.sav")).expect("test save present");
    let store = parse_full_save_lean(&bytes, &ClassTables::embedded(), None).unwrap();
    let mut hidden = 0usize;
    let mut buildable = 0usize;
    let mut lightweight = 0usize;
    for level in &store.levels {
        for header in &level.headers {
            if let Header::Actor(actor) = header {
                let tp = actor.type_path.to_string(&store.data);
                if !is_regional_class(&tp)
                    && tp.contains("PipelineFlowIndicator")
                {
                    hidden += 1;
                }
                if is_regional_class(&tp) {
                    buildable += 1;
                }
            }
        }
    }
    sav_core::regional_scene::visit_source_records(&store, "regional:scan", |rec| {
        if rec.source_kind == SourceKind::Lightweight {
            lightweight += 1;
            let scale = rec.scale.expect("readable lightweight scale must not be unknown");
            assert!(scale.iter().all(|c| c.is_finite()));
        }
        assert!(is_regional_class(&rec.type_path));
        Ok(())
    })
    .unwrap();
    assert!(buildable > 0);
    let _ = (hidden, lightweight);
}

#[test]
fn lift_top_transform_omitted_rotation_is_identity() {
    assert!(is_conveyor_lift_class("Build_ConveyorLiftMk6_C"));
    assert!(!is_conveyor_lift_class("Build_ConveyorLiftMk7_C"));
    let omitted = assemble_top_transform(
        "Build_ConveyorLiftMk1_C",
        Some([0.0, 0.0, 400.0]),
        RelativeRotation::Omitted,
    )
    .unwrap();
    assert_eq!(omitted.translation_m, [0.0, 0.0, 4.0]);
    assert_eq!(omitted.rotation, [0.0, 0.0, 0.0, 1.0]);
    assert!(!omitted.rotation_present);

    let present = assemble_top_transform(
        "Build_ConveyorLiftMk4_C",
        Some([162.2, 37.0, -4800.0]),
        RelativeRotation::Present([0.0, 0.0, -1.0, 0.0]),
    )
    .unwrap();
    assert!((present.translation_m[0] - 1.622).abs() < 1e-12);
    assert_eq!(present.translation_m[2], -48.0);
    assert!(present.rotation_present);

    assert!(assemble_top_transform(
        "Build_SmelterMk1_C",
        Some([0.0, 0.0, 400.0]),
        RelativeRotation::Omitted,
    )
    .is_none());
    assert!(assemble_top_transform("Build_ConveyorLiftMk1_C", None, RelativeRotation::Omitted).is_none());
    assert!(assemble_top_transform(
        "Build_ConveyorLiftMk1_C",
        Some([0.0, 0.0, f64::NAN]),
        RelativeRotation::Omitted,
    )
    .is_none());
    assert!(assemble_top_transform(
        "Build_ConveyorLiftMk1_C",
        Some([0.0, 0.0, 400.0]),
        RelativeRotation::Present([0.0, 0.0, 0.0, 0.0]),
    )
    .is_none());
}

#[test]
fn lift_top_transform_does_not_change_admission() {
    let volume = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/ConveyorLiftMk1/Build_ConveyorLiftMk1.Build_ConveyorLiftMk1_C",
        None,
        None,
    );
    assert!(volume.is_none(), "lift class volume must stay unknown");

    let mut inside = origin_occupant("lift-in", [8.0, 8.0, 10.0], None);
    inside.top_transform = assemble_top_transform(
        "Build_ConveyorLiftMk1_C",
        Some([0.0, 0.0, 70_000.0]),
        RelativeRotation::Omitted,
    );
    assert!(admit(&inside, region_box()).unwrap().is_some());

    let mut outside = origin_occupant("lift-out", [40.0, 40.0, 10.0], None);
    outside.top_transform = assemble_top_transform(
        "Build_ConveyorLiftMk1_C",
        Some([0.0, 0.0, -400.0]),
        RelativeRotation::Omitted,
    );
    assert!(admit(&outside, region_box()).unwrap().is_none());
}

#[test]
fn lift_top_transform_is_metadata_not_pose() {
    let mut rec = origin_occupant("Factory:Lift_1", [8.0, 8.0, 10.0], None);
    rec.type_path =
        "/Game/FactoryGame/Buildable/Factory/ConveyorLiftMk1/Build_ConveyorLiftMk1.Build_ConveyorLiftMk1_C"
            .into();
    rec.top_transform = assemble_top_transform(
        "Build_ConveyorLiftMk1_C",
        Some([0.0, 0.0, 400.0]),
        RelativeRotation::Omitted,
    );
    let request = RegionalRequest::from_json(
        r#"{"schemaVersion":1,"requestId":"regional:lift","xyM":{"minX":0,"maxX":16,"minY":0,"maxY":16},"cutZM":{"min":0,"max":20},"altitudeCapM":null}"#,
    )
    .unwrap();
    let (frame, _) = extract_from_records(&[rec], &request);
    let frame = frame.unwrap();
    let meta_len = u32::from_le_bytes(frame[20..24].try_into().unwrap()) as usize;
    let meta: Value = serde_json::from_slice(&frame[128..128 + meta_len]).unwrap();
    let top = &meta["occupants"][0]["topTransform"];
    assert_eq!(top["translationM"][2].as_f64(), Some(4.0));
    assert_eq!(top["rotationPresent"], json!(false));
    assert_eq!(top["rotation"], json!([0, 0, 0, 1]));
    let pose_off = u32::from_le_bytes(frame[112..116].try_into().unwrap()) as usize;
    assert_eq!(u32::from_le_bytes(frame[24..28].try_into().unwrap()), 1);
    assert!(frame.len() >= pose_off + 64);
}

#[test]
fn lift_top_transform_from_save_is_metres() {
    let bytes = std::fs::read(save_path("All_080726-163150.sav")).expect("test save present");
    let store = parse_full_save_lean(&bytes, &ClassTables::embedded(), None).unwrap();
    let mut lifts = 0usize;
    let mut with_top = 0usize;
    visit_source_records(&store, "regional:lift-save", |rec| {
        if rec.type_path.contains("Build_ConveyorLiftMk") {
            lifts += 1;
            if let Some(top) = &rec.top_transform {
                with_top += 1;
                assert!(top.translation_m.iter().all(|v| v.is_finite()));
                assert!(
                    top.translation_m.iter().all(|v| v.abs() < 2000.0),
                    "translation looks like centimetres: {:?}",
                    top.translation_m
                );
            }
        }
        Ok(())
    })
    .unwrap();
    assert!(lifts > 0, "fixture save has no conveyor lifts");
    assert!(with_top > 0, "fixture lifts dropped mTopTransform");
}

#[test]
fn direct_lift_links_use_admitted_indices_in_actor_order_even_when_descending() {
    let bytes = std::fs::read(save_path("solo_autosave_1.sav")).expect("test save present");
    let store = parse_full_save_lean(&bytes, &ClassTables::embedded(), None).unwrap();
    let request = RegionalRequest::from_json(
        r#"{"schemaVersion":1,"requestId":"regional:joints","xyM":{"minX":-2403,"maxX":-2263,"minY":-1250,"maxY":-1110},"cutZM":{"min":16,"max":76},"altitudeCapM":null}"#,
    ).unwrap();
    let frame = regional_scene(&store, &request).unwrap();
    let size = u32::from_le_bytes(frame[20..24].try_into().unwrap()) as usize;
    let meta: Value = serde_json::from_slice(&frame[128..128 + size]).unwrap();
    let rows = meta["occupants"].as_array().unwrap();
    let lift = rows.iter().find(|r| r["id"].as_str().unwrap().ends_with(".Build_ConveyorLiftMk1_C_2147203064")).unwrap();
    let top = &lift["topTransform"];
    assert_eq!(top["translationM"][2], -4);
    let owners = top["connectedOwners"].as_array().unwrap();
    let peer = |end: usize| rows[owners[end].as_u64().unwrap() as usize]["id"].as_str().unwrap();
    assert!(peer(0).ends_with(".Build_ConveyorAttachmentSplitter_C_2147203065"));
    assert!(peer(1).ends_with(".Build_AssemblerMk1_C_2147263408"));
    assert!(top.get("passthroughEnds").is_none(), "non-passthrough lift omits passthroughEnds");
}

#[test]
fn lift_passthrough_ends_extracted_from_save_and_serialized_only_when_set() {
    let bytes = std::fs::read(save_path("solo_autosave_1.sav")).expect("test save present");
    let store = parse_full_save_lean(&bytes, &ClassTables::embedded(), None).unwrap();
    let mut pt0 = 0usize;
    let mut pt1 = 0usize;
    let mut neither = 0usize;
    let mut sample_pt: Option<[f64; 3]> = None;
    visit_source_records(&store, "regional:lift-pt", |rec| {
        if let Some(top) = &rec.top_transform {
            match top.passthrough_ends {
                [true, false] => {
                    pt0 += 1;
                    if sample_pt.is_none() {
                        sample_pt = Some(rec.position_m);
                    }
                }
                [false, true] => pt1 += 1,
                [false, false] => neither += 1,
                [true, true] => {
                    pt0 += 1;
                    pt1 += 1;
                }
            }
        }
        Ok(())
    })
    .unwrap();
    assert!(pt0 > 0 && pt1 > 0 && neither > 0, "expected both passthrough ends and normal lifts");
    let pos = sample_pt.unwrap();
    let request = RegionalRequest::from_json(&format!(
        r#"{{"schemaVersion":1,"requestId":"regional:pt-wire","xyM":{{"minX":{},"maxX":{},"minY":{},"maxY":{}}},"cutZM":{{"min":{},"max":{}}},"altitudeCapM":null}}"#,
        pos[0] - 5.0, pos[0] + 5.0, pos[1] - 5.0, pos[1] + 5.0, pos[2] - 5.0, pos[2] + 5.0
    )).unwrap();
    let frame = regional_scene(&store, &request).unwrap();
    let size = u32::from_le_bytes(frame[20..24].try_into().unwrap()) as usize;
    let meta: Value = serde_json::from_slice(&frame[128..128 + size]).unwrap();
    let rows = meta["occupants"].as_array().unwrap();
    assert!(
        rows.iter().any(|r| r["topTransform"]["passthroughEnds"] == json!([true, false])),
        "wire frame must carry passthroughEnds for floor-hole-snapped lift"
    );
}

#[test]
fn floor_hole_thickness_extracted_as_visual_height_m() {
    let bytes = std::fs::read(save_path("solo_autosave_1.sav")).expect("test save present");
    let store = parse_full_save_lean(&bytes, &ClassTables::embedded(), None).unwrap();
    let mut thicknesses = std::collections::BTreeSet::new();
    visit_source_records(&store, "regional:hole-height", |rec| {
        if rec.type_path.contains("FoundationPassthrough_") {
            let h = rec.height_m.expect("floor hole must carry thickness in height_m");
            thicknesses.insert((h * 10.0).round() as i32);
        }
        Ok(())
    })
    .unwrap();
    assert!(thicknesses.contains(&10), "expected 1 m floor holes");
    assert!(thicknesses.contains(&20), "expected 2 m floor holes");
    assert!(thicknesses.contains(&40), "expected 4 m floor holes");
}

#[test]
fn ladder_height_is_segments_times_mesh_not_mesh_alone() {
    assert!(is_ladder_class("Build_Ladder_C"));
    assert!(!is_ladder_class("Build_WalkwayStraight_C"));
    assert_eq!(
        assemble_ladder_height_m("Build_Ladder_C", Some(1), Some(200.0)),
        Some(2.0)
    );
    assert_eq!(
        assemble_ladder_height_m("Build_Ladder_C", Some(10), Some(200.0)),
        Some(20.0)
    );
    assert_eq!(
        assemble_ladder_height_m("Build_Ladder_C", Some(2), Some(200.0)),
        Some(4.0)
    );
    assert!(assemble_ladder_height_m("Build_Ladder_C", Some(0), Some(200.0)).is_none());
    assert!(assemble_ladder_height_m("Build_Ladder_C", Some(-1), Some(200.0)).is_none());
    assert!(assemble_ladder_height_m("Build_Ladder_C", None, Some(200.0)).is_none());
    assert!(assemble_ladder_height_m("Build_Ladder_C", Some(2), Some(0.0)).is_none());
    assert!(assemble_ladder_height_m("Build_WalkwayStraight_C", Some(2), Some(200.0)).is_none());
    let volume = classify_volume(
        "/Game/FactoryGame/Buildable/Building/Ladder/Build_Ladder.Build_Ladder_C",
        None,
        None,
    );
    assert!(volume.is_none(), "MeshHeight must not become a classified volume");
}

#[test]
fn ladder_height_does_not_change_admission() {
    let mut inside = origin_occupant("ladder-in", [8.0, 8.0, 10.0], None);
    inside.height_m = assemble_ladder_height_m("Build_Ladder_C", Some(10), Some(200.0));
    assert!(admit(&inside, region_box()).unwrap().is_some());

    let mut outside = origin_occupant("ladder-out", [40.0, 40.0, 10.0], None);
    outside.height_m = assemble_ladder_height_m("Build_Ladder_C", Some(1), Some(200.0));
    assert!(admit(&outside, region_box()).unwrap().is_none());
}

#[test]
fn ladder_height_is_metadata_not_pose() {
    let mut rec = origin_occupant("Factory:Ladder_1", [8.0, 8.0, 10.0], None);
    rec.type_path =
        "/Game/FactoryGame/Buildable/Building/Ladder/Build_Ladder.Build_Ladder_C".into();
    rec.height_m = assemble_ladder_height_m("Build_Ladder_C", Some(2), Some(200.0));
    let request = RegionalRequest::from_json(
        r#"{"schemaVersion":1,"requestId":"regional:ladder","xyM":{"minX":0,"maxX":16,"minY":0,"maxY":16},"cutZM":{"min":0,"max":20},"altitudeCapM":null}"#,
    )
    .unwrap();
    let (frame, _) = extract_from_records(&[rec], &request);
    let frame = frame.unwrap();
    let meta_len = u32::from_le_bytes(frame[20..24].try_into().unwrap()) as usize;
    let meta: Value = serde_json::from_slice(&frame[128..128 + meta_len]).unwrap();
    assert_eq!(meta["occupants"][0]["heightM"].as_f64(), Some(4.0));
    assert_eq!(meta["occupants"][0]["sizeKind"], json!("unknown"));
    let pose_off = u32::from_le_bytes(frame[112..116].try_into().unwrap()) as usize;
    let flags = meta["occupants"][0]["poseFlags"].as_u64().unwrap();
    assert_eq!(flags & 4, 0, "unknown size must not set extent flag");
    let extent_z = f32::from_le_bytes(frame[pose_off + 48..pose_off + 52].try_into().unwrap());
    assert_eq!(extent_z, 0.0);
}

#[test]
fn ladder_height_from_save_is_metres() {
    let bytes = std::fs::read(save_path("All_080726-163150.sav")).expect("test save present");
    let store = parse_full_save_lean(&bytes, &ClassTables::embedded(), None).unwrap();
    let mut ladders = 0usize;
    let mut with_height = 0usize;
    visit_source_records(&store, "regional:ladder-save", |rec| {
        if rec.type_path.contains("Build_Ladder_C") {
            ladders += 1;
            if let Some(h) = rec.height_m {
                with_height += 1;
                assert!(h.is_finite() && h > 0.0);
                assert!(h < 200.0, "height looks like centimetres: {h}");
                let segments = h / 2.0;
                assert!(
                    (segments - segments.round()).abs() < 1e-9,
                    "height is not a 2 m MeshHeight multiple: {h}"
                );
            }
            assert!(rec.volume.is_none(), "ladder occupancy must stay origin-only");
        }
        Ok(())
    })
    .unwrap();
    assert!(ladders > 0, "fixture save has no ladders");
    assert_eq!(with_height, ladders, "fixture ladders dropped mNumSegments");
}

#[test]
fn curated_passthrough_clearance_is_reserve() {
    let pipe = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/FoundationPassthrough/Build_FoundationPassthrough_Pipe.Build_FoundationPassthrough_Pipe_C",
        None,
        None,
    )
    .expect("pipe floor hole needs curated clearance");
    assert_eq!(pipe.size_kind, SizeKind::ClearanceReserve);
    assert_eq!(pipe.extent_m, [2.0, 2.0, 1.0]);
    assert_eq!(pipe.offset_m, [0.0, 0.0, 0.0]);
    assert!(!pipe.class_reserve_length);

    let lift_hole = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/FoundationPassthrough/Build_FoundationPassthrough_Lift.Build_FoundationPassthrough_Lift_C",
        None,
        None,
    )
    .expect("lift floor hole needs curated clearance");
    assert_eq!(lift_hole.size_kind, SizeKind::ClearanceReserve);
    assert_eq!(lift_hole.extent_m, [2.0, 2.0, 2.0]);
    assert_eq!(lift_hole.offset_m, [0.0, 0.0, 0.0]);
}

#[test]
fn curated_pipeline_wall_support_clearance_is_reserve() {
    // Docs has neither dimensions nor clearance for this class, so without
    // the curated box it classifies as size unknown and the viewer draws
    // only a location marker. Extent/offset are the authored model bounds
    // in actor space (3 m along actor X from the wall plate, 0.935 m head
    // depth, 2 m head height centred on the actor origin).
    let wall = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/PipelineSupportWall/Build_PipelineSupportWall.Build_PipelineSupportWall_C",
        None,
        None,
    )
    .expect("pipeline wall support needs curated clearance");
    assert_eq!(wall.size_kind, SizeKind::ClearanceReserve);
    assert!((wall.extent_m[0] - 3.0).abs() < 1e-9);
    assert!((wall.extent_m[1] - 0.935).abs() < 1e-9);
    assert!((wall.extent_m[2] - 2.0).abs() < 1e-9);
    assert!((wall.offset_m[0] - 1.5).abs() < 1e-9);
    assert!((wall.offset_m[1] - 0.0).abs() < 1e-9);
    assert!((wall.offset_m[2] - 0.0).abs() < 1e-9);
    assert!(!wall.class_reserve_length);
}

#[test]
fn adjustable_pole_uses_saved_height_on_z() {
    let with_h = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/PipelineSupport/Build_PipelineSupport.Build_PipelineSupport_C",
        None,
        Some(175.0),
    )
    .unwrap();
    assert_eq!(with_h.size_kind, SizeKind::ClearanceReserve);
    // Depth 1 m along actor X (the pipe), ring diameter 2 m along actor Y.
    assert!((with_h.extent_m[0] - 1.0).abs() < 1e-9);
    assert!((with_h.extent_m[1] - 2.0).abs() < 1e-9);
    assert!((with_h.extent_m[2] - 1.75).abs() < 1e-9);
    // Floor at z=0: offset.z = H/2.
    assert!((with_h.offset_m[2] - 0.875).abs() < 1e-9);
    assert!(!with_h.class_reserve_length);

    // Conveyor poles omit mHeight at the authored 1 m default (the save
    // writer drops default-valued properties; serialized heights in real
    // saves are only 300/500/700 cm). Absent therefore means the class
    // box height itself, not an unknown extent.
    let missing = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/ConveyorPole/Build_ConveyorPole.Build_ConveyorPole_C",
        None,
        None,
    )
    .unwrap();
    assert_eq!(missing.size_kind, SizeKind::ClearanceReserve);
    assert!((missing.extent_m[2] - 1.0).abs() < 1e-9);
    assert!((missing.offset_m[2] - 0.5).abs() < 1e-9);
    assert!(!missing.class_reserve_length);

    // Pipeline supports always serialize mHeight at placement; without
    // evidence that absence means their default, they stay reserve-only.
    let missing_support = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/PipelineSupport/Build_PipelineSupport.Build_PipelineSupport_C",
        None,
        None,
    )
    .unwrap();
    assert!(missing_support.class_reserve_length);

    // Hypertube supports share the pole shape (Docs Height only, empty
    // clearance) and always serialize mHeight (175 cm and up in corpus
    // saves), so they classify exactly like pipeline supports.
    let hyper = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/PipeHyperSupport/Build_PipeHyperSupport.Build_PipeHyperSupport_C",
        None,
        Some(175.0),
    )
    .unwrap();
    assert_eq!(hyper.size_kind, SizeKind::ClearanceReserve);
    assert!((hyper.extent_m[0] - 1.0).abs() < 1e-9);
    assert!((hyper.extent_m[1] - 2.0).abs() < 1e-9);
    assert!((hyper.extent_m[2] - 1.75).abs() < 1e-9);
    assert!((hyper.offset_m[2] - 0.875).abs() < 1e-9);
    assert!(!hyper.class_reserve_length);

    let missing_hyper = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/PipeHyperSupport/Build_PipeHyperSupport.Build_PipeHyperSupport_C",
        None,
        None,
    )
    .unwrap();
    assert!(missing_hyper.class_reserve_length);

    let tall = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/PipelineSupport/Build_PipelineSupport.Build_PipelineSupport_C",
        None,
        Some(1500.0),
    )
    .unwrap();
    assert!((tall.extent_m[2] - 15.0).abs() < 1e-9);
    assert!(!tall.class_reserve_length);

    let short = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/ConveyorPole/Build_ConveyorPole.Build_ConveyorPole_C",
        None,
        Some(50.0),
    )
    .unwrap();
    assert!((short.extent_m[2] - 0.5).abs() < 1e-9);
    assert!(!short.class_reserve_length);

    // Height-only Docs dimensions must not become named-box without curated clearance.
    assert_eq!(
        classify_volume(
            "/Game/FactoryGame/Buildable/Factory/ConveyorPole/Build_ConveyorPole.Build_ConveyorPole_C",
            None,
            Some(300.0),
        )
        .unwrap()
        .size_kind,
        SizeKind::ClearanceReserve
    );
}

#[test]
fn conveyor_poles_without_saved_height_are_at_default_height() {
    // solo_autosave_1.sav carries 1587 conveyor poles: 109 serialize
    // mHeight (300/500/700 cm only) and the rest omit it at the 1 m
    // default. None may stay class-reserve, or the viewer draws only the
    // envelope wire for ordinary floor poles.
    let bytes = std::fs::read(save_path("solo_autosave_1.sav")).expect("test save present");
    let store = parse_full_save_lean(&bytes, &ClassTables::embedded(), None).unwrap();
    let (mut poles, mut default_h, mut raised) = (0usize, 0usize, 0usize);
    visit_source_records(&store, "regional:poles", |rec| {
        if rec.type_path.ends_with("Build_ConveyorPole_C") {
            poles += 1;
            let v = rec.volume.as_ref().expect("conveyor pole volume");
            assert!(!v.class_reserve_length, "pole at {:?}", v.extent_m);
            if (v.extent_m[2] - 1.0).abs() < 1e-9 {
                default_h += 1;
            } else if v.extent_m[2] > 1.0 {
                raised += 1;
            }
        }
        Ok(())
    })
    .unwrap();
    assert!(poles > 1000, "expected the corpus poles, got {poles}");
    assert!(default_h > 1000, "default-height poles: {default_h}");
    assert!(raised > 0, "raised poles: {raised}");
}

#[test]
fn hypertube_supports_get_saved_height_volumes() {
    // solo_autosave_1.sav carries 487 hypertube supports, every one with a
    // serialized mHeight (175 cm and up). Before the curated clearance box
    // and adjustable-pole registration they classified to no volume at all,
    // so the viewer could only draw location markers for them.
    let bytes = std::fs::read(save_path("solo_autosave_1.sav")).expect("test save present");
    let store = parse_full_save_lean(&bytes, &ClassTables::embedded(), None).unwrap();
    let (mut supports, mut raised) = (0usize, 0usize);
    visit_source_records(&store, "regional:hyper", |rec| {
        if rec.type_path.ends_with("Build_PipeHyperSupport_C") {
            supports += 1;
            let v = rec
                .volume
                .as_ref()
                .expect("hypertube support must have a volume");
            assert!(!v.class_reserve_length, "support at {:?}", v.extent_m);
            assert_eq!(v.size_kind, SizeKind::ClearanceReserve);
            if v.extent_m[2] > 2.0 {
                raised += 1;
            }
        }
        Ok(())
    })
    .unwrap();
    assert!(supports > 400, "expected the corpus supports, got {supports}");
    assert!(raised > 0, "supports above the 1.75 m minimum: {raised}");
}

#[test]
fn absent_support_heights_are_measured_from_connected_centreline() {
    // Some saves carry pipeline/hypertube supports without serialized
    // mHeight at real heights. The connected centreline passes through the
    // head centre, so repair measures the axis height from the nearest
    // centreline vertex. Kinds stay separate; conveyor poles, supports
    // with saved height, and supports without a nearby centreline are
    // left untouched.
    fn support(id: &str, tp: &str, x: f64, reserve: bool, extent_z: f64) -> SourceRecord {
        let mut r = origin_occupant(
            id,
            [x, 0.0, 0.0],
            Some(LocalVolume {
                size_kind: SizeKind::ClearanceReserve,
                extent_m: [1.0, 2.0, extent_z],
                offset_m: [0.0, 0.0, extent_z / 2.0],
                class_reserve_length: reserve,
            }),
        );
        r.type_path = tp.into();
        r
    }
    fn path(tp: &str, pts: &[[f64; 3]]) -> SourceRecord {
        let mut r = origin_occupant(tp, [0.0, 0.0, 0.0], None);
        r.type_path = tp.into();
        r.path = PathGeom::Linear(vec![
            pts.iter()
                .map(|p| PathVertex {
                    world_m: *p,
                    arrive_m: None,
                    leave_m: None,
                })
                .collect(),
        ]);
        r
    }
    let pipe_tp = "/Game/FactoryGame/Buildable/Factory/Pipeline/Build_Pipeline.Build_Pipeline_C";
    let hyper_tp =
        "/Game/FactoryGame/Buildable/Factory/PipeHyper/Build_PipeHyper.Build_PipeHyper_C";
    let sup_tp =
        "/Game/FactoryGame/Buildable/Factory/PipelineSupport/Build_PipelineSupport.Build_PipelineSupport_C";
    let hsup_tp =
        "/Game/FactoryGame/Buildable/Factory/PipeHyperSupport/Build_PipeHyperSupport.Build_PipeHyperSupport_C";
    let conv_tp =
        "/Game/FactoryGame/Buildable/Factory/ConveyorPole/Build_ConveyorPole.Build_ConveyorPole_C";
    let mut records = vec![
        support("a", sup_tp, 0.0, true, 1.0),
        support("b", sup_tp, 10.0, true, 1.0),
        support("c", sup_tp, 20.0, true, 1.0),
        support("d", sup_tp, 30.0, false, 1.75),
        support("e", hsup_tp, 40.0, true, 1.0),
        support("f", conv_tp, 50.0, true, 1.0),
        path(
            pipe_tp,
            &[
                [0.0, 0.0, 3.75],
                [10.0, 0.0, 1.75],
                [30.0, 0.0, 9.0],
                [40.0, 0.0, 9.0],
                [50.0, 0.0, 5.0],
            ],
        ),
        path(hyper_tp, &[[40.0, 0.0, 2.75]]),
    ];
    repair_absent_support_heights(&mut records);
    let by_id = |id: &str| {
        records
            .iter()
            .find(|r| r.id == id)
            .unwrap()
            .volume
            .clone()
            .unwrap()
    };
    let (a, b, c, d, e, f) = (by_id("a"), by_id("b"), by_id("c"), by_id("d"), by_id("e"), by_id("f"));
    assert!((a.extent_m[2] - 3.75).abs() < 1e-9 && !a.class_reserve_length);
    assert!((a.offset_m[2] - 1.875).abs() < 1e-9, "floor stays at the origin");
    assert!((b.extent_m[2] - 1.75).abs() < 1e-9 && !b.class_reserve_length);
    assert!(c.class_reserve_length && (c.extent_m[2] - 1.0).abs() < 1e-9);
    assert!((d.extent_m[2] - 1.75).abs() < 1e-9 && !d.class_reserve_length);
    assert!((e.extent_m[2] - 2.75).abs() < 1e-9 && !e.class_reserve_length);
    assert!(f.class_reserve_length && (f.extent_m[2] - 1.0).abs() < 1e-9);
}

#[test]
fn stackable_conveyor_pole_reads_inverted_clearance_corners() {
    // Real saves: stackable poles are separate actors every exactly 2.00 m
    // with no saved mHeight. Their Docs clearance box stores unordered
    // corners Min=(50,100,0) Max=(-50,-100,200), so the class must still
    // classify to its 1x2x2 m clearance reserve instead of no volume.
    let v = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/ConveyorPoleStackable/Build_ConveyorPoleStackable.Build_ConveyorPoleStackable_C",
        None,
        None,
    )
    .unwrap();
    assert_eq!(v.size_kind, SizeKind::ClearanceReserve);
    // No RelativeTransform in Docs: reorder the corners without swapping axes.
    // The long side spans actor Y, transverse to the belt's local X direction.
    assert!((v.extent_m[0] - 1.0).abs() < 1e-9);
    assert!((v.extent_m[1] - 2.0).abs() < 1e-9);
    assert!((v.extent_m[2] - 2.0).abs() < 1e-9);
    assert!((v.offset_m[0]).abs() < 1e-9);
    assert!((v.offset_m[1]).abs() < 1e-9);
    assert!((v.offset_m[2] - 1.0).abs() < 1e-9);
    assert!(!v.class_reserve_length);

    // Same unordered-corner shape in Docs for the railroad end stop (Y inverted).
    let stop = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/RailroadEndStop/Build_RailroadEndStop.Build_RailroadEndStop_C",
        None,
        None,
    )
    .unwrap();
    assert_eq!(stop.size_kind, SizeKind::ClearanceReserve);
    assert!((stop.extent_m[0] - 6.0).abs() < 1e-9);
    assert!((stop.extent_m[1] - 6.0).abs() < 1e-9);
    assert!((stop.extent_m[2] - 2.5).abs() < 1e-9);
    assert!((stop.offset_m[2] - 1.25).abs() < 1e-9);

    // Both Docs transforms specify translation only (Z=+380 cm), not a rotation.
    // Their clearance boxes also keep the long side on actor Y.
    for (short, path) in [
        (
            "Build_PipeSupportStackable_C",
            "/Game/FactoryGame/Buildable/Factory/PipeSupportStackable/Build_PipeSupportStackable.Build_PipeSupportStackable_C",
        ),
        (
            "Build_HyperPoleStackable_C",
            "/Game/FactoryGame/Buildable/Factory/HyperPoleStackable/Build_HyperPoleStackable.Build_HyperPoleStackable_C",
        ),
    ] {
        let v = classify_volume(path, None, None).unwrap();
        assert_eq!(v.size_kind, SizeKind::ClearanceReserve, "{path}");
        assert!((v.extent_m[0] - 1.0).abs() < 1e-9, "{path} {:?}", v.extent_m);
        assert!((v.extent_m[1] - 2.4).abs() < 1e-9, "{path}");
        assert!((v.extent_m[2] - 2.0).abs() < 1e-9, "{path}");
        assert!((v.offset_m[0]).abs() < 1e-9, "{path}");
        assert!((v.offset_m[1]).abs() < 1e-9, "{path}");
        let has_translation = sav_core::gamedata::get()
            .buildings
            .get(short)
            .and_then(|e| e.get("clearance"))
            .and_then(|c| c.get(0))
            .and_then(|b| b.get("translation"))
            .is_some();
        let expected_z = if has_translation { 3.8 } else { 0.0 };
        assert!((v.offset_m[2] - expected_z).abs() < 1e-9, "{path} offset_z={}", v.offset_m[2]);
    }
}

#[test]
fn clearance_relative_translation_aligns_storage_and_splitters() {
    let has_translation = sav_core::gamedata::get()
        .buildings
        .get("Build_StorageContainerMk2_C")
        .and_then(|e| e.get("clearance"))
        .and_then(|c| c.get(0))
        .and_then(|b| b.get("translation"))
        .is_some();
    if !has_translation {
        // Older game_data.zip (v3) omits clearance.translation; synthetic unit
        // tests in regional_scene::clearance_transform_tests still cover it.
        return;
    }

    let mk1 = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/StorageContainerMk1/Build_StorageContainerMk1.Build_StorageContainerMk1_C",
        None,
        None,
    )
    .unwrap();
    assert_eq!(mk1.extent_m, [5.0, 11.0, 4.0]);
    assert_eq!(mk1.offset_m, [0.0, 0.0, 2.0]);

    let mk2 = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/StorageContainerMk2/Build_StorageContainerMk2.Build_StorageContainerMk2_C",
        None,
        None,
    )
    .unwrap();
    assert_eq!(mk2.extent_m, [5.0, 11.0, 8.0]);
    assert_eq!(mk2.offset_m, [0.0, 0.0, 4.0]);

    let splitter = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/CA_Splitter/Build_ConveyorAttachmentSplitter.Build_ConveyorAttachmentSplitter_C",
        None,
        None,
    )
    .unwrap();
    assert_eq!(splitter.extent_m, [4.0, 4.0, 2.6]);
    assert!((splitter.offset_m[2] - 0.5).abs() < 1e-9);

    let assembler = classify_volume(
        "/Game/FactoryGame/Buildable/Factory/AssemblerMk1/Build_AssemblerMk1.Build_AssemblerMk1_C",
        None,
        None,
    )
    .unwrap();
    let min_z = assembler.offset_m[2] - assembler.extent_m[2] / 2.0;
    let max_z = assembler.offset_m[2] + assembler.extent_m[2] / 2.0;
    assert!(min_z.abs() < 1e-9, "assembler min_z={min_z}");
    assert!((max_z - 10.75).abs() < 1e-9, "assembler max_z={max_z}");
}

const PIPE_TYPE: &str =
    "/Game/FactoryGame/Buildable/Factory/Pipeline/Build_Pipeline.Build_Pipeline_C";
const PIPE_NO_INDICATOR: &str =
    "/Game/FactoryGame/Buildable/Factory/Pipeline/Build_Pipeline_NoIndicator.Build_Pipeline_NoIndicator_C";

/// Build a PropList whose names/vectors resolve against `data` (concatenated
/// ASCII labels). Used to prove spline recovery without a real save blob.
fn str_ref(data: &mut Vec<u8>, s: &str) -> StrRef {
    let off = data.len();
    data.extend_from_slice(s.as_bytes());
    StrRef {
        off,
        len: s.len() as u32,
        wide: false,
    }
}

fn spline_point(data: &mut Vec<u8>, location_cm: [f64; 3]) -> PropList {
    let loc_name = str_ref(data, "Location");
    PropList {
        props: vec![Property {
            name: loc_name,
            value: PropertyValue::Struct(StructValue::Vector(location_cm)),
            meta: Vec::new(),
        }],
    }
}

fn m_spline_data(data: &mut Vec<u8>, points_cm: &[[f64; 3]]) -> PropList {
    let name = str_ref(data, "mSplineData");
    let points: Vec<PropList> = points_cm
        .iter()
        .copied()
        .map(|p| spline_point(data, p))
        .collect();
    PropList {
        props: vec![Property {
            name,
            value: PropertyValue::Array(ArrayValue::Structs(points)),
            meta: Vec::new(),
        }],
    }
}

#[test]
fn path_geom_from_props_two_points_is_linear() {
    assert!(is_path_capable(PIPE_TYPE));
    let mut data = Vec::new();
    let props = m_spline_data(&mut data, &[[0.0, 0.0, 0.0], [500.0, 0.0, 0.0]]);
    let geom = read_path_geom_from_props(
        &props,
        &data,
        PIPE_TYPE,
        [10.0, 20.0, 30.0],
        Some(identity_quat()),
        Some([1.0, 1.0, 1.0]),
    );
    match geom {
        PathGeom::Linear(chains) => {
            assert_eq!(chains.len(), 1);
            assert_eq!(chains[0].len(), 2);
            assert_eq!(chains[0][0].world_m, [10.0, 20.0, 30.0]);
            assert_eq!(chains[0][1].world_m, [15.0, 20.0, 30.0]);
        }
        other => panic!("expected Linear, got {other:?}"),
    }
}

#[test]
fn path_geom_from_props_missing_spline_is_unavailable_not_invented() {
    let data: Vec<u8> = Vec::new();
    let empty = PropList::default();
    // Empty props (lightweight with no TypeSpecificData): Unavailable.
    assert!(matches!(
        read_path_geom_from_props(
            &empty,
            &data,
            PIPE_TYPE,
            [0.0, 0.0, 0.0],
            Some(identity_quat()),
            Some([1.0, 1.0, 1.0]),
        ),
        PathGeom::Unavailable
    ));
    // Single sample is not a path; MeshLength must not synthesize a chord.
    let mut data = Vec::new();
    let one = m_spline_data(&mut data, &[[0.0, 0.0, 0.0]]);
    assert!(matches!(
        read_path_geom_from_props(
            &one,
            &data,
            PIPE_NO_INDICATOR,
            [0.0, 0.0, 0.0],
            Some(identity_quat()),
            Some([1.0, 1.0, 1.0]),
        ),
        PathGeom::Unavailable
    ));
}

#[test]
fn path_capable_lightweight_without_samples_admits_as_unavailable_path() {
    let rec = SourceRecord {
        id: "LightweightBuildable:/Game/FactoryGame/Buildable/Factory/Pipeline/Build_Pipeline.Build_Pipeline_C:0"
            .into(),
        type_path: PIPE_TYPE.into(),
        source_kind: SourceKind::Lightweight,
        position_m: [8.0, 8.0, 10.0],
        quaternion: Some(identity_quat()),
        scale: Some([1.0, 1.0, 1.0]),
        volume: None,
        path: PathGeom::Unavailable,
        top_transform: None,
        height_m: None,
    };
    let admitted = admit(&rec, region_box()).unwrap().unwrap();
    assert_eq!(admitted.record_kind, RecordKind::Path);
    assert_eq!(admitted.path_state, PathState::Unavailable);
    assert!(admitted.fragments.is_empty());
    assert!(admitted
        .uncertainty
        .iter()
        .any(|u| u.as_str() == "path-unavailable"));
    // Must not be treated as a non-path occupant (old NotPath force).
    assert_ne!(admitted.path_state, PathState::NotPath);
}

#[test]
fn path_capable_lightweight_with_linear_samples_clips_into_region() {
    let rec = SourceRecord {
        id: "LightweightBuildable:/Game/FactoryGame/Buildable/Factory/Pipeline/Build_Pipeline.Build_Pipeline_C:1"
            .into(),
        type_path: PIPE_TYPE.into(),
        source_kind: SourceKind::Lightweight,
        position_m: [0.0, 0.0, 10.0],
        quaternion: Some(identity_quat()),
        scale: Some([1.0, 1.0, 1.0]),
        volume: None,
        path: PathGeom::Linear(vec![vec![
            PathVertex {
                world_m: [-4.0, 8.0, 10.0],
                arrive_m: None,
                leave_m: None,
            },
            PathVertex {
                world_m: [20.0, 8.0, 10.0],
                arrive_m: None,
                leave_m: None,
            },
        ]]),
        top_transform: None,
        height_m: None,
    };
    let admitted = admit(&rec, region_box()).unwrap().unwrap();
    assert_eq!(admitted.record_kind, RecordKind::Path);
    assert_eq!(admitted.path_state, PathState::Linear);
    assert!(!admitted.fragments.is_empty());
    assert!(admitted.fragments.iter().all(|f| f.vertices.len() >= 2));
}

#[test]
fn actor_pipes_in_fixture_remain_linear_with_spline() {
    let bytes = std::fs::read(save_path("All_080726-163150.sav")).expect("test save present");
    let store = parse_full_save_lean(&bytes, &ClassTables::embedded(), None).unwrap();
    let mut dirty = 0usize;
    let mut clean = 0usize;
    let mut unavailable = 0usize;
    visit_source_records(&store, "regional:pipes", |rec| {
        if rec.type_path == PIPE_TYPE {
            match &rec.path {
                PathGeom::Linear(chains) => {
                    dirty += 1;
                    assert!(chains.iter().all(|c| c.len() >= 2));
                }
                PathGeom::Unavailable => unavailable += 1,
                PathGeom::NotPath => panic!("dirty pipe must not be NotPath"),
            }
        }
        if rec.type_path == PIPE_NO_INDICATOR {
            match &rec.path {
                PathGeom::Linear(chains) => {
                    clean += 1;
                    assert!(chains.iter().all(|c| c.len() >= 2));
                }
                PathGeom::Unavailable => unavailable += 1,
                PathGeom::NotPath => panic!("clean pipe must not be NotPath"),
            }
        }
        Ok(())
    })
    .unwrap();
    assert!(dirty + clean > 0, "fixture must contain pipes");
    assert_eq!(unavailable, 0, "fixture pipes all carry recoverable spline");
}

#[test]
fn adaptive_beam_saved_length_lands_on_actor_x_for_every_beam_class() {
    // Regression: the 1 m-default beams (Shelf/Cross/Concrete/Cable/
    // CableCluster) have a 1.0 x 0.8 x 1.0 m class box whose Z extent
    // (1.0000006 m) beats X (1.0 m) as "longest", so the saved length
    // used to be written into the vertical axis: pose extent became
    // [1, 0.8, L] and the 3D view drew a 1 m stub inside a tower
    // envelope instead of a beam of length L along actor X.
    let beams: [(&str, &str, f64); 8] = [
        ("Build_Beam_C", "/Game/FactoryGame/Prototype/Buildable/Beams/Build_Beam.Build_Beam_C", 4.0),
        ("Build_Beam_Painted_C", "/Game/FactoryGame/Prototype/Buildable/Beams/Build_Beam_Painted.Build_Beam_Painted_C", 4.0),
        ("Build_Beam_H_C", "/Game/FactoryGame/Prototype/Buildable/Beams/Build_Beam_H.Build_Beam_H_C", 1.0),
        ("Build_Beam_Shelf_C", "/Game/FactoryGame/Prototype/Buildable/Beams/Build_Beam_Shelf.Build_Beam_Shelf_C", 1.0),
        ("Build_Beam_Cross_C", "/Game/FactoryGame/Prototype/Buildable/Beams/Build_Beam_Cross.Build_Beam_Cross_C", 1.0),
        ("Build_Beam_Concrete_C", "/Game/FactoryGame/Prototype/Buildable/Beams/Build_Beam_Concrete.Build_Beam_Concrete_C", 1.0),
        ("Build_Beam_Cable_C", "/Game/FactoryGame/Prototype/Buildable/Beams/Build_Beam_Cable.Build_Beam_Cable_C", 1.0),
        ("Build_Beam_Cable_Cluster_C", "/Game/FactoryGame/Prototype/Buildable/Beams/Build_Beam_Cable_Cluster.Build_Beam_Cable_Cluster_C", 1.0),
    ];
    for (short, path, default_m) in beams {
        // Saved 8 m length: X carries it, cross-section axes untouched.
        let v = classify_volume(path, Some(800.0), None)
            .unwrap_or_else(|| panic!("{short} must classify with a saved length"));
        assert_eq!(v.size_kind, SizeKind::ClearanceReserve, "{short}");
        assert!((v.extent_m[0] - 8.0).abs() < 1e-9, "{short} extent={:?}", v.extent_m);
        assert!((v.offset_m[0] - 4.0).abs() < 1e-9, "{short} offset={:?}", v.offset_m);
        assert!(
            (v.extent_m[2] - 1.0).abs() < 0.01,
            "{short} cross-section Z must stay ~1 m, got {:?}",
            v.extent_m
        );
        assert!((v.offset_m[2]).abs() < 0.01, "{short} offset={:?}", v.offset_m);
        assert!(!v.class_reserve_length, "{short}");

        // Saved minimum 1 m also lands on X (not a same-size coincidence).
        let v1 = classify_volume(path, Some(100.0), None).unwrap();
        assert!((v1.extent_m[0] - 1.0).abs() < 1e-9, "{short} extent={:?}", v1.extent_m);
        assert!((v1.offset_m[0] - 0.5).abs() < 1e-9, "{short} offset={:?}", v1.offset_m);

        // No saved BeamLength: class reference box on X, reserve-only.
        let none = classify_volume(path, None, None).unwrap();
        assert!(none.class_reserve_length, "{short}");
        assert!(
            (none.extent_m[0] - default_m).abs() < 1e-6,
            "{short} class extent={:?}",
            none.extent_m
        );
        assert!(
            (none.offset_m[0] - default_m / 2.0).abs() < 1e-6,
            "{short} class offset={:?}",
            none.offset_m
        );
    }
}
