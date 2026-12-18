//! Source-native regional 3D extract (ticket 60, phase 1).
//!
//! Public product entry is [`regional_scene`]. Membership and the v1 encoder
//! live in the submodules. This is a query: it does not mutate the store,
//! editor undo, or the standing 2D payload.

pub mod membership;
pub mod wire;

use crate::extract::{find_prop, rotate_vector_by_quaternion, vector_prop};
use crate::gamedata;
use crate::mapdata::categories::{
    categorize_subcategory, categorize_type_path, is_hidden_class,
};
use crate::mapdata::consts::{
    line_rendered_type_paths, EXCLUDED_BUILDING_TYPE_PATHS, HYPERTUBE_ENTRANCE_TYPE_PATH,
    HYPERTUBE_SEGMENTS, ITEM_PICKUP_TYPE_PATH, LIGHTWEIGHT_BUILDABLE_SUBSYSTEM_TYPE_PATH,
    LIZARD_DOGGO_TYPE_PATH, PLAYER_TYPE_PATH, VEHICLE_ICONS_BY_TYPE_PATH, VEHICLE_PATH_SEGMENTS,
};
use crate::mapdata::geometry::short_class_name;
use crate::mapdata::names::readable_label;
use crate::mapdata::props;
use crate::mapdata::scan::SaveScan;
use crate::object::{CONVEYOR_CHAINS, POWER_LINES};
use crate::store::*;
use serde::Serialize;
use serde_json::{json, Map, Value};

pub use wire::{
    encode_scene_frame, encoded_frame_size, extract_from_records, regional_scene,
    repair_absent_support_heights, ExtractTrace, SceneFrameInput, MAX_FRAME_BYTES,
};

pub const ADMISSION_LIMIT: u32 = 24_000;
pub const ADMISSION_BUDGET: u32 = 24_000;
pub const WEIGHT_STRUCTURAL: u32 = 1;
pub const WEIGHT_LOGISTICS: u32 = 3;
pub const WEIGHT_MACHINERY: u32 = 6;
pub const MAGIC: &[u8; 8] = b"SMREG3D\0";
pub const SCHEMA_VERSION: u32 = 1;
pub const HEADER_BYTES: u32 = 128;

/// Complexity weight for regional 3D admission.
/// Simple structural pieces cost 1 (up to 24,000), logistics/paths/unknown
/// cost 3 (up to 8,000), and heavy GLB machinery costs 6 (up to 4,000).
pub fn admission_weight(type_path: &str, record_kind: RecordKind) -> u32 {
    let category = categorize_type_path(type_path);
    let sub = categorize_subcategory(type_path);
    if matches!(category, "Foundation" | "Walls") {
        return WEIGHT_STRUCTURAL;
    }
    if matches!(
        (category, sub),
        (
            "Organisation",
            Some(
                "Roofs"
                    | "Pillars"
                    | "Beams"
                    | "Frames"
                    | "Walkways"
                    | "Catwalks"
                    | "Attachments"
                    | "Signs"
                    | "Lights"
            )
        ) | ("Power", Some("Power Poles" | "Wall Power Poles"))
            | ("Logistics", Some("Conveyor Poles" | "Pipe Supports"))
    ) {
        return WEIGHT_STRUCTURAL;
    }
    if record_kind == RecordKind::Path {
        return WEIGHT_LOGISTICS;
    }
    if matches!(
        (category, sub),
        (
            "Production",
            Some("Manufacturers" | "Smelters" | "Miners" | "Oil Production")
        ) | ("Power", Some("Generators"))
            | (
                "Logistics",
                Some("Conveyor Lifts" | "Trains" | "Vehicles" | "Portal" | "Elevators")
            )
            | (
                "Special",
                Some("AWESOME Shop" | "Blueprint Designers" | "Progression" | "The HUB")
            )
            | ("Organisation", Some("Towers"))
    ) {
        return WEIGHT_MACHINERY;
    }
    WEIGHT_LOGISTICS
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum RegionalErrorCode {
    UnsupportedSchema,
    InvalidRegion,
    NoSession,
    StaleSession,
    Cancelled,
    RegionTooLarge,
    SourceDataInvalid,
    ResourceExhausted,
    InvalidFrame,
    VisibilityUnmapped,
    SessionLost,
    RenderFailed,
}

#[derive(Debug, Clone, PartialEq, Serialize)]
pub struct RegionalError {
    pub name: &'static str,
    pub code: RegionalErrorCode,
    pub message: String,
    #[serde(rename = "requestId")]
    pub request_id: Option<String>,
    #[serde(rename = "sessionLost")]
    pub session_lost: bool,
    pub details: Map<String, Value>,
}

impl RegionalError {
    pub fn new(
        code: RegionalErrorCode,
        message: impl Into<String>,
        request_id: Option<String>,
        details: Map<String, Value>,
    ) -> Self {
        RegionalError {
            name: "RegionalError",
            code,
            message: message.into(),
            request_id,
            session_lost: false,
            details,
        }
    }

    pub fn invalid_region(request_id: Option<String>, field: &str) -> Self {
        let mut details = Map::new();
        details.insert("field".into(), Value::String(field.to_string()));
        Self::new(
            RegionalErrorCode::InvalidRegion,
            format!("Invalid regional request field {field}"),
            request_id,
            details,
        )
    }

    pub fn unsupported_schema(request_id: Option<String>, received: i64) -> Self {
        let mut details = Map::new();
        details.insert("receivedVersion".into(), json!(received));
        Self::new(
            RegionalErrorCode::UnsupportedSchema,
            "Unsupported regional schema version",
            request_id,
            details,
        )
    }

    pub fn region_too_large(request_id: Option<String>, count: u32, budget: u32) -> Self {
        let mut details = Map::new();
        details.insert("limit".into(), json!(ADMISSION_LIMIT));
        details.insert("count".into(), json!(count));
        details.insert("countKind".into(), json!("minimum"));
        details.insert("budgetLimit".into(), json!(ADMISSION_BUDGET));
        details.insert("budget".into(), json!(budget));
        Self::new(
            RegionalErrorCode::RegionTooLarge,
            format!(
                "Region exceeds 3D complexity budget ({ADMISSION_BUDGET} units; up to {ADMISSION_LIMIT} occupants)"
            ),
            request_id,
            details,
        )
    }

    pub fn source_data_invalid(request_id: Option<String>, id: Option<&str>) -> Self {
        let mut details = Map::new();
        details.insert(
            "id".into(),
            match id {
                Some(id) => Value::String(id.to_string()),
                None => Value::Null,
            },
        );
        Self::new(
            RegionalErrorCode::SourceDataInvalid,
            "Required regional source origin is invalid",
            request_id,
            details,
        )
    }

    pub fn resource_exhausted(request_id: Option<String>, frame_bound: bool) -> Self {
        let mut details = Map::new();
        if frame_bound {
            details.insert("maxFrameBytes".into(), json!(MAX_FRAME_BYTES));
        }
        Self::new(
            RegionalErrorCode::ResourceExhausted,
            if frame_bound {
                "Regional frame exceeds the 64 MiB safety bound"
            } else {
                "Regional extract exhausted memory or size limits"
            },
            request_id,
            details,
        )
    }

    pub fn no_session(request_id: Option<String>) -> Self {
        Self::new(
            RegionalErrorCode::NoSession,
            "No save is loaded for a regional query",
            request_id,
            Map::new(),
        )
    }

    pub fn stale_session(request_id: Option<String>) -> Self {
        Self::new(
            RegionalErrorCode::StaleSession,
            "Regional query stamp is no longer current",
            request_id,
            Map::new(),
        )
    }

    pub fn cancelled(request_id: Option<String>) -> Self {
        Self::new(
            RegionalErrorCode::Cancelled,
            "Regional query was cancelled",
            request_id,
            Map::new(),
        )
    }

    pub fn session_lost(request_id: Option<String>) -> Self {
        let mut err = Self::new(
            RegionalErrorCode::SessionLost,
            "Save session was lost",
            request_id,
            Map::new(),
        );
        err.session_lost = true;
        err
    }

    pub fn to_prefixed_json(&self) -> String {
        let body = serde_json::to_string(self).unwrap_or_else(|_| {
            r#"{"name":"RegionalError","code":"SOURCE_DATA_INVALID","message":"Regional error serialization failed","requestId":null,"sessionLost":false,"details":{"id":null}}"#.to_string()
        });
        format!("REGIONAL_ERROR:{body}")
    }
}

impl std::fmt::Display for RegionalError {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{} ({:?})", self.message, self.code)
    }
}

