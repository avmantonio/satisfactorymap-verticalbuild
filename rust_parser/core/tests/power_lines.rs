use sav_core::{
    level::parse_full_save_lean,
    mapdata::{collectors::lines::collect_lines, geometry::project_xy, props, scan::SaveScan},
    object::ClassTables,
    regional_scene::{
        membership::{admit, Aabb},
        read_path_geom_from_props, PathGeom, SourceKind, SourceRecord,
    },
    store::{PropertyValue, StructValue},
};

#[test]
fn power_lines_follow_saved_conductors() {
    let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../map/uploads/solo_autosave_1.sav");
    let store = parse_full_save_lean(
        &std::fs::read(path).unwrap(),
        &ClassTables::embedded(),
        None,
    )
    .unwrap();
    let scan = SaveScan::new(&store);
    let data = scan.data();
    let lines = &collect_lines(&scan)["powerLines"];
    let ids = lines["ids"].as_array().unwrap();
    let mut seen = 0;
    let mut twin = 0;
    let mut first = 0;
    let mut bad_map = 0;
    let mut bad_scene = 0;
    for (_, slot) in scan.actors_of_type(&[lines["typePath"].as_str().unwrap()]) {
        let slot = slot.unwrap();
        let object = scan.parse_object(slot).unwrap();
        let props = &object.properties;
        let Some(entries) = props::array_structs(props, data, b"mWireInstances") else {
            continue;
        };
        if entries.is_empty() {
            continue;
        }
        let pairs: Vec<_> = entries
            .iter()
            .map(|entry| {
                let points: Vec<_> = entry
                    .props
                    .iter()
                    .filter(|p| p.name.bytes(data) == b"Locations")
                    .map(|p| {
                        let PropertyValue::Struct(StructValue::Vector(v)) = &p.value else {
                            panic!()
                        };
                        *v
                    })
                    .collect();
                assert_eq!(points.len(), 2);
                points
            })
            .collect();
        if pairs.len() == 2 {
            twin += 1;
        }
        for (index, pair) in pairs.iter().enumerate() {
            assert_eq!(
                ids[first + index],
                scan.header(slot).instance_name().to_string(data)
            );
            let flat = lines["polylines"][first + index].as_array().unwrap();
            let mut expected = Vec::new();
            for &[x, y, z] in pair {
                expected.extend(project_xy(x, y));
                expected.push(z / 100.);
            }
            if flat.len() != 6
                || flat
                    .iter()
                    .zip(expected)
                    .any(|(v, e)| (v.as_f64().unwrap() - e).abs() > 0.00501)
            {
                bad_map += 1;
            }
        }
        first += pairs.len();
        let PathGeom::Linear(chains) = read_path_geom_from_props(
            props,
            data,
            lines["typePath"].as_str().unwrap(),
            [0.; 3],
            None,
            None,
        ) else {
            panic!()
        };
        if chains.len() != pairs.len()
            || chains.iter().zip(pairs).any(|(c, p)| {
                c.len() != 2
                    || c.iter()
                        .zip(p)
                        .any(|(v, cm)| v.world_m != cm.map(|x| x / 100.))
            })
        {
            bad_scene += 1
        }
        if twin == 1 && chains.len() == 2 {
            // A narrow cut at one insulator must not connect the two spans.
            let at = chains[0][0].world_m;
            let region = Aabb::from_bounds(at.map(|v| v - 0.1), at.map(|v| v + 0.1));
            let record = SourceRecord {
                id: ids[seen].as_str().unwrap().into(),
                type_path: lines["typePath"].as_str().unwrap().into(),
                source_kind: SourceKind::Actor,
                position_m: [0.; 3],
                quaternion: Some([0., 0., 0., 1.]),
                scale: Some([1.; 3]),
                volume: None,
                path: PathGeom::Linear(chains),
                top_transform: None,
                height_m: None,
            };
            let clipped = admit(&record, region).unwrap().unwrap();
            assert_eq!(clipped.fragments.len(), 1);
            assert_eq!(clipped.fragments[0].vertices[0].world_m, at);
        }
        seen += 1;
    }
    assert_eq!(ids.len(), first);
    assert_eq!(lines["connectionCount"], seen);
    assert!(twin > 0 && twin < seen);
    eprintln!("{seen} wires, {twin} twin, {bad_map} incorrect 2D, {bad_scene} incorrect 3D");
    assert_eq!((bad_map, bad_scene), (0, 0));
}