impl std::error::Error for RegionalError {}

#[derive(Debug, Clone, PartialEq)]
pub struct Interval {
    pub min: f64,
    pub max: f64,
}

#[derive(Debug, Clone, PartialEq)]
pub struct XyRect {
    pub min_x: f64,
    pub max_x: f64,
    pub min_y: f64,
    pub max_y: f64,
}

#[derive(Debug, Clone, PartialEq)]
pub struct RegionalRequest {
    pub request_id: String,
    pub xy_m: XyRect,
    pub cut_z_m: Interval,
    pub altitude_cap_m: Option<Interval>,
}

#[derive(Debug, Clone, PartialEq)]
pub struct EffectiveRegion {
    pub min_m: [f64; 3],
    pub max_m: [f64; 3],
    pub origin_m: [f64; 3],
    pub disjoint_z: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SourceKind {
    Actor,
    Lightweight,
}

impl SourceKind {
    pub fn as_str(self) -> &'static str {
        match self {
            SourceKind::Actor => "actor",
            SourceKind::Lightweight => "lightweight",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RecordKind {
    Occupant,
    Path,
}

impl RecordKind {
    pub fn as_str(self) -> &'static str {
        match self {
            RecordKind::Occupant => "occupant",
            RecordKind::Path => "path",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SizeKind {
    NamedBox,
    ClearanceReserve,
    Unknown,
}

impl SizeKind {
    pub fn as_str(self) -> &'static str {
        match self {
            SizeKind::NamedBox => "named-box",
            SizeKind::ClearanceReserve => "clearance-reserve",
            SizeKind::Unknown => "unknown",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PathState {
    NotPath,
    Linear,
    Unavailable,
}

impl PathState {
    pub fn as_str(self) -> &'static str {
        match self {
            PathState::NotPath => "not-path",
            PathState::Linear => "linear",
            PathState::Unavailable => "unavailable",
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum Uncertainty {
    SizeUnknown,
    ScaleUnknown,
    OrientationUnknown,
    PathUnavailable,
    ClassReserveLength,
}

impl Uncertainty {
    pub fn as_str(self) -> &'static str {
        match self {
            Uncertainty::SizeUnknown => "size-unknown",
            Uncertainty::ScaleUnknown => "scale-unknown",
            Uncertainty::OrientationUnknown => "orientation-unknown",
            Uncertainty::PathUnavailable => "path-unavailable",
            Uncertainty::ClassReserveLength => "class-reserve-length",
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct PathVertex {
    pub world_m: [f64; 3],
    pub arrive_m: Option<[f64; 3]>,
    pub leave_m: Option<[f64; 3]>,
}

#[derive(Debug, Clone, PartialEq)]
pub enum PathGeom {
    NotPath,
    Linear(Vec<Vec<PathVertex>>),
    Unavailable,
}

#[derive(Debug, Clone, PartialEq)]
pub struct LocalVolume {
    pub size_kind: SizeKind,
    pub extent_m: [f64; 3],
    pub offset_m: [f64; 3],
    pub class_reserve_length: bool,
}

/// Actor-local upper-head pose from `mTopTransform` (UE cm → metres).
/// Visual only: membership, pose stride and sizeKind ignore this field.
#[derive(Debug, Clone, PartialEq)]
pub struct TopTransform {
    pub translation_m: [f64; 3],
    pub rotation: [f64; 4],
    pub rotation_present: bool,
    /// Admitted peer indices for ConveyorAny0 (actor) and ConveyorAny1 (remote).
    pub connected_owners: [Option<u32>; 2],
    /// Whether ConveyorAny0 (actor) / ConveyorAny1 (remote) snaps to a floor hole.
    pub passthrough_ends: [bool; 2],
}

/// Relative `mTopTransform.Rotation`. Omitted serializes as Unreal identity
/// (`[0,0,0,1]`) with `rotation_present = false`.
#[derive(Debug, Clone, Copy, PartialEq)]
pub enum RelativeRotation {
    Omitted,
    Present([f64; 4]),
}

#[derive(Debug, Clone, PartialEq)]
pub struct SourceRecord {
    pub id: String,
    pub type_path: String,
    pub source_kind: SourceKind,
    pub position_m: [f64; 3],
    pub quaternion: Option<[f64; 4]>,
    pub scale: Option<[f64; 3]>,
    pub volume: Option<LocalVolume>,
    pub path: PathGeom,
    pub top_transform: Option<TopTransform>,
    /// Visual-only instance height in metres (`mNumSegments` × class MeshHeight).
    /// Membership, pose stride and sizeKind ignore this field.
    pub height_m: Option<f64>,
}

impl RegionalRequest {
    pub fn from_json(text: &str) -> Result<Self, RegionalError> {
        let value: Value = serde_json::from_str(text)
            .map_err(|_| RegionalError::invalid_region(None, "request"))?;
        let obj = value
            .as_object()
            .ok_or_else(|| RegionalError::invalid_region(None, "request"))?;
        let request_id = obj
            .get("requestId")
            .and_then(Value::as_str)
            .filter(|s| !s.is_empty())
            .map(str::to_string);
        for key in obj.keys() {
            if !matches!(
                key.as_str(),
                "schemaVersion" | "requestId" | "xyM" | "cutZM" | "altitudeCapM"
            ) {
                return Err(RegionalError::invalid_region(request_id.clone(), key));
            }
        }
        let schema = match obj.get("schemaVersion") {
            Some(Value::Number(n)) if n.as_i64() == Some(1) || n.as_u64() == Some(1) => 1i64,
            Some(Value::Number(n)) => {
                let received = n.as_i64().or_else(|| n.as_u64().map(|u| u as i64)).unwrap_or(-1);
                return Err(RegionalError::unsupported_schema(request_id, received));
            }
            _ => return Err(RegionalError::invalid_region(request_id, "schemaVersion")),
        };
        let _ = schema;
        let id = match obj.get("requestId").and_then(Value::as_str) {
            Some(s)
                if (1..=96).contains(&s.len())
                    && s.is_ascii()
                    && s.bytes().all(|b| (32..=126).contains(&b)) =>
            {
                s.to_string()
            }
            _ => return Err(RegionalError::invalid_region(request_id, "requestId")),
        };
        let xy = parse_xy(obj.get("xyM"), Some(&id))?;
        let cut = parse_interval(obj.get("cutZM"), Some(&id), "cutZM", true)?;
        let cap = match obj.get("altitudeCapM") {
            None => return Err(RegionalError::invalid_region(Some(id), "altitudeCapM")),
            Some(Value::Null) => None,
            Some(v) => Some(parse_interval(Some(v), Some(&id), "altitudeCapM", true)?),
        };
        Ok(RegionalRequest { request_id: id, xy_m: xy, cut_z_m: cut, altitude_cap_m: cap })
    }

    pub fn effective_region(&self) -> Result<EffectiveRegion, RegionalError> {
        let origin = [
            midpoint(self.xy_m.min_x, self.xy_m.max_x, Some(&self.request_id), "xyM")?,
            midpoint(self.xy_m.min_y, self.xy_m.max_y, Some(&self.request_id), "xyM")?,
            midpoint(self.cut_z_m.min, self.cut_z_m.max, Some(&self.request_id), "cutZM")?,
        ];
        let (z_min, z_max) = match &self.altitude_cap_m {
            Some(cap) => (self.cut_z_m.min.max(cap.min), self.cut_z_m.max.min(cap.max)),
            None => (self.cut_z_m.min, self.cut_z_m.max),
        };
        if z_min > z_max {
            return Ok(EffectiveRegion {
                min_m: [0.0, 0.0, 0.0],
                max_m: [0.0, 0.0, 0.0],
                origin_m: origin,
                disjoint_z: true,
            });
        }
        Ok(EffectiveRegion {
            min_m: [self.xy_m.min_x, self.xy_m.min_y, z_min],
            max_m: [self.xy_m.max_x, self.xy_m.max_y, z_max],
            origin_m: origin,
            disjoint_z: false,
        })
    }
}

fn midpoint(a: f64, b: f64, request_id: Option<&str>, field: &str) -> Result<f64, RegionalError> {
    let m = f64::midpoint(a, b);
    if !m.is_finite() {
        return Err(RegionalError::invalid_region(request_id.map(str::to_string), field));
    }
    Ok(m)
}

fn parse_xy(value: Option<&Value>, request_id: Option<&str>) -> Result<XyRect, RegionalError> {
    let rid = request_id.map(str::to_string);
    let obj = value
        .and_then(Value::as_object)
        .ok_or_else(|| RegionalError::invalid_region(rid.clone(), "xyM"))?;
    for key in obj.keys() {
        if !matches!(key.as_str(), "minX" | "maxX" | "minY" | "maxY") {
            return Err(RegionalError::invalid_region(rid.clone(), "xyM"));
        }
    }
    let min_x = finite_number(obj.get("minX"), rid.clone(), "xyM")?;
    let max_x = finite_number(obj.get("maxX"), rid.clone(), "xyM")?;
    let min_y = finite_number(obj.get("minY"), rid.clone(), "xyM")?;
    let max_y = finite_number(obj.get("maxY"), rid, "xyM")?;
    if !(min_x < max_x && min_y < max_y) {
        return Err(RegionalError::invalid_region(request_id.map(str::to_string), "xyM"));
    }
    Ok(XyRect { min_x, max_x, min_y, max_y })
}

fn parse_interval(
    value: Option<&Value>,
    request_id: Option<&str>,
    field: &str,
    allow_equal: bool,
) -> Result<Interval, RegionalError> {
    let rid = request_id.map(str::to_string);
    let obj = value
        .and_then(Value::as_object)
        .ok_or_else(|| RegionalError::invalid_region(rid.clone(), field))?;
    for key in obj.keys() {
        if !matches!(key.as_str(), "min" | "max") {
            return Err(RegionalError::invalid_region(rid.clone(), field));
        }
    }
    let min = finite_number(obj.get("min"), rid.clone(), field)?;
    let max = finite_number(obj.get("max"), rid, field)?;
    if allow_equal {
        if min > max {
            return Err(RegionalError::invalid_region(request_id.map(str::to_string), field));
        }
    } else if min >= max {
        return Err(RegionalError::invalid_region(request_id.map(str::to_string), field));
    }
    Ok(Interval { min, max })
}

fn finite_number(
    value: Option<&Value>,
    request_id: Option<String>,
    field: &str,
) -> Result<f64, RegionalError> {
    match value.and_then(Value::as_f64) {
        Some(n) if n.is_finite() => Ok(n),
        _ => Err(RegionalError::invalid_region(request_id, field)),
    }
}

pub fn quaternion_is_known(q: [f64; 4]) -> bool {
    q.iter().all(|c| c.is_finite()) && quat_norm(q) > 0.0
}

pub fn quat_norm(q: [f64; 4]) -> f64 {
    (q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]).sqrt()
}

pub fn normalize_quat(q: [f64; 4]) -> Option<[f64; 4]> {
    let n = quat_norm(q);
    if !n.is_finite() || n <= 0.0 {
        return None;
    }
    Some([q[0] / n, q[1] / n, q[2] / n, q[3] / n])
}

pub fn scale_is_known(s: [f64; 3]) -> bool {
    s.iter().all(|c| c.is_finite())
}

pub fn finite_vec3(v: [f64; 3]) -> bool {
    v.iter().all(|c| c.is_finite())
}

pub fn transform_point(position_m: [f64; 3], quat: [f64; 4], scale: [f64; 3], local_m: [f64; 3]) -> [f64; 3] {
    let scaled = [local_m[0] * scale[0], local_m[1] * scale[1], local_m[2] * scale[2]];
    let rotated = rotate_vector_by_quaternion(quat, scaled);
    [
        position_m[0] + rotated[0],
        position_m[1] + rotated[1],
        position_m[2] + rotated[2],
    ]
}

pub fn transform_tangent(quat: [f64; 4], scale: [f64; 3], tangent_cm: [f64; 3]) -> [f64; 3] {
    let scaled = [tangent_cm[0] * scale[0], tangent_cm[1] * scale[1], tangent_cm[2] * scale[2]];
    let rotated = rotate_vector_by_quaternion(quat, scaled);
    [rotated[0] / 100.0, rotated[1] / 100.0, rotated[2] / 100.0]
}

/// Recover the three lightweight scale doubles at `record_off + 56`.
pub fn read_lightweight_scale(data: &[u8], record_off: usize, record_len: u32) -> Option<[f64; 3]> {
    let start = record_off.checked_add(56)?;
    let end = start.checked_add(24)?;
    if end > data.len() || (record_len as usize) < 80 {
        return None;
    }
    let sx = f64::from_le_bytes(data[start..start + 8].try_into().ok()?);
    let sy = f64::from_le_bytes(data[start + 8..start + 16].try_into().ok()?);
    let sz = f64::from_le_bytes(data[start + 16..start + 24].try_into().ok()?);
    let scale = [sx, sy, sz];
    scale_is_known(scale).then_some(scale)
}

pub fn is_path_capable(type_path: &str) -> bool {
    line_rendered_type_paths().contains(type_path)
        || HYPERTUBE_SEGMENTS.contains(&type_path)
        || type_path == HYPERTUBE_ENTRANCE_TYPE_PATH
}

pub fn is_regional_class(type_path: &str) -> bool {
    if is_hidden_class(type_path) {
        return false;
    }
    if EXCLUDED_BUILDING_TYPE_PATHS.contains(&type_path) {
        return false;
    }
    if CONVEYOR_CHAINS.contains(&type_path) {
        return false;
    }
    if VEHICLE_ICONS_BY_TYPE_PATH.iter().any(|(p, _)| *p == type_path) {
        return false;
    }
    if type_path == PLAYER_TYPE_PATH
        || type_path == LIZARD_DOGGO_TYPE_PATH
        || type_path == ITEM_PICKUP_TYPE_PATH
        || type_path == LIGHTWEIGHT_BUILDABLE_SUBSYSTEM_TYPE_PATH
    {
        return false;
    }
    if gamedata::get().type_paths.mined_resources.iter().any(|p| p == type_path) {
        return false;
    }
    if is_path_capable(type_path) {
        return true;
    }
    type_path.contains("/Buildable/") || type_path.contains("/Build_")
}

pub fn type_label_and_category(type_path: &str) -> (String, String, Option<String>) {
    let label = {
        let readable = readable_label(type_path);
        if readable.is_empty() {
            short_class_name(type_path).to_string()
        } else {
            readable
        }
    };
    let category = categorize_type_path(type_path).to_string();
    let subcategory = categorize_subcategory(type_path).map(str::to_string);
    (label, category, subcategory)
}

/// Saved beam length in centimetres. Lightweight instances carry
/// `BeamLength` in their data property; actor beams (blueprint-placed
/// structural beams in real saves, e.g. TotalXclipse) carry `mLength`
/// instead and no `BeamLength` at all. The `mLength` fallback is gated
/// to adaptive beam classes so an unrelated `mLength` property on some
/// other buildable is never misread as a beam length.
fn beam_length_cm(type_path: &str, props_list: &PropList, data: &[u8]) -> Option<f64> {
    if let Some(v) = props::float(props_list, data, b"BeamLength") {
        return Some(v);
    }
    let entry = gamedata::get().buildings.get(short_class_name(type_path))?;
    if is_adaptive_beam(entry) {
        props::float(props_list, data, b"mLength")
    } else {
        None
    }
}

pub fn classify_volume(
    type_path: &str,
    beam_length_cm: Option<f64>,
    pole_height_cm: Option<f64>,
) -> Option<LocalVolume> {
    let short = short_class_name(type_path);
    let entry = gamedata::get().buildings.get(short)?;
    let named = named_extent_m(entry);
    // Docs clearance wins; curated overlay fills empty Docs clearance only.
    // Both feed occupancy AABBs (intersection, admitted count, 8000 cap).
    let clearance = clearance_union_m(entry).or_else(|| curated_clearance_union_m(short));
    let adaptive = is_adaptive_beam(entry);
    if adaptive {
        let Some((offset, mut extent)) = clearance else {
            return None;
        };
        if let Some(len_cm) = beam_length_cm {
            if len_cm.is_finite() && len_cm > 0.0 {
                let length_m = len_cm / 100.0;
                let axis = adaptive_length_axis(entry);
                let min_axis = offset[axis] - extent[axis] / 2.0;
                extent[axis] = length_m;
                let mut offset = offset;
                offset[axis] = min_axis + length_m / 2.0;
                if extent.iter().all(|&e| e.is_finite() && e > 0.0) && finite_vec3(offset) {
                    return Some(LocalVolume {
                        size_kind: SizeKind::ClearanceReserve,
                        extent_m: extent,
                        offset_m: offset,
                        class_reserve_length: false,
                    });
                }
            }
        }
        return Some(LocalVolume {
            size_kind: SizeKind::ClearanceReserve,
            extent_m: extent,
            offset_m: offset,
            class_reserve_length: true,
        });
    }
    match (named, clearance) {
        (Some(named), Some((offset, mut extent))) => {
            extent[0] = extent[0].max(named[0]);
            extent[1] = extent[1].max(named[1]);
            extent[2] = extent[2].max(named[2]);
            Some(LocalVolume {
                size_kind: SizeKind::NamedBox,
                extent_m: extent,
                offset_m: offset,
                class_reserve_length: false,
            })
        }
        (Some(named), None) => Some(LocalVolume {
            size_kind: SizeKind::NamedBox,
            extent_m: named,
            offset_m: [0.0, 0.0, 0.0],
            class_reserve_length: false,
        }),
        (None, Some((offset, extent))) => {
            apply_adjustable_pole_height(short, offset, extent, pole_height_cm)
        }
        (None, None) => None,
    }
}

pub fn is_adjustable_pole_class(short_class: &str) -> bool {
    matches!(
        short_class,
        "Build_PipelineSupport_C" | "Build_ConveyorPole_C" | "Build_PipeHyperSupport_C"
    )
}

/// Stretch curated/docs Z clearance to the saved pole height (cm → m), keeping
/// the floor (`offset.z - extent.z/2`). This changes the world AABB used for
/// regional intersection and the 8000 occupant cap. Missing/non-positive
/// height keeps the class box and marks `class_reserve_length` — except for
/// conveyor poles: the save writer omits `mHeight` at the authored 1 m
/// default (serialized heights in real saves are only 300/500/700 cm), so
/// absence there means the class box height is the saved height.
fn apply_adjustable_pole_height(
    short_class: &str,
    offset: [f64; 3],
    extent: [f64; 3],
    pole_height_cm: Option<f64>,
) -> Option<LocalVolume> {
    if !is_adjustable_pole_class(short_class) {
        return Some(LocalVolume {
            size_kind: SizeKind::ClearanceReserve,
            extent_m: extent,
            offset_m: offset,
            class_reserve_length: false,
        });
    }
    if let Some(h_cm) = pole_height_cm {
        if h_cm.is_finite() && h_cm > 0.0 {
            let height_m = h_cm / 100.0;
            let min_z = offset[2] - extent[2] / 2.0;
            let mut extent = extent;
            let mut offset = offset;
            extent[2] = height_m;
            offset[2] = min_z + height_m / 2.0;
            if extent.iter().all(|&e| e.is_finite() && e > 0.0) && finite_vec3(offset) {
                return Some(LocalVolume {
                    size_kind: SizeKind::ClearanceReserve,
                    extent_m: extent,
                    offset_m: offset,
                    class_reserve_length: false,
                });
            }
        }
    }
    // Conveyor poles: absent mHeight is the authored 1 m default (see the
    // doc comment above), so the class box is the saved volume. Pipeline
    // and hypertube supports always serialize mHeight, so absence there
    // stays reserve-only.
    let class_reserve_length = short_class != "Build_ConveyorPole_C";
    Some(LocalVolume {
        size_kind: SizeKind::ClearanceReserve,
        extent_m: extent,
        offset_m: offset,
        class_reserve_length,
    })
}

fn named_extent_m(entry: &Value) -> Option<[f64; 3]> {
    let dim = entry.get("dimensions")?;
    let w = positive_dim(dim.get("Width"))?;
    let d = positive_dim(dim.get("Depth"))?;
    let h = positive_dim(dim.get("Height"))?;
    Some([w / 100.0, d / 100.0, h / 100.0])
}

fn positive_dim(value: Option<&Value>) -> Option<f64> {
    let n = value.and_then(Value::as_f64)?;
    (n.is_finite() && n > 0.0).then_some(n)
}

fn is_adaptive_beam(entry: &Value) -> bool {
    let Some(adaptive) = entry.get("adaptiveLength") else {
        return false;
    };
    let Some(default_len) = adaptive.get("DefaultLength").and_then(Value::as_f64) else {
        return false;
    };
    let Some(max_len) = adaptive.get("MaxLength").and_then(Value::as_f64) else {
        return false;
    };
    if default_len == 0.0 || max_len == 0.0 || !default_len.is_finite() || !max_len.is_finite() {
        return false;
    }
    matches!(entry.get("clearance"), Some(Value::Array(boxes)) if !boxes.is_empty())
}

/// Actor axis carrying an adaptive beam's saved length.
///
/// Docs clearance boxes for beams are authored along local Z
/// (`min.z = 0`, `max.z = DefaultLength`) and rotated into actor space
/// (rotation (0.5, 0.5, 0.5, 0.5) maps local Z onto actor X). Derive the
/// actor axis from that rotation: for the 1 m-default beams the class box
/// is 1.0 x 0.8 x 1.0 m, so picking the longest extent lands the saved
/// length on Z (the 1.0000006 m cross-section height) and the beam
/// renders as a 1 m stub inside a vertical tower envelope. Falls back to
/// actor X, the beam convention shared with the 2D footprint silhouette.
fn adaptive_length_axis(entry: &Value) -> usize {
    let default_len = entry
        .get("adaptiveLength")
        .and_then(|a| a.get("DefaultLength"))
        .and_then(Value::as_f64);
    let Some(Value::Array(boxes)) = entry.get("clearance") else {
        return 0;
    };
    let Some(default_len) = default_len.filter(|v| v.is_finite() && *v > 0.0) else {
        return 0;
    };
    let tol = (default_len * 0.01).max(1.0);
    for b in boxes {
        let (Some(min), Some(max)) = (json_vec3(b.get("min")), json_vec3(b.get("max"))) else {
            continue;
        };
        // Raw length axis: spans ~DefaultLength starting at 0 (the
        // centred cross-section axes span ±half and never qualify).
        let raw = (0..3).find(|&i| {
            let lo = min[i].min(max[i]);
            let hi = min[i].max(max[i]);
            (hi - lo - default_len).abs() <= tol && lo.abs() <= tol
        });
        let Some(raw) = raw else { continue };
        let quat = b
            .get("rotation")
            .and_then(|rot| {
                normalize_quat([
                    rot.get("x").and_then(Value::as_f64)?,
                    rot.get("y").and_then(Value::as_f64)?,
                    rot.get("z").and_then(Value::as_f64)?,
                    rot.get("w").and_then(Value::as_f64)?,
                ])
            })
            .unwrap_or([0.0, 0.0, 0.0, 1.0]);
        let mut unit = [0.0, 0.0, 0.0];
        unit[raw] = 1.0;
        let rotated = rotate_vector_by_quaternion(quat, unit);
        let mut axis = 0usize;
        for i in 1..3 {
            if rotated[i].abs() > rotated[axis].abs() {
                axis = i;
            }
        }
        return axis;
    }
    0
}

fn clearance_union_m(entry: &Value) -> Option<([f64; 3], [f64; 3])> {
    clearance_array_union_m(entry.get("clearance")?)
}

/// Curated boxes from `buildingClearance.json`. Used when Docs `clearance`
/// is empty; never consulted when Docs already has boxes. These boxes are
/// occupancy: they participate in AABB intersection, admission and the 8000 cap.
fn curated_clearance_union_m(short_class: &str) -> Option<([f64; 3], [f64; 3])> {
    clearance_array_union_m(gamedata::get().building_clearance.get(short_class)?)
}

fn clearance_array_union_m(boxes_value: &Value) -> Option<([f64; 3], [f64; 3])> {
    let boxes = match boxes_value {
        Value::Array(boxes) if !boxes.is_empty() => boxes,
        _ => return None,
    };
    let mut have = false;
    let mut min = [f64::INFINITY; 3];
    let mut max = [f64::NEG_INFINITY; 3];
    for b in boxes {
        let Some(aabb) = oriented_clearance_aabb(b) else {
            continue;
        };
        have = true;
        for i in 0..3 {
            min[i] = min[i].min(aabb.0[i]);
            max[i] = max[i].max(aabb.1[i]);
        }
    }
    if !have || !min.iter().all(|v| v.is_finite()) || !max.iter().all(|v| v.is_finite()) {
        return None;
    }
    if (0..3).any(|i| min[i] > max[i]) {
        return None;
    }
    let extent = [
        (max[0] - min[0]) / 100.0,
        (max[1] - min[1]) / 100.0,
        (max[2] - min[2]) / 100.0,
    ];
    if extent.iter().any(|&e| !e.is_finite() || e <= 0.0) {
        return None;
    }
    let offset = [
        f64::midpoint(min[0], max[0]) / 100.0,
        f64::midpoint(min[1], max[1]) / 100.0,
        f64::midpoint(min[2], max[2]) / 100.0,
    ];
    if !finite_vec3(offset) {
        return None;
    }
    Some((offset, extent))
}

fn oriented_clearance_aabb(b: &Value) -> Option<([f64; 3], [f64; 3])> {
    let mut min = json_vec3(b.get("min"))?;
    let mut max = json_vec3(b.get("max"))?;
    if (0..3).any(|i| !min[i].is_finite() || !max[i].is_finite()) {
        return None;
    }
    // Docs stores some boxes as unordered corners (e.g. the stackable
    // conveyor pole Min=(50,100,0) Max=(-50,-100,200), the railroad end
    // stop Y-inverted). The corner set is the box; order min/max per axis.
    for i in 0..3 {
        if min[i] > max[i] {
            std::mem::swap(&mut min[i], &mut max[i]);
        }
    }
    let scale = match b.get("scale") {
        Some(s) => {
            let v = json_vec3(Some(s))?;
            if !finite_vec3(v) {
                return None;
            }
            v
        }
        None => [1.0, 1.0, 1.0],
    };
    let quat = match b.get("rotation") {
        Some(rot) => {
            let q = [
                rot.get("x").and_then(Value::as_f64)?,
                rot.get("y").and_then(Value::as_f64)?,
                rot.get("z").and_then(Value::as_f64)?,
                rot.get("w").and_then(Value::as_f64)?,
            ];
            normalize_quat(q)?
        }
        None => [0.0, 0.0, 0.0, 1.0],
    };
    let translation = match b.get("translation") {
        Some(t) => {
            let v = json_vec3(Some(t))?;
            if !finite_vec3(v) {
                return None;
            }
            v
        }
        None => [0.0, 0.0, 0.0],
    };
    let mut out_min = [f64::INFINITY; 3];
    let mut out_max = [f64::NEG_INFINITY; 3];
    for &x in &[min[0], max[0]] {
        for &y in &[min[1], max[1]] {
            for &z in &[min[2], max[2]] {
                let scaled = [x * scale[0], y * scale[1], z * scale[2]];
                let rotated = rotate_vector_by_quaternion(quat, scaled);
                let p = [
                    rotated[0] + translation[0],
                    rotated[1] + translation[1],
                    rotated[2] + translation[2],
                ];
                for i in 0..3 {
                    out_min[i] = out_min[i].min(p[i]);
                    out_max[i] = out_max[i].max(p[i]);
                }
            }
        }
    }
    if !out_min.iter().all(|v| v.is_finite()) || !out_max.iter().all(|v| v.is_finite()) {
        return None;
    }
    Some((out_min, out_max))
}

fn json_vec3(value: Option<&Value>) -> Option<[f64; 3]> {
    let obj = value?;
    Some([
        obj.get("x").and_then(Value::as_f64)?,
        obj.get("y").and_then(Value::as_f64)?,
        obj.get("z").and_then(Value::as_f64)?,
    ])
}

pub fn is_ladder_class(short_class: &str) -> bool {
    short_class == "Build_Ladder_C"
}

pub fn is_floor_hole_class(short_class: &str) -> bool {
    matches!(
        short_class,
        "Build_FoundationPassthrough_Lift_C"
            | "Build_FoundationPassthrough_Pipe_C"
            | "Build_FoundationPassthrough_Hypertube_C"
    )
}

/// Visual-only ladder height. `num_segments` is saved `mNumSegments`;
/// `mesh_height_cm` is the class repeating-segment length, never the instance.
/// Non-ladder classes, non-positive segments, or non-positive mesh height
/// yield None. Does not invent a classified volume.
pub fn assemble_ladder_height_m(
    short_class: &str,
    num_segments: Option<i32>,
    mesh_height_cm: Option<f64>,
) -> Option<f64> {
    if !is_ladder_class(short_class) {
        return None;
    }
    let n = num_segments?;
    if n <= 0 {
        return None;
    }
    let mesh_cm = mesh_height_cm?;
    if !(mesh_cm.is_finite() && mesh_cm > 0.0) {
        return None;
    }
    let height_m = f64::from(n) * mesh_cm / 100.0;
    (height_m.is_finite() && height_m > 0.0).then_some(height_m)
}

fn class_mesh_height_cm(short_class: &str) -> Option<f64> {
    let entry = gamedata::get().buildings.get(short_class)?;
    let n = entry
        .get("adaptiveLength")?
        .get("MeshHeight")
        .and_then(Value::as_f64)?;
    (n.is_finite() && n > 0.0).then_some(n)
}

fn read_ladder_height(type_path: &str, props: &PropList, data: &[u8]) -> Option<f64> {
    let cls = short_class_name(type_path);
    assemble_ladder_height_m(cls, props::int(props, data, b"mNumSegments"), class_mesh_height_cm(cls))
}

/// Visual-only floor-hole thickness in metres (`mSnappedBuildingThickness` cm → m).
/// Non-passthrough classes and missing/non-positive values yield None.
fn read_passthrough_thickness_m(type_path: &str, props: &PropList, data: &[u8]) -> Option<f64> {
    if !is_floor_hole_class(short_class_name(type_path)) {
        return None;
    }
    let cm = props::float(props, data, b"mSnappedBuildingThickness")?;
    let m = cm / 100.0;
    (m.is_finite() && m > 0.0).then_some(m)
}

/// Saved adjustable-pole height in centimetres (`mHeight`). Non-pole classes
/// and missing/non-positive values yield None.
fn read_pole_height_cm(type_path: &str, props: &PropList, data: &[u8]) -> Option<f64> {
    if !is_adjustable_pole_class(short_class_name(type_path)) {
        return None;
    }
    let h = props::float(props, data, b"mHeight")?;
    (h.is_finite() && h > 0.0).then_some(h)
}

pub fn is_conveyor_lift_class(short_class: &str) -> bool {
    matches!(
        short_class,
        "Build_ConveyorLiftMk1_C"
            | "Build_ConveyorLiftMk2_C"
            | "Build_ConveyorLiftMk3_C"
            | "Build_ConveyorLiftMk4_C"
            | "Build_ConveyorLiftMk5_C"
            | "Build_ConveyorLiftMk6_C"
    )
}

/// Assemble a visual-only lift head pose. Missing/nonfinite translation or a
/// present invalid quaternion yields None. Omitted rotation is Unreal identity
/// with `rotation_present = false`. Non-lift classes never produce a value.
pub fn assemble_top_transform(
    short_class: &str,
    translation_cm: Option<[f64; 3]>,
    rotation: RelativeRotation,
) -> Option<TopTransform> {
    if !is_conveyor_lift_class(short_class) {
        return None;
    }
    let translation_cm = translation_cm?;
    if !finite_vec3(translation_cm) {
        return None;
    }
    let (rotation, rotation_present) = match rotation {
        RelativeRotation::Omitted => ([0.0, 0.0, 0.0, 1.0], false),
        RelativeRotation::Present(q) => {
            if !q.iter().all(|c| c.is_finite()) {
                return None;
            }
            let norm_sq = q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3];
            if !(norm_sq > 0.0) {
                return None;
            }
            (q, true)
        }
    };
    Some(TopTransform {
        translation_m: [
            translation_cm[0] / 100.0,
            translation_cm[1] / 100.0,
            translation_cm[2] / 100.0,
        ],
        rotation,
        rotation_present,
        connected_owners: [None; 2],
        passthrough_ends: [false; 2],
    })
}

fn read_passthrough_ends(props: &PropList, data: &[u8]) -> [bool; 2] {
    let Some(PropertyValue::Array(ArrayValue::Refs(refs))) =
        find_prop(props, data, b"mSnappedPassthroughs")
    else {
        return [false; 2];
    };
    [
        refs.first().is_some_and(|r| !r.path_name.bytes(data).is_empty()),
        refs.get(1).is_some_and(|r| !r.path_name.bytes(data).is_empty()),
    ]
}

fn read_top_transform(type_path: &str, props: &PropList, data: &[u8]) -> Option<TopTransform> {
    let cls = short_class_name(type_path);
    if !is_conveyor_lift_class(cls) {
        return None;
    }
    let inner = match find_prop(props, data, b"mTopTransform") {
        Some(PropertyValue::Struct(StructValue::Props(inner))) => inner,
        _ => return None,
    };
    let translation = vector_prop(inner, data, b"Translation");
    let rotation = match find_prop(inner, data, b"Rotation") {
        None => RelativeRotation::Omitted,
        Some(PropertyValue::Struct(StructValue::Quat(q))) => RelativeRotation::Present(*q),
        Some(_) => return None,
    };
    let mut top = assemble_top_transform(cls, translation, rotation)?;
    top.passthrough_ends = read_passthrough_ends(props, data);
    Some(top)
}

pub fn visit_source_records(
    store: &SaveStore,
    request_id: &str,
    visit: impl FnMut(SourceRecord) -> Result<(), RegionalError>,
) -> Result<(), RegionalError> {
    visit_scanned_records(store, &SaveScan::new(store), request_id, visit)
}

fn visit_scanned_records(
    store: &SaveStore,
    scan: &SaveScan<'_>,
    request_id: &str,
    mut visit: impl FnMut(SourceRecord) -> Result<(), RegionalError>,
) -> Result<(), RegionalError> {
    let data = scan.data();
    for (li, level) in store.levels.iter().enumerate() {
        for (oi, header) in level.headers.iter().enumerate() {
            let Header::Actor(actor) = header else { continue };
            let type_path = actor.type_path.to_string(data);
            if !is_regional_class(&type_path) {
                continue;
            }
            let id = actor.instance_name.to_string(data);
            let position_cm = [
                actor.position[0] as f64,
                actor.position[1] as f64,
                actor.position[2] as f64,
            ];
            if !finite_vec3(position_cm) {
                return Err(RegionalError::source_data_invalid(Some(request_id.to_string()), Some(&id)));
            }
            let position_m = [position_cm[0] / 100.0, position_cm[1] / 100.0, position_cm[2] / 100.0];
            let quat_src = [
                actor.rotation[0] as f64,
                actor.rotation[1] as f64,
                actor.rotation[2] as f64,
                actor.rotation[3] as f64,
            ];
            let quaternion = quaternion_is_known(quat_src).then_some(quat_src);
            let scale_src = [
                actor.scale[0] as f64,
                actor.scale[1] as f64,
                actor.scale[2] as f64,
            ];
            let scale = scale_is_known(scale_src).then_some(scale_src);
            let object = scan.parse_object((li, oi));
            let beam_length =
                object.as_ref().and_then(|o| beam_length_cm(&type_path, &o.properties, data));
            let pole_height = object
                .as_ref()
                .and_then(|o| read_pole_height_cm(&type_path, &o.properties, data));
            let volume = classify_volume(&type_path, beam_length, pole_height);
            let top_transform = object
                .as_ref()
                .and_then(|o| read_top_transform(&type_path, &o.properties, data));
            let height_m = object.as_ref().and_then(|o| {
                read_ladder_height(&type_path, &o.properties, data)
                    .or_else(|| read_passthrough_thickness_m(&type_path, &o.properties, data))
            });
            let path = if is_path_capable(&type_path) {
                match object.as_ref() {
                    Some(object) => read_path_geom(
                        object,
                        data,
                        &type_path,
                        position_m,
                        quaternion,
                        scale,
                    ),
                    None => PathGeom::Unavailable,
                }
            } else {
                PathGeom::NotPath
            };
            visit(SourceRecord {
                id,
                type_path,
                source_kind: SourceKind::Actor,
                position_m,
                quaternion,
                scale,
                volume,
                path,
                top_transform,
                height_m,
            })?;
        }
    }
    if let Some(subsystem) = scan.lightweight_subsystem_object() {
        if let ActorSpecific::Lightweight { items, .. } = &subsystem.actor_specific {
            for group in items {
                let type_path = group.type_path.to_string(data);
                if !is_regional_class(&type_path) {
                    continue;
                }
                for (idx, instance) in group.instances.iter().enumerate() {
                    let id = format!("LightweightBuildable:{type_path}:{idx}");
                    if !finite_vec3(instance.position) {
                        return Err(RegionalError::source_data_invalid(
                            Some(request_id.to_string()),
                            Some(&id),
                        ));
                    }
                    let position_m = [
                        instance.position[0] / 100.0,
                        instance.position[1] / 100.0,
                        instance.position[2] / 100.0,
                    ];
                    let quaternion =
                        quaternion_is_known(instance.rotation).then_some(instance.rotation);
                    let scale = read_lightweight_scale(data, instance.record_off, instance.record_len);
                    let beam_length = instance
                        .data_property
                        .as_ref()
                        .and_then(|pl| beam_length_cm(&type_path, pl, data));
                    let pole_height = instance
                        .data_property
                        .as_ref()
                        .and_then(|pl| read_pole_height_cm(&type_path, pl, data));
                    let volume = classify_volume(&type_path, beam_length, pole_height);
                    let top_transform = instance
                        .data_property
                        .as_ref()
                        .and_then(|pl| read_top_transform(&type_path, pl, data));
                    let height_m = instance.data_property.as_ref().and_then(|pl| {
                        read_ladder_height(&type_path, pl, data)
                            .or_else(|| read_passthrough_thickness_m(&type_path, pl, data))
                    });
                    // Path-capable lightweights must attempt the same centroid
                    // read as actors. Missing TypeSpecificData / samples →
                    // Unavailable (path row + marker), never forced NotPath.
                    let empty_props = PropList::default();
                    let path = if is_path_capable(&type_path) {
                        let pl = instance.data_property.as_ref().unwrap_or(&empty_props);
                        read_path_geom_from_props(
                            pl,
                            data,
                            &type_path,
                            position_m,
                            quaternion,
                            scale,
                        )
                    } else {
                        PathGeom::NotPath
                    };
                    visit(SourceRecord {
                        id,
                        type_path: type_path.clone(),
                        source_kind: SourceKind::Lightweight,
                        position_m,
                        quaternion,
                        scale,
                        volume,
                        path,
                        top_transform,
                        height_m,
                    })?;
                }
            }
        }
    }
    Ok(())
}

fn read_path_geom(
    object: &Object,
    data: &[u8],
    type_path: &str,
    position_m: [f64; 3],
    quaternion: Option<[f64; 4]>,
    scale: Option<[f64; 3]>,
) -> PathGeom {
    read_path_geom_from_props(
        &object.properties,
        data,
        type_path,
        position_m,
        quaternion,
        scale,
    )
}

/// Read path geometry from a property list (actor props or lightweight
/// `data_property`). Missing / short samples → [`PathGeom::Unavailable`].
pub fn read_path_geom_from_props(
    props: &PropList,
    data: &[u8],
    type_path: &str,
    position_m: [f64; 3],
    quaternion: Option<[f64; 4]>,
    scale: Option<[f64; 3]>,
) -> PathGeom {
    if POWER_LINES.contains(&type_path) {
        return read_cable_path_from_props(props, data);
    }
    let Some(quat) = quaternion.and_then(normalize_quat) else {
        return PathGeom::Unavailable;
    };
    let Some(scale) = scale else {
        return PathGeom::Unavailable;
    };
    let prop: &[u8] = if VEHICLE_PATH_SEGMENTS.contains(&type_path) {
        b"mSplinePoints"
    } else {
        b"mSplineData"
    };
    let Some(PropertyValue::Array(ArrayValue::Structs(points))) = find_prop(props, data, prop) else {
        return PathGeom::Unavailable;
    };
    let mut chains: Vec<Vec<PathVertex>> = Vec::new();
    let mut current: Vec<PathVertex> = Vec::new();
    for point in points {
        match vector_prop(point, data, b"Location") {
            Some(location_cm) if finite_vec3(location_cm) => {
                let local_m = [location_cm[0] / 100.0, location_cm[1] / 100.0, location_cm[2] / 100.0];
                let world_m = transform_point(position_m, quat, scale, local_m);
                if !finite_vec3(world_m) {
                    if !current.is_empty() {
                        chains.push(std::mem::take(&mut current));
                    }
                    continue;
                }
                let arrive = vector_prop(point, data, b"ArriveTangent")
                    .filter(|t| finite_vec3(*t))
                    .map(|t| transform_tangent(quat, scale, t));
                let leave = vector_prop(point, data, b"LeaveTangent")
                    .filter(|t| finite_vec3(*t))
                    .map(|t| transform_tangent(quat, scale, t));
                current.push(PathVertex {
                    world_m,
                    arrive_m: arrive,
                    leave_m: leave,
                });
            }
            _ => {
                if !current.is_empty() {
                    chains.push(std::mem::take(&mut current));
                }
            }
        }
    }
    if !current.is_empty() {
        chains.push(current);
    }
    chains.retain(|c| c.len() >= 2);
    if chains.is_empty() {
        PathGeom::Unavailable
    } else {
        PathGeom::Linear(chains)
    }
}

fn read_cable_path_from_props(props: &PropList, data: &[u8]) -> PathGeom {
    let chains: Vec<_> = props::wire_pairs(props, data)
        .map(|pair| {
            pair.into_iter()
                .map(|cm| PathVertex {
                    world_m: cm.map(|v| v / 100.0),
                    arrive_m: None,
                    leave_m: None,
                })
                .collect()
        })
        .collect();
    if chains.is_empty() {
        PathGeom::Unavailable
    } else {
        PathGeom::Linear(chains)
    }
}

pub fn json_number(x: f64) -> Value {
    if x.is_finite() && x.fract() == 0.0 && x >= i64::MIN as f64 && x <= i64::MAX as f64 {
        json!(x as i64)
    } else {
        json!(x)
    }
}

#[cfg(test)]
mod clearance_transform_tests {
    use super::*;

    #[test]
    fn clearance_applies_translation_rotation_and_scale() {
        // Industrial Storage Container: [-250,-550,-400]..[250,550,400] + Z=+400 cm
        let mk2 = json!([{
            "min": { "x": -250.0, "y": -550.0, "z": -400.0 },
            "max": { "x": 250.0, "y": 550.0, "z": 400.0 },
            "translation": { "x": 0.0, "y": 0.0, "z": 400.0 }
        }]);
        let (off, ext) = clearance_array_union_m(&mk2).unwrap();
        assert!((off[0] - 0.0).abs() < 1e-9);
        assert!((off[1] - 0.0).abs() < 1e-9);
        assert!((off[2] - 4.0).abs() < 1e-9);
        assert!((ext[0] - 5.0).abs() < 1e-9);
        assert!((ext[1] - 11.0).abs() < 1e-9);
        assert!((ext[2] - 8.0).abs() < 1e-9);

        // Rotation (+90° about Z) followed by translation: scale -> rotate -> translate.
        // Local X=[0,200], Y=[-50,50], Z=[0,100] -> rotated X=[-50,50], Y=[0,200], Z=[0,100]
        // + translation (100, 300, 50) -> X=[50,150], Y=[300,500], Z=[50,150].
        let s = std::f64::consts::FRAC_1_SQRT_2;
        let rot_trans = json!([{
            "min": { "x": 0.0, "y": -50.0, "z": 0.0 },
            "max": { "x": 200.0, "y": 50.0, "z": 100.0 },
            "rotation": { "x": 0.0, "y": 0.0, "z": s, "w": s },
            "translation": { "x": 100.0, "y": 300.0, "z": 50.0 }
        }]);
        let (off, ext) = clearance_array_union_m(&rot_trans).unwrap();
        assert!((off[0] - 1.0).abs() < 1e-9);
        assert!((off[1] - 4.0).abs() < 1e-9);
        assert!((off[2] - 1.0).abs() < 1e-9);
        assert!((ext[0] - 1.0).abs() < 1e-9);
        assert!((ext[1] - 2.0).abs() < 1e-9);
        assert!((ext[2] - 1.0).abs() < 1e-9);

        // Zero-Z scale on a secondary box (e.g. Build_MinerMk2_C box 3) flattens it at Z=1750 cm.
        let with_zero_scale = json!([
            {
                "min": { "x": -300.0, "y": -700.0, "z": 0.0 },
                "max": { "x": 300.0, "y": 300.0, "z": 1350.0 },
                "translation": { "x": 0.0, "y": 200.0, "z": 400.0 }
            },
            {
                "min": { "x": -30.0, "y": -30.0, "z": 0.0 },
                "max": { "x": 30.0, "y": 30.0, "z": 100.0 },
                "scale": { "x": 1.0, "y": 1.0, "z": 0.0 },
                "translation": { "x": 135.0, "y": 24.0, "z": 1750.0 }
            }
        ]);
        let (off, ext) = clearance_array_union_m(&with_zero_scale).unwrap();
        // Union Z is [400, 1750] cm -> extent 13.5 m, offset 10.75 m.
        assert!((ext[2] - 13.5).abs() < 1e-9);
        assert!((off[2] - 10.75).abs() < 1e-9);
    }

    #[test]
    fn beam_length_reads_beamlength_then_actor_mlength_for_adaptive_beams() {
        use crate::reader::StrRef;

        fn float_prop(data: &mut Vec<u8>, name: &str, value: f32) -> Property {
            let off = data.len();
            data.extend_from_slice(name.as_bytes());
            Property {
                name: StrRef {
                    off,
                    len: name.len() as u32,
                    wide: false,
                },
                value: PropertyValue::Float(value),
                meta: Vec::new(),
            }
        }
        let beam_tp = "/Game/FactoryGame/Buildable/Build_Beam.Build_Beam_C";
        let other_tp = "/Game/FactoryGame/Buildable/Factory/StorageContainerMk1/Build_StorageContainerMk1.Build_StorageContainerMk1_C";

        // Actor beams carry only mLength (cm): adaptive classes read it.
        let mut data = Vec::new();
        let pl = PropList {
            props: vec![float_prop(&mut data, "mLength", 1131.37)],
        };
        assert_eq!(beam_length_cm(beam_tp, &pl, &data), Some(1131.37f32 as f64));
        // Non-adaptive classes never misread an unrelated mLength.
        assert_eq!(beam_length_cm(other_tp, &pl, &data), None);

        // BeamLength (lightweight data) wins when both are present.
        let mut data = Vec::new();
        let pl = PropList {
            props: vec![
                float_prop(&mut data, "BeamLength", 800.0),
                float_prop(&mut data, "mLength", 1131.37),
            ],
        };
        assert_eq!(beam_length_cm(beam_tp, &pl, &data), Some(800.0));

        // Neither property: no length (class-reserve path downstream).
        let pl = PropList { props: vec![] };
        assert_eq!(beam_length_cm(beam_tp, &pl, &[]), None);
    }
}
