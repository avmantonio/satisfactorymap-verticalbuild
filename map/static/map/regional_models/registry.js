// One geometry module per buildable. Class assignment is exact and explicit.
import { make as smelter } from './smelter.js';
import { make as constructor } from './constructor.js';
import { make as storage } from './storage.js';
import { make as refinery } from './refinery.js';
import { make as manufacturer } from './manufacturer.js';
import { make as pump } from './pump.js';
import { make as merger } from './merger.js';
import { make as splitter } from './splitter.js';
import { make as assembler } from './assembler.js';
import { make as foundry } from './foundry.js';
import { make as blender } from './blender.js';
import { make as oil } from './oil.js';
import { make as water } from './water.js';
import { make as miner } from './miner.js';
import { make as packager } from './packager.js';
import { make as buffer } from './buffer.js';
import { make as pipeCross } from './pipeCross.js';
import { make as makeFoundation } from './foundation.js';
import { make as wall } from './wall.js';
import { make as window } from './window.js';
import {
  makeWalkwayStraight, makeWalkwayCorner, makeWalkwayRamp,
  makeCatwalkStraight, makeCatwalkCrossing, makeCatwalkStairs,
  makeWalkwayCrossing, makeWalkwayT,
  makeCatwalkCorner, makeCatwalkT, makeCatwalkRamp,
} from './walkways.js';
import {
  makeRoofFlat, makeRoof1, makeRoof2, makeRoof4,
  makeRoofFlatMetal, makeRoofMetal1, makeRoofMetal2, makeRoofMetal4,
  makeRoofFlatTar, makeRoofTar1, makeRoofTar2, makeRoofTar4,
  makeRoofFlatWindow, makeRoofWindow1, makeRoofWindow2, makeRoofWindow4,
  makeRoofInner1, makeRoofInner2, makeRoofInner4,
  makeRoofOuter1, makeRoofOuter2, makeRoofOuter4,
  makeRoofWindowInner1, makeRoofWindowInner2, makeRoofWindowInner4,
  makeRoofWindowOuter1, makeRoofWindowOuter2, makeRoofWindowOuter4,
} from './roofs.js';
import {
  makeRamp, makeRampDouble, makeRampCornerDown, makeRampCornerUp,
  makeRampInverted, makeRampInvertedCornerDown, makeRampInvertedCornerUp,
  makeRampStair,
} from './ramps.js';
import {
  makeQuarterStraight, makeQuarterInvertedStraight,
  makeQuarterInner, makeQuarterOuter,
  makeQuarterInnerInverted, makeQuarterOuterInverted,
  makeQuarterExtensionInner, makeQuarterExtensionOuter, makeHalfFoundation,
} from './quarterPipes.js';
import {
  makeStraightWall, makeTiltedPanel, makeTiltedCorner, makeTiltedConcave,
  makeRampWall, makeRampWallInverted,
} from './walls.js';
import { makeRollup, makeCenterDoor, makeSideDoor, makeGateHole, makeAutomatedGate } from './doors.js';
import {
  makeFrameFoundation, makeFrameGlassFoundation, makeFrameWall,
  makeFrameRamp, makeFrameRampInverted, makeFrameFloor,
} from './frames.js';
import { make as modernRailing } from './modernRailing.js';
import { make as roadBarrier } from './roadBarrier.js';
import {
  makePillarBigMetal, makePillarBigConcrete, makePillarBigFrame,
  makePillarSmallMetal, makePillarSmallConcrete, makePillarSmallFrame,
  makePillarSupportBig, makePillarSupportSmall,
} from './pillars.js';
import {
  makeBeamMetal, makeBeamPainted, makeBeamH, makeBeamShelf, makeBeamCross,
  makeBeamConcreteRound, makeBeamSupport, makeBeamConnector,
  makeBeamConnectorDouble,
  makeBeamBraided, makeBeamBraidedCluster,
  BEAM_MIN_LENGTH_M,
} from './beams.js';
import { makePowerPoleMk1, makePowerPoleMk2, makePowerPoleMk3 } from './powerPoles.js';
import {
  makeConveyorWallMount, makeConveyorLiftFloorHole, makeHypertubeFloorHole,
  makeHypertubeWallHole, makeHypertubeWallSupport, makeHypertubeSupport,
} from './logisticsBatch.js';
import {
  makeConveyorCeilingMount, makeConveyorWallHole,
  makePipelinePumpMk2, makeDronePort, makeTruckStation,
  makeHypertubeStackableSupport,
} from './logisticsBatch2.js';
import {
  makeConveyorMonitor, makePipelineJunctionT, makeHypertubeJunction,
  makeHypertubeBranch, makeRailroadBlockSignal, makeRailroadPathSignal,
} from './logisticsBatch3.js';
import {
  makePipelineValve, makePipelineWallHole, makePipelineFloorHole,
  makePipelineStackableSupport, makeConveyorStackablePole,
  makePipelineSupport, makeConveyorPole, makePipelineWallSupport,
} from './pipeSupport.js';
import { make as makeLift } from './lift.js';
import { make as makeLadder, primitiveCount as ladderPrimitiveCount } from './ladder.js';
import { makeGeothermalGenerator, makeCoalGenerator } from './newPower.js';
import { makeFuelGenerator, makeFreightPlatform } from './powerRail.js';
import {
  makeSignSmall, makeSignSmallWide, makeSignSmallVeryWide,
  makeSignSquareTiny, makeSignSquareSmall, makeSignSquare,
  makeSignMedium, makeSignPortrait, makeSignLarge, makeSignHuge,
  makeSignPoleSmall, makeSignPoleMedium, makeSignPolePortrait,
  makeSignPoleLarge, makeSignPoleHuge,
  makeCeilingLight, makeStreetLight, makeFloodlightWall,
  makeFloodlightPole, makeLightsControlPanel, makePowerStorageMk1,
  makePowerPoleWall, makePowerPoleWallDouble,
  makePowerPoleWallMk2, makePowerPoleWallDoubleMk2,
  makePowerPoleWallMk3, makePowerPoleWallDoubleMk3,
} from './facility.js';
import {
  makeWindowSingle, makeWindowFrame, makeWindowPanel, makeWindowReinforced,
  makeWindowAngled, makeWindowHex, makeWindowHoneycomb, makeWindowTriple,
  makeConveyorWall, makeIndustrialRailing,
  makeBarrierLow, makeBarrierHigh, makeChainLinkFence, makeTarpFence,
} from './wallDetail.js';
import {
  makePersonalStorage, makePersonalStorageMedical, makePersonalStorageHazard,
  makePersonalStorageHub, makePersonalStorageBlueprint, makeIndustrialFluidBuffer,
} from './storageExpansion.js';
import {
  makeCraftingBench, makeCraftingBenchHub, makeEquipmentWorkshop,
  makeBiomassBurner, makeBiomassBurnerLegacy, makeBiomassBurnerHub,
} from './workshopExpansion.js';
import {
  makeBlueprintDesignerMk1, makeBlueprintDesignerMk2, makeBlueprintDesignerMk3,
} from './blueprintExpansion.js';
import { makeMam, makeAwesomeShop } from './researchExpansion.js';
import {
  makeEmptyPlatform, makeEmptyPlatformCatwalk, makeRadarTower,
} from './railRadarExpansion.js';
import {
  makePowerTower, makePowerTowerPlatform, makePowerSwitch, makePriorityPowerSwitch,
  makeModernRailingRamp, makeIndustrialRailingRamp, makeSideStairsLeft, makeSideStairsRight,
  makeJumpPad, makeLandingPad,
} from './accessExpansion.js';
import { make as makeRailway, RAILWAY_CLASSES } from './railway.js';
import { make as makeRailroadSwitchControl } from './railroadSwitchControl.js';
import {
  makePriorityMerger, makeMergerLift, makePriorityMergerLift, makeSplitterLift,
  makeSmartSplitter, makeProgrammableSplitter, makeSmartSplitterLift,
  makeProgrammableSplitterLift, makeStorageContainerMk2, makeMinerMk2, makeMinerMk3,
  makeAwesomeSink, makeTrainStation, makeNuclearPowerPlant, makeDimensionalDepotUploader,
  makeResourceWellExtractor, makeResourceWellPressurizer, makeParticleAccelerator,
  makeConverter, makeQuantumEncoder, makeMainPortal, makeSatellitePortal,
  makeAlienPowerAugmenter, makeFluidFreightPlatform, makeLookoutTower, makeTheHub,
  makeHubTerminal, makeFluidTruckStation,
} from './visorInventory.js';

export const MODEL_MATERIALS = Object.freeze({
  frame:'#49565c', dark:'#17242b', trim:'#9ca9aa', smelter:'#c9844b',
  constructor:'#d4bd6c', logistics:'#6e9d9a',
  steel:'#424d50', black:'#161e20', rib:'#748381', silver:'#a6aea3',
  orange:'#d77238', amber:'#d59b49', pale:'#d5b67b', teal:'#5c837d',
  concrete:'#888d80', edge:'#4b5554', glass:'#91bbc1',
  signalGreen:'#77d653', scanRed:'#e33d32',
  barrierWhite:'#d8d9d2', hazardYellow:'#e8b321',
  signScreen:'#1d2126', lampWhite:'#efe6cf',
  bufferBlue:'#3f74b5', statusBlue:'#57a7f2',
  // v36 catalogue keys (2026-12-15). catwalkGrid is the standalone flat
  // colour for untextured parts (train-platform strip); walkway grid
  // surfaces carry the 'catwalk-grid' texture since 2026-12-18.
  towerDeck:'#414c50', ficsitOrange:'#e28a32', portalDark:'#283234',
  frameDark:'#59605e', catwalkGrid:'#c3c8c5',
  // accessExpansion keys (2026-12-15), v36 catalogue colours.
  stairPanel:'#91a9af', jellyPaint:'#26a94e', jellySurface:'#54dd70',
});

const FOUNDATION_MODELS = [
  { suffix:'ficsit', surface:'ficsit', byHeight:{
    1:['Build_Foundation_8x1_01_C'],
    2:['Build_Foundation_8x2_01_C'],
    4:['Build_Foundation_8x4_01_C'],
  } },
  { suffix:'asphalt', surface:'dark', byHeight:{
    1:['Build_Foundation_Asphalt_8x1_C'],
    2:['Build_Foundation_Asphalt_8x2_C'],
    4:['Build_Foundation_Asphalt_8x4_C'],
  } },
  { suffix:'polished', surface:'silver', byHeight:{
    1:['Build_Foundation_ConcretePolished_8x1_C'],
    2:['Build_Foundation_ConcretePolished_8x2_2_C'],
    4:['Build_Foundation_ConcretePolished_8x4_C'],
  } },
  { suffix:'concrete', surface:'concrete', byHeight:{
    1:['Build_Foundation_Concrete_8x1_C'],
    2:['Build_Foundation_Concrete_8x2_C'],
    4:['Build_Foundation_Concrete_8x4_C'],
  } },
  { suffix:'metal', surface:'steel', byHeight:{
    1:['Build_Foundation_Metal_8x1_C'],
    2:['Build_Foundation_Metal_8x2_C'],
    4:['Build_Foundation_Metal_8x4_C'],
  } },
];

const FOUNDATION_DEFINITIONS = FOUNDATION_MODELS.flatMap((finish) => [1, 2, 4].map((heightM) => ({
  id:'foundation-'+finish.suffix+'-'+heightM+'m',
  make:(parts) => makeFoundation(parts, heightM, finish.surface),
  // Studies start at the underside. Saved foundations pivot at mid-height.
  anchorM:[0,0,-heightM/2],
  sizeKind:'named-box',
  classes:finish.byHeight[heightM],
})));

// 2026-11-30 pack (verticalbuild-visor3d-espesor-paredes-2026-11-30.zip).
// Same wedge/sheet per shape; finish recolours it. All classes verified
// against buildings.json; phantom pack stems and the provisional
// rampDiagonal shape are excluded. sizeKind follows classify_volume:
// ramps/quarters/half/frame roofs have Width+Depth+Height so named-box,
// walls/doors/flat+corner roofs are clearance-only.
const RAMP_FIGURES = [
  {
    id:'ramp', make:makeRamp, suffix:'ramp', finishes:[
      { suffix:'ficsit', key:'steel', byHeight:{
        1:['Build_Ramp_8x1_01_C'], 2:['Build_Ramp_8x2_01_C'], 4:['Build_Ramp_8x4_01_C'] } },
      { suffix:'asphalt', key:'dark', byHeight:{
        1:['Build_Ramp_Asphalt_8x1_C'], 2:['Build_Ramp_Asphalt_8x2_C'], 4:['Build_Ramp_Asphalt_8x4_C'] } },
      { suffix:'concrete', key:'concrete', byHeight:{
        1:['Build_Ramp_Concrete_8x1_C'], 2:['Build_Ramp_Concrete_8x2_C'], 4:['Build_Ramp_Concrete_8x4_C'] } },
      { suffix:'metal', key:'steel', byHeight:{
        1:['Build_Ramp_Metal_8x1_C'], 2:['Build_Ramp_Metal_8x2_C'], 4:['Build_Ramp_Metal_8x4_C'] } },
      { suffix:'polished', key:'silver', byHeight:{
        1:['Build_Ramp_Polished_8x1_C'], 2:['Build_Ramp_Polished_8x2_C'], 4:['Build_Ramp_Polished_8x4_C'] } },
    ],
  },
  {
    id:'ramp-double', make:makeRampDouble, suffix:'ramp-double', finishes:[
      // Pack heights are display heights (2/4/8 m); Height is half of that.
      { suffix:'ficsit', key:'steel', byHeight:{
        2:['Build_RampDouble_8x1_C'], 4:['Build_RampDouble_C'], 8:['Build_Ramp_8x8x8_C'] } },
      { suffix:'asphalt', key:'dark', byHeight:{
        2:['Build_RampDouble_Asphalt_8x1_C'], 4:['Build_RampDouble_Asphalt_8x2_C'], 8:['Build_RampDouble_Asphalt_8x4_C'] } },
      { suffix:'concrete', key:'concrete', byHeight:{
        2:['Build_RampDouble_Concrete_8x1_C'], 4:['Build_RampDouble_Concrete_8x2_C'], 8:['Build_RampDouble_Concrete_8x4_C'] } },
      { suffix:'metal', key:'steel', byHeight:{
        2:['Build_RampDouble_Metal_8x1_C'], 4:['Build_RampDouble_Metal_8x2_C'], 8:['Build_RampDouble_Metal_8x4_C'] } },
      { suffix:'polished', key:'silver', byHeight:{
        2:['Build_RampDouble_Polished_8x1_C'], 4:['Build_RampDouble_Polished_8x2_C'], 8:['Build_RampDouble_Polished_8x4_C'] } },
    ],
  },
  {
    id:'ramp-corner-down', make:makeRampCornerDown, suffix:'ramp-corner-down', finishes:[
      { suffix:'ficsit', key:'steel', byHeight:{
        1:['Build_Ramp_Diagonal_8x1_01_C'], 2:['Build_Ramp_Diagonal_8x2_01_C'], 4:['Build_Ramp_Diagonal_8x4_01_C'] } },
      { suffix:'asphalt', key:'dark', byHeight:{
        1:['Build_Ramp_DownCorner_Asphalt_8x1_C'], 2:['Build_Ramp_DownCorner_Asphalt_8x2_C'], 4:['Build_Ramp_DownCorner_Asphalt_8x4_C'] } },
      { suffix:'concrete', key:'concrete', byHeight:{
        1:['Build_Ramp_DownCorner_Concrete_8x1_C'], 2:['Build_Ramp_DownCorner_Concrete_8x2_C'], 4:['Build_Ramp_DownCorner_Concrete_8x4_C'] } },
      { suffix:'metal', key:'steel', byHeight:{
        1:['Build_Ramp_DownCorner_Metal_8x1_C'], 2:['Build_Ramp_DownCorner_Metal_8x2_C'], 4:['Build_Ramp_DownCorner_Metal_8x4_C'] } },
      { suffix:'polished', key:'silver', byHeight:{
        1:['Build_Ramp_DownCorner_Polished_8x1_C'], 2:['Build_Ramp_DownCorner_Polished_8x2_C'], 4:['Build_Ramp_DownCorner_Polished_8x4_C'] } },
    ],
  },
  {
    id:'ramp-corner-up', make:makeRampCornerUp, suffix:'ramp-corner-up', finishes:[
      { suffix:'ficsit', key:'steel', byHeight:{
        1:['Build_Ramp_Diagonal_8x1_02_C'], 2:['Build_Ramp_Diagonal_8x2_02_C'], 4:['Build_Ramp_Diagonal_8x4_02_C'] } },
      { suffix:'asphalt', key:'dark', byHeight:{
        1:['Build_Ramp_UpCorner_Asphalt_8x1_C'], 2:['Build_Ramp_UpCorner_Asphalt_8x2_C'], 4:['Build_Ramp_UpCorner_Asphalt_8x4_C'] } },
      { suffix:'concrete', key:'concrete', byHeight:{
        1:['Build_Ramp_UpCorner_Concrete_8x1_C'], 2:['Build_Ramp_UpCorner_Concrete_8x2_C'], 4:['Build_Ramp_UpCorner_Concrete_8x4_C'] } },
      { suffix:'metal', key:'steel', byHeight:{
        1:['Build_Ramp_UpCorner_Metal_8x1_C'], 2:['Build_Ramp_UpCorner_Metal_8x2_C'], 4:['Build_Ramp_UpCorner_Metal_8x4_C'] } },
      { suffix:'polished', key:'silver', byHeight:{
        1:['Build_Ramp_UpCorner_Polished_8x1_C'], 2:['Build_Ramp_UpCorner_Polished_8x2_C'], 4:['Build_Ramp_UpCorner_Polished_8x4_C'] } },
    ],
  },
  {
    id:'ramp-inverted', make:makeRampInverted, suffix:'ramp-inverted', finishes:[
      { suffix:'ficsit', key:'steel', byHeight:{
        1:['Build_RampInverted_8x1_C'], 2:['Build_RampInverted_8x2_01_C'], 4:['Build_Ramp_8x4_Inverted_01_C'] } },
      { suffix:'asphalt', key:'dark', byHeight:{
        1:['Build_InvertedRamp_Asphalt_8x1_C'], 2:['Build_InvertedRamp_Asphalt_8x2_C'], 4:['Build_InvertedRamp_Asphalt_8x4_C'] } },
      { suffix:'concrete', key:'concrete', byHeight:{
        1:['Build_InvertedRamp_Concrete_8x1_C'], 2:['Build_InvertedRamp_Concrete_8x2_C'], 4:['Build_InvertedRamp_Concrete_8x4_C'] } },
      { suffix:'metal', key:'steel', byHeight:{
        1:['Build_InvertedRamp_Metal_8x1_C'], 2:['Build_InvertedRamp_Metal_8x2_C'], 4:['Build_InvertedRamp_Metal_8x4_C'] } },
      { suffix:'polished', key:'silver', byHeight:{
        1:['Build_InvertedRamp_Polished_8x1_C'], 2:['Build_InvertedRamp_Polished_8x2_C'], 4:['Build_InvertedRamp_Polished_8x4_C'] } },
    ],
  },
  {
    id:'ramp-inverted-down', make:makeRampInvertedCornerDown, suffix:'ramp-inverted-down', finishes:[
      { suffix:'ficsit', key:'steel', byHeight:{
        1:['Build_RampInverted_8x1_Corner_02_C'], 2:['Build_RampInverted_8x2_Corner_02_C'], 4:['Build_RampInverted_8x4_Corner_02_C'] } },
      { suffix:'asphalt', key:'dark', byHeight:{
        1:['Build_InvertedRamp_DCorner_Asphalt_8x1_C'], 2:['Build_InvertedRamp_DCorner_Asphalt_8x2_C'], 4:['Build_InvertedRamp_DCorner_Asphalt_8x4_C'] } },
      { suffix:'concrete', key:'concrete', byHeight:{
        1:['Build_InvertedRamp_DCorner_Concrete_8x1_C'], 2:['Build_InvertedRamp_DCorner_Concrete_8x2_C'], 4:['Build_InvertedRamp_DCorner_Concrete_8x4_C'] } },
      { suffix:'metal', key:'steel', byHeight:{
        1:['Build_InvertedRamp_DCorner_Metal_8x1_C'], 2:['Build_InvertedRamp_DCorner_Metal_8x2_C'], 4:['Build_InvertedRamp_DCorner_Metal_8x4_C'] } },
      { suffix:'polished', key:'silver', byHeight:{
        1:['Build_InvertedRamp_DCorner_Polished_8x1_C'], 2:['Build_InvertedRamp_DCorner_Polished_8x2_C'], 4:['Build_InvertedRamp_DCorner_Polished_8x4_C'] } },
    ],
  },
  {
    id:'ramp-inverted-up', make:makeRampInvertedCornerUp, suffix:'ramp-inverted-up', finishes:[
      { suffix:'ficsit', key:'steel', byHeight:{
        1:['Build_RampInverted_8x1_Corner_01_C'], 2:['Build_RampInverted_8x2_Corner_01_C'], 4:['Build_RampInverted_8x4_Corner_01_C'] } },
      { suffix:'asphalt', key:'dark', byHeight:{
        1:['Build_InvertedRamp_UCorner_Asphalt_8x1_C'], 2:['Build_InvertedRamp_UCorner_Asphalt_8x2_C'], 4:['Build_InvertedRamp_UCorner_Asphalt_8x4_C'] } },
      { suffix:'concrete', key:'concrete', byHeight:{
        1:['Build_InvertedRamp_UCorner_Concrete_8x1_C'], 2:['Build_InvertedRamp_UCorner_Concrete_8x2_C'], 4:['Build_InvertedRamp_UCorner_Concrete_8x4_C'] } },
      { suffix:'metal', key:'steel', byHeight:{
        1:['Build_InvertedRamp_UCorner_Metal_8x1_C'], 2:['Build_InvertedRamp_UCorner_Metal_8x2_C'], 4:['Build_InvertedRamp_UCorner_Metal_8x4_C'] } },
      { suffix:'polished', key:'silver', byHeight:{
        1:['Build_InvertedRamp_UCorner_Polished_8x1_C'], 2:['Build_InvertedRamp_UCorner_Polished_8x2_C'], 4:['Build_InvertedRamp_UCorner_Polished_8x4_C'] } },
    ],
  },
  {
    id:'ramp-stair', make:makeRampStair, suffix:'ramp-stair', finishes:[
      { suffix:'asphalt', key:'dark', byHeight:{
        1:['Build_Stair_Asphalt_8x1_C'], 2:['Build_Stair_Asphalt_8x2_C'], 4:['Build_Stair_Asphalt_8x4_C'] } },
      { suffix:'concrete', key:'concrete', byHeight:{
        1:['Build_Stair_Concrete_8x1_C'], 2:['Build_Stair_Concrete_8x2_C'], 4:['Build_Stair_Concrete_8x4_C'] } },
      { suffix:'ficsit', key:'steel', byHeight:{
        1:['Build_Stair_FicsitSet_8x1_01_C'], 2:['Build_Stair_FicsitSet_8x2_01_C'], 4:['Build_Stair_FicsitSet_8x4_01_C'] } },
      { suffix:'gripmetal', key:'rib', byHeight:{
        1:['Build_Stair_GripMetal_8x1_C'], 2:['Build_Stair_GripMetal_8x2_C'], 4:['Build_Stair_GripMetal_8x4_C'] } },
      { suffix:'polished', key:'silver', byHeight:{
        1:['Build_Stair_PolishedConcrete_8x1_C'], 2:['Build_Stair_PolishedConcrete_8x2_C'], 4:['Build_Stair_PolishedConcrete_8x4_C'] } },
    ],
  },
];

const RAMP_DEFINITIONS = RAMP_FIGURES.flatMap((figure) => figure.finishes.flatMap((finish) =>
  Object.keys(finish.byHeight).map((height) => ({
    id: figure.id + '-' + finish.suffix + '-' + height + 'm',
    make:(parts) => figure.make(parts, Number(height), finish.key, finish.suffix),
    // Saved foundation-family pieces pivot at mid-height, like foundations.
    anchorM:[0,0,-Number(height) / 2],
    sizeKind:'named-box',
    classes:finish.byHeight[height],
  }))));

const QUARTER_DEFINITIONS = [
  { id:'quarter-straight-ficsit', make:(p) => makeQuarterStraight(p, 'steel', 'ficsit'), sizeKind:'named-box', classes:['Build_QuarterPipe_C'] },
  { id:'quarter-straight-asphalt', make:(p) => makeQuarterStraight(p, 'dark', 'asphalt'), sizeKind:'named-box', classes:['Build_QuarterPipe_Asphalt_8x4_C'] },
  { id:'quarter-straight-concretepolished', make:(p) => makeQuarterStraight(p, 'silver', 'polished'), sizeKind:'named-box', classes:['Build_QuarterPipe_ConcretePolished_8x4_C'] },
  { id:'quarter-straight-concrete', make:(p) => makeQuarterStraight(p, 'concrete', 'concrete'), sizeKind:'named-box', classes:['Build_QuarterPipe_Concrete_8x4_C'] },
  { id:'quarter-straight-grip', make:(p) => makeQuarterStraight(p, 'rib', 'grip'), sizeKind:'named-box', classes:['Build_QuarterPipe_Grip_8x4_C'] },
  { id:'quarter-inverted-ficsit', make:(p) => makeQuarterInvertedStraight(p, 'steel', 'ficsit'), sizeKind:'named-box', classes:['Build_QuarterPipe_02_C'] },
  { id:'quarter-inverted-asphalt', make:(p) => makeQuarterInvertedStraight(p, 'dark', 'asphalt'), sizeKind:'named-box', classes:['Build_DownQuarterPipe_Asphalt_8x4_C'] },
  { id:'quarter-inverted-concretepolished', make:(p) => makeQuarterInvertedStraight(p, 'silver', 'polished'), sizeKind:'named-box', classes:['Build_DownQuarterPipe_ConcretePolished_8x4_C'] },
  { id:'quarter-inverted-concrete', make:(p) => makeQuarterInvertedStraight(p, 'concrete', 'concrete'), sizeKind:'named-box', classes:['Build_DownQuarterPipe_Concrete_8x4_C'] },
  { id:'quarter-inverted-grip', make:(p) => makeQuarterInvertedStraight(p, 'rib', 'grip'), sizeKind:'named-box', classes:['Build_DownQuarterPipe_Grip_8x4_C'] },
  { id:'quarter-inner-ficsit', make:(p) => makeQuarterInner(p, 'steel', 'ficsit'), sizeKind:'named-box', classes:['Build_QuarterPipeCorner_01_C'] },
  { id:'quarter-inner-asphalt', make:(p) => makeQuarterInner(p, 'dark', 'asphalt'), sizeKind:'named-box', classes:['Build_QuarterPipeInCorner_Asphalt_8x4_C'] },
  { id:'quarter-inner-concretepolished', make:(p) => makeQuarterInner(p, 'silver', 'polished'), sizeKind:'named-box', classes:['Build_QuarterPipeInCorner_ConcretePolished_8x4_C'] },
  { id:'quarter-inner-concrete', make:(p) => makeQuarterInner(p, 'concrete', 'concrete'), sizeKind:'named-box', classes:['Build_QuarterPipeInCorner_Concrete_8x4_C'] },
  { id:'quarter-inner-grip', make:(p) => makeQuarterInner(p, 'rib', 'grip'), sizeKind:'named-box', classes:['Build_QuarterPipeInCorner_Grip_8x4_C'] },
  { id:'quarter-outer-ficsit', make:(p) => makeQuarterOuter(p, 'steel', 'ficsit'), sizeKind:'named-box', classes:['Build_QuarterPipeCorner_03_C'] },
  { id:'quarter-outer-asphalt', make:(p) => makeQuarterOuter(p, 'dark', 'asphalt'), sizeKind:'named-box', classes:['Build_QuarterPipeOutCorner_Asphalt_8x4_C'] },
  { id:'quarter-outer-concretepolished', make:(p) => makeQuarterOuter(p, 'silver', 'polished'), sizeKind:'named-box', classes:['Build_QuarterPipeOutCorner_ConcretePolished_8x4_C'] },
  { id:'quarter-outer-concrete', make:(p) => makeQuarterOuter(p, 'concrete', 'concrete'), sizeKind:'named-box', classes:['Build_QuarterPipeOutCorner_Concrete_8x4_C'] },
  { id:'quarter-outer-grip', make:(p) => makeQuarterOuter(p, 'rib', 'grip'), sizeKind:'named-box', classes:['Build_QuarterPipeOutCorner_Grip_8x4_C'] },
  { id:'quarter-inner-inverted-ficsit', make:(p) => makeQuarterInnerInverted(p, 'steel', 'ficsit'), sizeKind:'named-box', classes:['Build_QuarterPipeCorner_02_C'] },
  { id:'quarter-inner-inverted-asphalt', make:(p) => makeQuarterInnerInverted(p, 'dark', 'asphalt'), sizeKind:'named-box', classes:['Build_DownQuarterPipeInCorner_Asphalt_8x4_C'] },
  { id:'quarter-inner-inverted-concretepolished', make:(p) => makeQuarterInnerInverted(p, 'silver', 'polished'), sizeKind:'named-box', classes:['Build_DownQuarterPipeInCorner_ConcretePolished_8x4_C'] },
  { id:'quarter-inner-inverted-concrete', make:(p) => makeQuarterInnerInverted(p, 'concrete', 'concrete'), sizeKind:'named-box', classes:['Build_DownQuarterPipeInCorner_Concrete_8x4_C'] },
  { id:'quarter-inner-inverted-grip', make:(p) => makeQuarterInnerInverted(p, 'rib', 'grip'), sizeKind:'named-box', classes:['Build_DownQuarterPipeInCorner_Grip_8x4_C'] },
  { id:'quarter-outer-inverted-ficsit', make:(p) => makeQuarterOuterInverted(p, 'steel', 'ficsit'), sizeKind:'named-box', classes:['Build_QuarterPipeCorner_04_C'] },
  { id:'quarter-outer-inverted-asphalt', make:(p) => makeQuarterOuterInverted(p, 'dark', 'asphalt'), sizeKind:'named-box', classes:['Build_DownQuarterPipeOutCorner_Asphalt_8x4_C'] },
  { id:'quarter-outer-inverted-concretepolished', make:(p) => makeQuarterOuterInverted(p, 'silver', 'polished'), sizeKind:'named-box', classes:['Build_DownQuarterPipeOutCorner_ConcretePolished_8x4_C'] },
  { id:'quarter-outer-inverted-concrete', make:(p) => makeQuarterOuterInverted(p, 'concrete', 'concrete'), sizeKind:'named-box', classes:['Build_DownQuarterPipeOutCorner_Concrete_8x4_C'] },
  { id:'quarter-outer-inverted-grip', make:(p) => makeQuarterOuterInverted(p, 'rib', 'grip'), sizeKind:'named-box', classes:['Build_DownQuarterPipeOutCorner_Grip_8x4_C'] },
  ...[
    { suffix:'asphalt', key:'dark' }, { suffix:'concrete', key:'concrete' },
    { suffix:'ficsit', key:'steel' }, { suffix:'grip', key:'rib' },
    { suffix:'polished', key:'silver' },
  ].flatMap((finish) => [1, 2, 4].map((h) => ({
    id:'quarter-extension-inner-' + finish.suffix + '-' + h + 'm',
    make:(parts) => makeQuarterExtensionInner(parts, h, finish.key, finish.suffix),
    anchorM:[0,0,-h/2],
    sizeKind:'named-box',
    classes:['Build_QuarterPipeMiddleInCorner_' + (finish.suffix === 'ficsit' ? 'Ficsit' : finish.suffix === 'polished' ? 'PolishedConcrete' : finish.suffix.charAt(0).toUpperCase() + finish.suffix.slice(1)) + '_8x' + h + '_C'],
  }))),
  ...[
    { suffix:'asphalt', key:'dark' }, { suffix:'concrete', key:'concrete' },
    { suffix:'ficsit', key:'steel' }, { suffix:'grip', key:'rib' },
    { suffix:'polished', key:'silver' },
  ].flatMap((finish) => [1, 2, 4].map((h) => ({
    id:'quarter-extension-outer-' + finish.suffix + '-' + h + 'm',
    make:(parts) => makeQuarterExtensionOuter(parts, h, finish.key, finish.suffix),
    anchorM:[0,0,-h/2],
    sizeKind:'named-box',
    classes:['Build_QuarterPipeMiddleOutCorner_' + (finish.suffix === 'ficsit' ? 'Ficsit' : finish.suffix === 'polished' ? 'PolishedConcrete' : finish.suffix.charAt(0).toUpperCase() + finish.suffix.slice(1)) + '_4x' + h + '_C'],
  }))),
  ...[
    { suffix:'asphalt', key:'dark' }, { suffix:'concrete', key:'concrete' },
    { suffix:'ficsit', key:'steel' }, { suffix:'grip', key:'rib' },
    { suffix:'polished', key:'silver' },
  ].flatMap((finish) => [1, 2, 4].map((h) => ({
    id:'half-foundation-' + finish.suffix + '-' + h + 'm',
    make:(parts) => makeHalfFoundation(parts, h, finish.key, finish.suffix),
    anchorM:[0,0,-h/2],
    sizeKind:'named-box',
    classes:['Build_QuarterPipeMiddle_' + (finish.suffix === 'ficsit' ? 'Ficsit' : finish.suffix === 'polished' ? 'PolishedConcrete' : finish.suffix.charAt(0).toUpperCase() + finish.suffix.slice(1)) + '_8x' + h + '_C'],
  }))),
// Curved quarter pieces are 4 m tall and pivot at mid-height in saves,
// like foundations; extensions above carry their own per-height anchor.
].map((d) => d.anchorM ? d : { ...d, anchorM:[0,0,-2] });

const MODEL_DEFINITIONS = [
  { id:'smelter-cue', make:smelter, classes:['Build_SmelterMk1_C'] },
  { id:'constructor-cue', make:constructor, classes:['Build_ConstructorMk1_C'] },
  { id:'storage-cue', make:storage, classes:['Build_StorageContainerMk1_C'] },
  { id:'refinery-cue', make:refinery, classes:['Build_OilRefinery_C'] },
  { id:'manufacturer-cue', make:manufacturer, classes:['Build_ManufacturerMk1_C'] },
  // Local Z = saved connection height minus the study's port centre.
  // Inline fittings and conveyor openings meet their paths at actor Z=0.
  { id:'pump-cue', make:pump, axes:'depth-width-height', anchorM:[0,0,-.92], classes:['Build_PipelinePump_C'] },
  { id:'merger-cue', make:merger, anchorM:[0,0,-1.39], classes:['Build_ConveyorAttachmentMerger_C'] },
  { id:'splitter-cue', make:splitter, anchorM:[0,0,-1.39], classes:['Build_ConveyorAttachmentSplitter_C'] },
  { id:'assembler-cue', make:assembler, classes:['Build_AssemblerMk1_C'] },
  { id:'foundry-cue', make:foundry, classes:['Build_FoundryMk1_C'] },
  { id:'blender-cue', make:blender, classes:['Build_Blender_C'] },
  { id:'oil-cue', make:oil, classes:['Build_OilPump_C'] },
  // Water and buffer flanges sit at 13.65 and 1.59 in the studies.
  // Saved pipe endpoints are at +2.40 and +1.75 respectively.
  { id:'water-cue', make:water, anchorM:[0,0,-11.25], classes:['Build_WaterPump_C'] },
  { id:'miner-cue', make:miner, classes:['Build_MinerMk1_C'] },
  { id:'packager-cue', make:packager, classes:['Build_Packager_C'] },
  { id:'buffer-cue', make:buffer, anchorM:[0,0,.16], classes:['Build_PipeStorageTank_C'] },
  { id:'pipe-cross-cue', make:pipeCross, anchorM:[0,0,-1.14], classes:['Build_PipelineJunction_Cross_C'] },
  ...FOUNDATION_DEFINITIONS,
  { id:'wall-panel', make:wall, axes:'depth-width-height', classes:[
    'Build_Wall_8x4_01_C','Build_Wall_8x4_02_C',
  ] },
  // The catalogue glazing is a full frame. Other window patterns keep their fallback.
  { id:'window-cue', make:window, axes:'depth-width-height', classes:['Build_Wall_Window_Thin_8x4_01_C'] },
  // Conveyor lifts: visual column/heads follow saved mTopTransform. The
  // class has no named/clearance volume, so occupancy stays origin-only.
  // make() without a validated top transform yields no model.
  { id:'lift', make:makeLift, sizeKind:'clearance-reserve', needsTopTransform:true, classes:[
    'Build_ConveyorLiftMk1_C','Build_ConveyorLiftMk2_C','Build_ConveyorLiftMk3_C',
    'Build_ConveyorLiftMk4_C','Build_ConveyorLiftMk5_C','Build_ConveyorLiftMk6_C',
  ] },
  // Ladder: visual rails/rungs follow saved mNumSegments × MeshHeight.
  // Class has Width only and no clearance, so occupancy stays origin-only.
  // make() without a validated height yields the catalogue specimen in
  // studio tools; live scenes never call it that way. Repeating rungs are
  // budgeted per object; over-budget keeps heightM and uses the marker.
  { id:'ladder', make:makeLadder, needsHeight:true, estimatePrimitives:ladderPrimitiveCount, classes:['Build_Ladder_C'] },
  // Simple architectural/structural studies transferred 2026-11-29 from
  // verticalbuild-visor3d-2026-11-29.zip (see models_manifest.json). Exact
  // classes only; unlisted finishes/variants keep their fallback. The
  // authored model never replaces the reserve size authority. Extensible
  // beams are procedural in the saved length carried by the reserve
  // extent.
  { id:'walkway-straight', make:makeWalkwayStraight, classes:['Build_WalkwayStraight_C'] },
  { id:'walkway-corner', make:makeWalkwayCorner, classes:['Build_WalkwayTrun_C'] },
  { id:'walkway-ramp', make:makeWalkwayRamp, classes:['Build_WalkwayRamp_C'] },
  { id:'catwalk-straight', make:makeCatwalkStraight, classes:['Build_CatwalkStraight_C'] },
  { id:'catwalk-cross', make:makeCatwalkCrossing, classes:['Build_CatwalkCross_C'] },
  { id:'catwalk-stairs', make:makeCatwalkStairs, classes:['Build_CatwalkStairs_C'] },
  // v34 additions (2026-12-11): walkway/catwalk types absent from the v27 set.
  { id:'walkway-cross', make:makeWalkwayCrossing, classes:['Build_WalkwayCross_C'] },
  { id:'walkway-tee', make:makeWalkwayT, classes:['Build_WalkwayT_C'] },
  { id:'catwalk-corner', make:makeCatwalkCorner, classes:['Build_CatwalkCorner_C'] },
  { id:'catwalk-tee', make:makeCatwalkT, classes:['Build_CatwalkT_C'] },
  { id:'catwalk-ramp', make:makeCatwalkRamp, classes:['Build_CatwalkRamp_C'] },
  { id:'roof-orange-flat', make:makeRoofFlat, classes:['Build_Roof_Orange_01_C'] },
  { id:'roof-orange-1m', make:makeRoof1, sizeKind:'named-box', classes:['Build_Roof_Orange_02_C'] },
  { id:'roof-orange-2m', make:makeRoof2, sizeKind:'named-box', classes:['Build_Roof_Orange_03_C'] },
  { id:'roof-orange-4m', make:makeRoof4, sizeKind:'named-box', classes:['Build_Roof_Orange_04_C'] },
  // Railings/barriers/fences run along actor Y in game (clearance x +-25 cm,
  // y +-200 cm in buildings.json), so the X-long studies map via
  // depth-width-height like the walls; without it they render sideways.
  { id:'modern-railing', make:modernRailing, axes:'depth-width-height', classes:['Build_Railing_01_C'] },
  { id:'road-barrier', make:roadBarrier, axes:'depth-width-height', classes:['Build_Concrete_Barrier_01_C'] },
  { id:'pillar-big-metal', make:makePillarBigMetal, classes:['Build_PillarMiddle_C'] },
  { id:'pillar-big-concrete', make:makePillarBigConcrete, classes:['Build_PillarMiddle_Concrete_C'] },
  { id:'pillar-big-frame', make:makePillarBigFrame, classes:['Build_PillarMiddle_Frame_C'] },
  { id:'pillar-small-metal', make:makePillarSmallMetal, classes:['Build_Pillar_Small_Metal_C'] },
  { id:'pillar-small-concrete', make:makePillarSmallConcrete, classes:['Build_Pillar_Small_Concrete_C'] },
  { id:'pillar-small-frame', make:makePillarSmallFrame, classes:['Build_Pillar_Small_Frame_C'] },
  { id:'pillar-support-big', make:makePillarSupportBig, classes:['Build_PillarBase_C'] },
  { id:'pillar-support-small', make:makePillarSupportSmall, classes:['Build_PillarBase_Small_C'] },
  // Extensible beams: procedural only from a *saved* BeamLength. Class
  // reference extents (uncertainty class-reserve-length) keep the reserve
  // and do not generate a specimen. axes maps source Z onto actor X.
  { id:'beam-metal', make:makeBeamMetal, axes:'depth-width-height', extendAxis:0, minLengthM:BEAM_MIN_LENGTH_M['beam-metal'], classes:['Build_Beam_C'] },
  { id:'beam-painted', make:makeBeamPainted, axes:'depth-width-height', extendAxis:0, minLengthM:BEAM_MIN_LENGTH_M['beam-painted'], classes:['Build_Beam_Painted_C'] },
  { id:'beam-h', make:makeBeamH, axes:'depth-width-height', extendAxis:0, minLengthM:BEAM_MIN_LENGTH_M['beam-h'], classes:['Build_Beam_H_C'] },
  { id:'beam-shelf', make:makeBeamShelf, axes:'depth-width-height', extendAxis:0, minLengthM:BEAM_MIN_LENGTH_M['beam-shelf'], classes:['Build_Beam_Shelf_C'] },
  { id:'beam-cross', make:makeBeamCross, axes:'depth-width-height', extendAxis:0, minLengthM:BEAM_MIN_LENGTH_M['beam-cross'], classes:['Build_Beam_Cross_C'] },
  { id:'beam-concrete-round', make:makeBeamConcreteRound, axes:'depth-width-height', extendAxis:0, minLengthM:BEAM_MIN_LENGTH_M['beam-concrete-round'], classes:['Build_Beam_Concrete_C'] },
  { id:'beam-support', make:makeBeamSupport, classes:['Build_Beam_Support_C'] },
  { id:'beam-connector', make:makeBeamConnector, classes:['Build_Beam_Connector_C'] },
  { id:'beam-connector-double', make:makeBeamConnectorDouble, classes:['Build_Beam_Connector_Double_C'] },
  { id:'beam-braided', make:makeBeamBraided, axes:'depth-width-height', extendAxis:0, minLengthM:BEAM_MIN_LENGTH_M['beam-braided'], classes:['Build_Beam_Cable_C'] },
  { id:'beam-braided-cluster', make:makeBeamBraidedCluster, axes:'depth-width-height', extendAxis:0, minLengthM:BEAM_MIN_LENGTH_M['beam-braided-cluster'], classes:['Build_Beam_Cable_Cluster_C'] },
  { id:'power-pole-mk1', make:makePowerPoleMk1, classes:['Build_PowerPoleMk1_C'] },
  { id:'power-pole-mk2', make:makePowerPoleMk2, classes:['Build_PowerPoleMk2_C'] },
  { id:'power-pole-mk3', make:makePowerPoleMk3, classes:['Build_PowerPoleMk3_C'] },
  // v34 facility (2026-12-11): standalone signs (panel only, no pole), lights,
  // power storage and wall outlets. Sign casing thickness follows the icon.
  { id:'sign-label-2m', make:makeSignSmall, classes:['Build_StandaloneWidgetSign_Small_C'] },
  { id:'sign-label-3m', make:makeSignSmallWide, classes:['Build_StandaloneWidgetSign_SmallWide_C'] },
  { id:'sign-label-4m', make:makeSignSmallVeryWide, classes:['Build_StandaloneWidgetSign_SmallVeryWide_C'] },
  { id:'sign-square-05m', make:makeSignSquareTiny, classes:['Build_StandaloneWidgetSign_Square_Tiny_C'] },
  { id:'sign-square-1m', make:makeSignSquareSmall, classes:['Build_StandaloneWidgetSign_Square_Small_C'] },
  { id:'sign-square-2m', make:makeSignSquare, classes:['Build_StandaloneWidgetSign_Square_C'] },
  { id:'sign-display', make:makeSignMedium, classes:['Build_StandaloneWidgetSign_Medium_C'] },
  { id:'sign-portrait', make:makeSignPortrait, classes:['Build_StandaloneWidgetSign_Portrait_C'] },
  { id:'sign-billboard-small', make:makeSignLarge, classes:['Build_StandaloneWidgetSign_Large_C'] },
  { id:'sign-billboard-large', make:makeSignHuge, classes:['Build_StandaloneWidgetSign_Huge_C'] },
  // Sign poles: single prism post under the matching panel (facility.js).
  { id:'sign-pole', make:makeSignPoleSmall, classes:['Build_SignPole_C','Build_SignPole_Small_C'] },
  { id:'sign-pole-medium', make:makeSignPoleMedium, classes:['Build_SignPole_Medium_C'] },
  { id:'sign-pole-portrait', make:makeSignPolePortrait, classes:['Build_SignPole_Portrait_C'] },
  { id:'sign-pole-large', make:makeSignPoleLarge, classes:['Build_SignPole_Large_C'] },
  { id:'sign-pole-huge', make:makeSignPoleHuge, classes:['Build_SignPole_Huge_C'] },
  { id:'ceiling-light', make:makeCeilingLight, classes:['Build_CeilingLight_C'] },
  { id:'street-light', make:makeStreetLight, classes:['Build_StreetLight_C'] },
  { id:'floodlight-wall', make:makeFloodlightWall, classes:['Build_FloodlightWall_C'] },
  { id:'floodlight-tower', make:makeFloodlightPole, classes:['Build_FloodlightPole_C'] },
  { id:'lights-control-panel', make:makeLightsControlPanel, classes:['Build_LightsControlPanel_C'] },
  { id:'power-storage', make:makePowerStorageMk1, classes:['Build_PowerStorageMk1_C'] },
  { id:'wall-outlet-mk1', make:makePowerPoleWall, axes:'depth-width-height', classes:['Build_PowerPoleWall_C'] },
  { id:'wall-outlet-double-mk1', make:makePowerPoleWallDouble, axes:'depth-width-height', classes:['Build_PowerPoleWallDouble_C'] },
  { id:'wall-outlet-mk2', make:makePowerPoleWallMk2, axes:'depth-width-height', classes:['Build_PowerPoleWall_Mk2_C'] },
  { id:'wall-outlet-double-mk2', make:makePowerPoleWallDoubleMk2, axes:'depth-width-height', classes:['Build_PowerPoleWallDouble_Mk2_C'] },
  { id:'wall-outlet-mk3', make:makePowerPoleWallMk3, axes:'depth-width-height', classes:['Build_PowerPoleWall_Mk3_C'] },
  { id:'wall-outlet-double-mk3', make:makePowerPoleWallDoubleMk3, axes:'depth-width-height', classes:['Build_PowerPoleWallDouble_Mk3_C'] },
  { id:'fuel-generator', make:makeFuelGenerator, classes:['Build_GeneratorFuel_C'] },
  { id:'freight-platform', make:makeFreightPlatform, axes:'depth-width-height', classes:['Build_TrainDockingStation_C'] },
  { id:'geothermal-generator', make:makeGeothermalGenerator, classes:['Build_GeneratorGeoThermal_C'] },
  { id:'coal-generator', make:makeCoalGenerator, classes:['Build_GeneratorCoal_C'] },
  { id:'pipeline-valve', make:makePipelineValve, axes:'depth-width-height', anchorM:[0,.06,-1], classes:['Build_Valve_C'] },
  { id:'pipeline-wall-hole', make:makePipelineWallHole, axes:'depth-width-height', anchorM:[0,0,-1], classes:['Build_PipelineSupportWallHole_C'] },
  { id:'pipeline-floor-hole', make:makePipelineFloorHole, optionalHeight:true, classes:['Build_FoundationPassthrough_Pipe_C'] },
  { id:'pipeline-wall-support', make:makePipelineWallSupport, anchorM:[1.5,0,-1], classes:['Build_PipelineSupportWall_C'] },
  { id:'conveyor-wall-mount', make:makeConveyorWallMount, classes:['Build_ConveyorPoleWall_C'] },
  { id:'conveyor-lift-floor-hole', make:makeConveyorLiftFloorHole, optionalHeight:true, classes:['Build_FoundationPassthrough_Lift_C'] },
  { id:'hypertube-floor-hole', make:makeHypertubeFloorHole, optionalHeight:true, classes:['Build_FoundationPassthrough_Hypertube_C'] },
  { id:'hypertube-support', make:makeHypertubeSupport, axes:'depth-width-height', extendAxis:2, classes:['Build_PipeHyperSupport_C'] },
  { id:'hypertube-wall-support', make:makeHypertubeWallSupport, classes:['Build_HyperTubeWallSupport_C'] },
  { id:'hypertube-wall-hole', make:makeHypertubeWallHole, axes:'depth-width-height', classes:['Build_HyperTubeWallHole_C'] },
  { id:'conveyor-ceiling-mount', make:makeConveyorCeilingMount, classes:['Build_ConveyorCeilingAttachment_C'] },
  { id:'conveyor-wall-hole', make:makeConveyorWallHole, classes:['Build_ConveyorWallHole_C'] },
  { id:'hypertube-junction', make:makeHypertubeJunction, anchorM:[0,0,-1], classes:['Build_HyperTubeJunction_C'] },
  { id:'hypertube-branch', make:makeHypertubeBranch, anchorM:[0,0,-1], classes:['Build_HypertubeTJunction_C'] },
  { id:'pipeline-junction-t', make:makePipelineJunctionT, anchorM:[.50,0,-1], classes:['Build_PipelineJunction_T_C'] },
  { id:'pipeline-pump-mk2', make:makePipelinePumpMk2, axes:'depth-width-height', anchorM:[0,0,-1], classes:['Build_PipelinePumpMk2_C'] },
  { id:'drone-port', make:makeDronePort, classes:['Build_DroneStation_C'] },
  { id:'truck-station', make:makeTruckStation, classes:['Build_TruckStation_C'] },
  { id:'conveyor-monitor', make:makeConveyorMonitor, axes:'depth-width-height', anchorM:[0,0,-.5], classes:['Build_ConveyorMonitor_C'] },
  { id:'railroad-block-signal', make:makeRailroadBlockSignal, classes:['Build_RailroadBlockSignal_C'] },
  { id:'railroad-path-signal', make:makeRailroadPathSignal, classes:['Build_RailroadPathSignal_C'] },
  // Blueprint Switch Component: SM_TrainSwitch_01 at (-200, 390, 0) cm, Yaw -90,
  // scale 0.75. sizeKind stays unknown in sav_core (marker policy preserved).
  { id:'railroad-switch-control', make:makeRailroadSwitchControl, anchorM:[-2,3.9,0], classes:['Build_RailroadSwitchControl_C'] },
  { id:'pipeline-stackable-support', make:makePipelineStackableSupport, axes:'depth-width-height', classes:['Build_PipeSupportStackable_C'] },
  { id:'conveyor-stackable-pole', make:makeConveyorStackablePole, classes:['Build_ConveyorPoleStackable_C'] },
  { id:'hypertube-stackable-support', make:makeHypertubeStackableSupport, axes:'depth-width-height', classes:['Build_HyperPoleStackable_C'] },
  // extendAxis 2 = pose[12] = clearance Z. Use only saved mHeight; class
  // reference height (class-reserve-length) stays envelope-only.
  // Pipe/hypertube supports are authored with the pipe along study Z;
  // depth-width-height maps that to actor X, which is how connected
  // centrelines run in saves (measured, not assumed).
  { id:'pipeline-support', make:makePipelineSupport, axes:'depth-width-height', extendAxis:2, classes:['Build_PipelineSupport_C'] },
  { id:'conveyor-pole', make:makeConveyorPole, extendAxis:2, classes:['Build_ConveyorPole_C'] },
  // v36 additions (2026-12-15): personal storage family, industrial fluid
  // buffer, biomass burners, crafting bench/workshop, blueprint designers,
  // MAM, AWESOME Shop, empty train platforms and radar tower, migrated from
  // VerticalBuild-Visor-3D-v36.zip ("r35" delivery). Authored studies with
  // the zero anchor; actor-local pivots still need save review (README).
  { id:'personal-storage', make:makePersonalStorage, classes:['Build_StoragePlayer_C'] },
  { id:'personal-storage-medical', make:makePersonalStorageMedical, classes:['Build_StorageMedkit_C'] },
  { id:'personal-storage-hazard', make:makePersonalStorageHazard, classes:['Build_StorageHazard_C'] },
  { id:'personal-storage-hub', make:makePersonalStorageHub, classes:['Build_StorageIntegrated_C'] },
  { id:'personal-storage-blueprint', make:makePersonalStorageBlueprint, classes:['Build_StorageBlueprint_C'] },
  { id:'industrial-fluid-buffer', make:makeIndustrialFluidBuffer, classes:['Build_IndustrialTank_C'] },
  { id:'crafting-bench', make:makeCraftingBench, classes:['Build_WorkBench_C'] },
  { id:'crafting-bench-hub', make:makeCraftingBenchHub, classes:['Build_WorkBenchIntegrated_C'] },
  { id:'equipment-workshop', make:makeEquipmentWorkshop, classes:['Build_Workshop_C'] },
  { id:'biomass-burner', make:makeBiomassBurner, classes:['Build_GeneratorBiomass_Automated_C'] },
  { id:'biomass-burner-legacy', make:makeBiomassBurnerLegacy, classes:['Build_GeneratorBiomass_C'] },
  { id:'biomass-burner-hub', make:makeBiomassBurnerHub, classes:['Build_GeneratorIntegratedBiomass_C'] },
  { id:'blueprint-designer-mk1', make:makeBlueprintDesignerMk1, classes:['Build_BlueprintDesigner_C'] },
  { id:'blueprint-designer-mk2', make:makeBlueprintDesignerMk2, classes:['Build_BlueprintDesigner_MK2_C'] },
  { id:'blueprint-designer-mk3', make:makeBlueprintDesignerMk3, classes:['Build_BlueprintDesigner_Mk3_C'] },
  { id:'mam', make:makeMam, classes:['Build_Mam_C'] },
  { id:'awesome-shop', make:makeAwesomeShop, classes:['Build_ResourceSinkShop_C'] },
  { id:'empty-platform', make:makeEmptyPlatform, axes:'depth-width-height', classes:['Build_TrainPlatformEmpty_C'] },
  { id:'empty-platform-catwalk', make:makeEmptyPlatformCatwalk, axes:'depth-width-height', classes:['Build_TrainPlatformEmpty_02_C'] },
  { id:'radar-tower', make:makeRadarTower, classes:['Build_RadarTower_C'] },
  // Access additions (2026-12-15): power towers and switches, ramp
  // railings, side stairs, jump pad and U-Jelly landing pad, migrated
  // from VerticalBuild-Visor-3D-v36.zip ("r35" delivery) access forms.
  // Authored studies with the zero anchor; actor-local pivots still
  // need save review (README). assetViewer flags the fixed-size forms
  // the Asset Viewer in game_data/curated/assets-viewer also lists.
  { id:'power-tower', make:makePowerTower, axes:'depth-width-height', assetViewer:true, classes:['Build_PowerTower_C'] },
  { id:'power-tower-platform', make:makePowerTowerPlatform, axes:'depth-width-height', assetViewer:true, classes:['Build_PowerTowerPlatform_C'] },
  { id:'power-switch', make:makePowerSwitch, assetViewer:true, classes:['Build_PowerSwitch_C'] },
  { id:'priority-power-switch', make:makePriorityPowerSwitch, assetViewer:true, classes:['Build_PriorityPowerSwitch_C'] },
  // Ramp railings: same actor-Y run (classFootprintsMeters [0.5, 8.0]).
  { id:'modern-railing-ramp-1m', make:(p) => makeModernRailingRamp(p, 1), axes:'depth-width-height', assetViewer:true, classes:['Build_SM_RailingRamp_8x1_01_C'] },
  { id:'modern-railing-ramp-2m', make:(p) => makeModernRailingRamp(p, 2), axes:'depth-width-height', assetViewer:true, classes:['Build_SM_RailingRamp_8x2_01_C'] },
  { id:'modern-railing-ramp-4m', make:(p) => makeModernRailingRamp(p, 4), axes:'depth-width-height', assetViewer:true, classes:['Build_SM_RailingRamp_8x4_01_C'] },
  { id:'industrial-railing-ramp-1m-left', make:(p) => makeIndustrialRailingRamp(p, 1, 'L'), axes:'depth-width-height', assetViewer:true, classes:['Build_FenceRamp_8x1_L_C'] },
  { id:'industrial-railing-ramp-1m-right', make:(p) => makeIndustrialRailingRamp(p, 1, 'R'), axes:'depth-width-height', assetViewer:true, classes:['Build_FenceRamp_8x1_R_C'] },
  { id:'industrial-railing-ramp-2m-left', make:(p) => makeIndustrialRailingRamp(p, 2, 'L'), axes:'depth-width-height', assetViewer:true, classes:['Build_FenceRamp_8x2_L_C'] },
  { id:'industrial-railing-ramp-2m-right', make:(p) => makeIndustrialRailingRamp(p, 2, 'R'), axes:'depth-width-height', assetViewer:true, classes:['Build_FenceRamp_8x2_R_C'] },
  { id:'industrial-railing-ramp-4m-left', make:(p) => makeIndustrialRailingRamp(p, 4, 'L'), axes:'depth-width-height', assetViewer:true, classes:['Build_FenceRamp_8x4_L_C'] },
  { id:'industrial-railing-ramp-4m-right', make:(p) => makeIndustrialRailingRamp(p, 4, 'R'), axes:'depth-width-height', assetViewer:true, classes:['Build_FenceRamp_8x4_R_C'] },
  { id:'side-stairs-left', make:makeSideStairsLeft, assetViewer:true, classes:['Build_Stairs_Left_01_C'] },
  { id:'side-stairs-right', make:makeSideStairsRight, assetViewer:true, classes:['Build_Stairs_Right_01_C'] },
  { id:'jump-pad', make:makeJumpPad, assetViewer:true, classes:['Build_JumpPadAdjustable_C'] },
  { id:'jelly-landing-pad', make:makeLandingPad, assetViewer:true, classes:['Build_LandingPad_C'] },
  ...RAMP_DEFINITIONS,
  ...QUARTER_DEFINITIONS,
  // Walls (clearance-reserve): axes depth-width-height like wall-panel so
  // the 8 m width and 0.5 m thickness match the existing FICSIT panel.
  { id:'wall-straight-1m-ficsit', make:(p) => makeStraightWall(p, 1, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Orange_8x1_C'] },
  { id:'wall-straight-1m-steel', make:(p) => makeStraightWall(p, 1, 'steel'), axes:'depth-width-height', classes:['Build_SteelWall_8x1_C'] },
  { id:'wall-straight-1m-concrete', make:(p) => makeStraightWall(p, 1, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_8x1_C'] },
  { id:'wall-straight-4m-steel', make:(p) => makeStraightWall(p, 4, 'steel'), axes:'depth-width-height', classes:['Build_SteelWall_8x4_C'] },
  { id:'wall-straight-4m-concrete', make:(p) => makeStraightWall(p, 4, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_8x4_C'] },
  { id:'wall-tilted-4m-ficsit', make:(p) => makeTiltedPanel(p, 4, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Orange_Angular_8x4_C'] },
  { id:'wall-tilted-8m-ficsit', make:(p) => makeTiltedPanel(p, 8, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Orange_Angular_8x8_C'] },
  { id:'wall-tilted-4m-concrete', make:(p) => makeTiltedPanel(p, 4, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_Angular_8x4_C'] },
  { id:'wall-tilted-8m-concrete', make:(p) => makeTiltedPanel(p, 8, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_Angular_8x8_C'] },
  { id:'wall-tilted-4m-steel', make:(p) => makeTiltedPanel(p, 4, 'steel'), axes:'depth-width-height', classes:['Build_WallSet_Steel_Angular_8x4_C'] },
  { id:'wall-tilted-8m-steel', make:(p) => makeTiltedPanel(p, 8, 'steel'), axes:'depth-width-height', classes:['Build_WallSet_Steel_Angular_8x8_C'] },
  { id:'wall-tilted-corner-4m-ficsit', make:(p) => makeTiltedCorner(p, 4, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Orange_8x4_Corner_01_C'] },
  { id:'wall-tilted-corner-8m-ficsit', make:(p) => makeTiltedCorner(p, 8, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Orange_8x8_Corner_01_C'] },
  { id:'wall-tilted-corner-4m-concrete', make:(p) => makeTiltedCorner(p, 4, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_8x4_Corner_01_C'] },
  { id:'wall-tilted-corner-8m-concrete', make:(p) => makeTiltedCorner(p, 8, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_8x8_Corner_01_C'] },
  { id:'wall-tilted-corner-4m-steel', make:(p) => makeTiltedCorner(p, 4, 'steel'), axes:'depth-width-height', classes:['Build_Wall_Steel_8x4_Corner_01_C'] },
  { id:'wall-tilted-corner-8m-steel', make:(p) => makeTiltedCorner(p, 8, 'steel'), axes:'depth-width-height', classes:['Build_Wall_Steel_8x8_Corner_01_C'] },
  { id:'wall-tilted-concave-4m-ficsit', make:(p) => makeTiltedConcave(p, 4, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Orange_8x4_Corner_02_C'] },
  { id:'wall-tilted-concave-8m-ficsit', make:(p) => makeTiltedConcave(p, 8, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Orange_8x8_Corner_02_C'] },
  { id:'wall-tilted-concave-4m-concrete', make:(p) => makeTiltedConcave(p, 4, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_8x4_Corner_2_C'] },
  { id:'wall-tilted-concave-8m-concrete', make:(p) => makeTiltedConcave(p, 8, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_8x8_Corner_2_C'] },
  { id:'wall-tilted-concave-4m-steel', make:(p) => makeTiltedConcave(p, 4, 'steel'), axes:'depth-width-height', classes:['Build_Wall_Steel_8x4_Corner_2_C'] },
  { id:'wall-tilted-concave-8m-steel', make:(p) => makeTiltedConcave(p, 8, 'steel'), axes:'depth-width-height', classes:['Build_Wall_Steel_8x8_Corner_2_C'] },
  ...[1, 2, 4, 8].flatMap((h) => [
    { id:'wall-ramp-' + h + 'm-ficsit', make:(p) => makeRampWall(p, h, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Orange_Tris_8x' + h + '_C'] },
    { id:'wall-ramp-' + h + 'm-concrete', make:(p) => makeRampWall(p, h, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_Tris_8x' + h + '_C'] },
    { id:'wall-ramp-' + h + 'm-steel', make:(p) => makeRampWall(p, h, 'steel'), axes:'depth-width-height', classes:['Build_SteelWall_Tris_8x' + h + '_C'] },
    { id:'wall-ramp-inverted-' + h + 'm-ficsit', make:(p) => makeRampWallInverted(p, h, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Orange_FlipTris_8x' + h + '_C'] },
    { id:'wall-ramp-inverted-' + h + 'm-concrete', make:(p) => makeRampWallInverted(p, h, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_FlipTris_8x' + h + '_C'] },
    { id:'wall-ramp-inverted-' + h + 'm-steel', make:(p) => makeRampWallInverted(p, h, 'steel'), axes:'depth-width-height', classes:['Build_SteelWall_FlipTris_8x' + h + '_C'] },
  ]),
  // Doors (clearance): same axes as walls.
  { id:'door-rollup-ficsit', make:(p) => makeRollup(p, 'orange'), axes:'depth-width-height', classes:['Build_BigGarageDoor_16x8_C'] },
  { id:'door-rollup-concrete', make:(p) => makeRollup(p, 'concrete'), axes:'depth-width-height', classes:['Build_BigGarageDoor_16x8_Concrete_C'] },
  { id:'door-rollup-steel', make:(p) => makeRollup(p, 'steel'), axes:'depth-width-height', classes:['Build_BigGarageDoor_16x8_Steel_C'] },
  { id:'door-center-ficsit', make:(p) => makeCenterDoor(p, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Door_8x4_01_C'] },
  { id:'door-center-steel', make:(p) => makeCenterDoor(p, 'steel'), axes:'depth-width-height', classes:['Build_Wall_Door_8x4_01_Steel_C'] },
  { id:'door-center-concrete', make:(p) => makeCenterDoor(p, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_CDoor_8x4_C'] },
  { id:'door-side-ficsit', make:(p) => makeSideDoor(p, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Door_8x4_03_C'] },
  { id:'door-side-steel', make:(p) => makeSideDoor(p, 'steel'), axes:'depth-width-height', classes:['Build_Wall_Door_8x4_03_Steel_C'] },
  { id:'door-side-concrete', make:(p) => makeSideDoor(p, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_SDoor_8x4_C'] },
  { id:'door-hole-ficsit', make:(p) => makeGateHole(p, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Gate_8x4_01_C'] },
  { id:'door-hole-steel', make:(p) => makeGateHole(p, 'steel'), axes:'depth-width-height', classes:['Build_SteelWall_8x4_Gate_01_C'] },
  { id:'door-hole-concrete', make:(p) => makeGateHole(p, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_Gate_8x4_C'] },
  { id:'door-automated', make:(p) => makeAutomatedGate(p, 'orange'), axes:'depth-width-height', classes:['Build_Gate_Automated_8x4_C'] },
  // v34 wall detail (2026-12-11): window walls and conveyor-hole walls per
  // finish (frame recolor only), fixed-pattern windows, barriers and fences.
  { id:'window-single-ficsit', make:(p) => makeWindowSingle(p, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Window_8x4_01_C'] },
  { id:'window-single-steel', make:(p) => makeWindowSingle(p, 'steel'), axes:'depth-width-height', classes:['Build_SteelWall_8x4_Window_01_C'] },
  { id:'window-single-concrete', make:(p) => makeWindowSingle(p, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_8x4_Window_01_C'] },
  { id:'window-frame-ficsit', make:(p) => makeWindowFrame(p, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Window_8x4_02_C'] },
  { id:'window-frame-steel', make:(p) => makeWindowFrame(p, 'steel'), axes:'depth-width-height', classes:['Build_SteelWall_8x4_Window_03_C'] },
  { id:'window-frame-concrete', make:(p) => makeWindowFrame(p, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_8x4_Window_02_C'] },
  { id:'window-panel-ficsit', make:(p) => makeWindowPanel(p, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Window_8x4_03_C'] },
  { id:'window-panel-steel', make:(p) => makeWindowPanel(p, 'steel'), axes:'depth-width-height', classes:['Build_SteelWall_8x4_Window_04_C'] },
  { id:'window-panel-concrete', make:(p) => makeWindowPanel(p, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_8x4_Window_03_C'] },
  { id:'window-reinforced-ficsit', make:(p) => makeWindowReinforced(p, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Window_8x4_04_C'] },
  { id:'window-reinforced-steel', make:(p) => makeWindowReinforced(p, 'steel'), axes:'depth-width-height', classes:['Build_SteelWall_8x4_Window_02_C'] },
  { id:'window-reinforced-concrete', make:(p) => makeWindowReinforced(p, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_8x4_Window_04_C'] },
  { id:'window-angled', make:makeWindowAngled, axes:'depth-width-height', classes:['Build_Wall_Window_8x4_05_C'] },
  { id:'window-hex', make:makeWindowHex, axes:'depth-width-height', classes:['Build_Wall_Window_Thin_8x4_02_C'] },
  { id:'window-honeycomb', make:makeWindowHoneycomb, axes:'depth-width-height', classes:['Build_Wall_Window_8x4_06_C'] },
  { id:'window-triple', make:makeWindowTriple, axes:'depth-width-height', classes:['Build_Wall_Window_8x4_07_C'] },
  { id:'wall-conveyor-x1-ficsit', make:(p) => makeConveyorWall(p, 1, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Conveyor_8x4_03_C'] },
  { id:'wall-conveyor-x1-steel', make:(p) => makeConveyorWall(p, 1, 'steel'), axes:'depth-width-height', classes:['Build_Wall_Conveyor_8x4_03_Steel_C'] },
  { id:'wall-conveyor-x1-concrete', make:(p) => makeConveyorWall(p, 1, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_8x4_ConveyorHole_01_C'] },
  { id:'wall-conveyor-x2-ficsit', make:(p) => makeConveyorWall(p, 2, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Conveyor_8x4_02_C'] },
  { id:'wall-conveyor-x2-steel', make:(p) => makeConveyorWall(p, 2, 'steel'), axes:'depth-width-height', classes:['Build_Wall_Conveyor_8x4_02_Steel_C'] },
  { id:'wall-conveyor-x2-concrete', make:(p) => makeConveyorWall(p, 2, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_8x4_ConveyorHole_02_C'] },
  { id:'wall-conveyor-x3-ficsit', make:(p) => makeConveyorWall(p, 3, 'orange'), axes:'depth-width-height', classes:['Build_Wall_Conveyor_8x4_01_C'] },
  { id:'wall-conveyor-x3-steel', make:(p) => makeConveyorWall(p, 3, 'steel'), axes:'depth-width-height', classes:['Build_Wall_Conveyor_8x4_01_Steel_C'] },
  { id:'wall-conveyor-x3-concrete', make:(p) => makeConveyorWall(p, 3, 'concrete'), axes:'depth-width-height', classes:['Build_Wall_Concrete_8x4_ConveyorHole_03_C'] },
  // Same actor-Y run as modern-railing above (barriers' clearance boxes
  // carry a 90-degree yaw, per geometry.rs).
  { id:'industrial-railing', make:makeIndustrialRailing, axes:'depth-width-height', classes:['Build_Fence_01_C'] },
  { id:'barrier-low', make:makeBarrierLow, axes:'depth-width-height', classes:['Build_Barrier_Low_01_C'] },
  { id:'barrier-high', make:makeBarrierHigh, axes:'depth-width-height', classes:['Build_Barrier_Tall_01_C'] },
  { id:'construction-fence', make:makeChainLinkFence, axes:'depth-width-height', classes:['Build_ChainLinkFence_C'] },
  { id:'tarp-fence', make:makeTarpFence, axes:'depth-width-height', classes:['Build_TarpFence_C'] },
  // Frames: named-box except the wall frame (clearance).
  { id:'frame-foundation', make:makeFrameFoundation, anchorM:[0,0,-2], sizeKind:'named-box', classes:['Build_Foundation_Frame_01_C'] },
  { id:'frame-glass-foundation', make:makeFrameGlassFoundation, anchorM:[0,0,-.5], sizeKind:'named-box', classes:['Build_FoundationGlass_01_C'] },
  { id:'frame-wall', make:makeFrameWall, axes:'depth-width-height', classes:['Build_Wall_Frame_01_C'] },
  { id:'frame-ramp', make:makeFrameRamp, sizeKind:'named-box', classes:['Build_Ramp_Frame_01_C'] },
  { id:'frame-ramp-inverted', make:makeFrameRampInverted, sizeKind:'named-box', classes:['Build_Ramp_Frame_Inverted_01_C'] },
  { id:'frame-floor', make:makeFrameFloor, sizeKind:'named-box', classes:['Build_Flat_Frame_01_C'] },
  // Roofs extra: straight metal/tar/window + inner/outer corners all
  // finishes. Flat/corners are clearance; 1/2/4 straight are named-box.
  { id:'roof-metal-flat', make:makeRoofFlatMetal, classes:['Build_Roof_A_01_C'] },
  { id:'roof-metal-1m', make:makeRoofMetal1, sizeKind:'named-box', classes:['Build_Roof_A_02_C'] },
  { id:'roof-metal-2m', make:makeRoofMetal2, sizeKind:'named-box', classes:['Build_Roof_A_03_C'] },
  { id:'roof-metal-4m', make:makeRoofMetal4, sizeKind:'named-box', classes:['Build_Roof_A_04_C'] },
  { id:'roof-tar-flat', make:makeRoofFlatTar, classes:['Build_Roof_Tar_01_C'] },
  { id:'roof-tar-1m', make:makeRoofTar1, sizeKind:'named-box', classes:['Build_Roof_Tar_02_C'] },
  { id:'roof-tar-2m', make:makeRoofTar2, sizeKind:'named-box', classes:['Build_Roof_Tar_03_C'] },
  { id:'roof-tar-4m', make:makeRoofTar4, sizeKind:'named-box', classes:['Build_Roof_Tar_04_C'] },
  { id:'roof-window-flat', make:makeRoofFlatWindow, classes:['Build_Roof_Window_01_C'] },
  { id:'roof-window-1m', make:makeRoofWindow1, sizeKind:'named-box', classes:['Build_Roof_Window_02_C'] },
  { id:'roof-window-2m', make:makeRoofWindow2, sizeKind:'named-box', classes:['Build_Roof_Window_03_C'] },
  { id:'roof-window-4m', make:makeRoofWindow4, sizeKind:'named-box', classes:['Build_Roof_Window_04_C'] },
  { id:'roof-inner-1m-ficsit', make:(p) => makeRoofInner1(p, 'orange'), classes:['Build_Roof_Orange_InCorner_01_C'] },
  { id:'roof-inner-2m-ficsit', make:(p) => makeRoofInner2(p, 'orange'), classes:['Build_Roof_Orange_InCorner_02_C'] },
  { id:'roof-inner-4m-ficsit', make:(p) => makeRoofInner4(p, 'orange'), classes:['Build_Roof_Orange_InCorner_03_C'] },
  { id:'roof-outer-1m-ficsit', make:(p) => makeRoofOuter1(p, 'orange'), classes:['Build_Roof_Orange_OutCorner_01_C'] },
  { id:'roof-outer-2m-ficsit', make:(p) => makeRoofOuter2(p, 'orange'), classes:['Build_Roof_Orange_OutCorner_02_C'] },
  { id:'roof-outer-4m-ficsit', make:(p) => makeRoofOuter4(p, 'orange'), classes:['Build_Roof_Orange_OutCorner_03_C'] },
  { id:'roof-inner-1m-metal', make:(p) => makeRoofInner1(p, 'steel'), classes:['Build_Roof_Metal_InCorner_01_C'] },
  { id:'roof-inner-2m-metal', make:(p) => makeRoofInner2(p, 'steel'), classes:['Build_Roof_Metal_InCorner_02_C'] },
  { id:'roof-inner-4m-metal', make:(p) => makeRoofInner4(p, 'steel'), classes:['Build_Roof_Metal_InCorner_03_C'] },
  { id:'roof-outer-1m-metal', make:(p) => makeRoofOuter1(p, 'steel'), classes:['Build_Roof_Metal_OutCorner_01_C'] },
  { id:'roof-outer-2m-metal', make:(p) => makeRoofOuter2(p, 'steel'), classes:['Build_Roof_Metal_OutCorner_02_C'] },
  { id:'roof-outer-4m-metal', make:(p) => makeRoofOuter4(p, 'steel'), classes:['Build_Roof_Metal_OutCorner_03_C'] },
  { id:'roof-inner-1m-tar', make:(p) => makeRoofInner1(p, 'black'), classes:['Build_Roof_Tar_InCorner_01_C'] },
  { id:'roof-inner-2m-tar', make:(p) => makeRoofInner2(p, 'black'), classes:['Build_Roof_Tar_InCorner_02_C'] },
  { id:'roof-inner-4m-tar', make:(p) => makeRoofInner4(p, 'black'), classes:['Build_Roof_Tar_InCorner_03_C'] },
  { id:'roof-outer-1m-tar', make:(p) => makeRoofOuter1(p, 'black'), classes:['Build_Roof_Tar_OutCorner_01_C'] },
  { id:'roof-outer-2m-tar', make:(p) => makeRoofOuter2(p, 'black'), classes:['Build_Roof_Tar_OutCorner_02_C'] },
  { id:'roof-outer-4m-tar', make:(p) => makeRoofOuter4(p, 'black'), classes:['Build_Roof_Tar_OutCorner_03_C'] },
  { id:'roof-window-inner-1m', make:makeRoofWindowInner1, classes:['Build_Roof_Window_InCorner_01_C'] },
  { id:'roof-window-inner-2m', make:makeRoofWindowInner2, classes:['Build_Roof_Window_InCorner_02_C'] },
  { id:'roof-window-inner-4m', make:makeRoofWindowInner4, classes:['Build_Roof_Window_InCorner_03_C'] },
  { id:'roof-window-outer-1m', make:makeRoofWindowOuter1, classes:['Build_Roof_Window_OutCorner_01_C'] },
  { id:'roof-window-outer-2m', make:makeRoofWindowOuter2, classes:['Build_Roof_Window_OutCorner_02_C'] },
  { id:'roof-window-outer-4m', make:makeRoofWindowOuter4, classes:['Build_Roof_Window_OutCorner_03_C'] },
  // Visor 3D inventory (2026-12-16): every GLB class transferred into the
  // viewer by the study step (tools/regional_deliveries.py) must also exist
  // in the catalogue. Cue
  // volumes from visorInventory.js; routing variants keep the base anchor.
  { id:'priority-merger', make:makePriorityMerger, anchorM:[0,0,-1.39], classes:['Build_ConveyorAttachmentMergerPriority_C'] },
  { id:'merger-lift', make:makeMergerLift, anchorM:[0,0,-1.39], classes:['Build_ConveyorAttachmentMergerLift_C'] },
  { id:'priority-merger-lift', make:makePriorityMergerLift, anchorM:[0,0,-1.39], classes:['Build_ConveyorAttachmentMergerPriorityLift_C'] },
  { id:'splitter-lift', make:makeSplitterLift, anchorM:[0,0,-1.39], classes:['Build_ConveyorAttachmentSplitterLift_C'] },
  { id:'smart-splitter', make:makeSmartSplitter, anchorM:[0,0,-1.39], classes:['Build_ConveyorAttachmentSplitterSmart_C'] },
  { id:'programmable-splitter', make:makeProgrammableSplitter, anchorM:[0,0,-1.39], classes:['Build_ConveyorAttachmentSplitterProgrammable_C'] },
  { id:'smart-splitter-lift', make:makeSmartSplitterLift, anchorM:[0,0,-1.39], classes:['Build_ConveyorAttachmentSplitterSmartLift_C'] },
  { id:'programmable-splitter-lift', make:makeProgrammableSplitterLift, anchorM:[0,0,-1.39], classes:['Build_ConveyorAttachmentSplitterProgrammableLift_C'] },
  { id:'storage-cue-mk2', make:makeStorageContainerMk2, classes:['Build_StorageContainerMk2_C'] },
  { id:'miner-mk2', make:makeMinerMk2, classes:['Build_MinerMk2_C'] },
  { id:'miner-mk3', make:makeMinerMk3, classes:['Build_MinerMk3_C'] },
  { id:'awesome-sink', make:makeAwesomeSink, classes:['Build_ResourceSink_C'] },
  { id:'train-station', make:makeTrainStation, classes:['Build_TrainStation_C'] },
  { id:'nuclear-power-plant', make:makeNuclearPowerPlant, classes:['Build_GeneratorNuclear_C'] },
  { id:'dimensional-depot-uploader', make:makeDimensionalDepotUploader, classes:['Build_CentralStorage_C'] },
  { id:'resource-well-extractor', make:makeResourceWellExtractor, classes:['Build_FrackingExtractor_C'] },
  { id:'resource-well-pressurizer', make:makeResourceWellPressurizer, classes:['Build_FrackingSmasher_C'] },
  { id:'particle-accelerator', make:makeParticleAccelerator, classes:['Build_HadronCollider_C'] },
  { id:'converter', make:makeConverter, classes:['Build_Converter_C'] },
  { id:'quantum-encoder', make:makeQuantumEncoder, classes:['Build_QuantumEncoder_C'] },
  { id:'main-portal', make:makeMainPortal, classes:['Build_Portal_C'] },
  { id:'satellite-portal', make:makeSatellitePortal, classes:['Build_PortalSatellite_C'] },
  { id:'alien-power-augmenter', make:makeAlienPowerAugmenter, classes:['Build_AlienPowerBuilding_C'] },
  { id:'fluid-freight-platform', make:makeFluidFreightPlatform, classes:['Build_TrainDockingStationLiquid_C'] },
  { id:'lookout-tower', make:makeLookoutTower, classes:['Build_LookoutTower_C'] },
  { id:'the-hub', make:makeTheHub, classes:['Build_TradingPost_C'] },
  { id:'hub-terminal', make:makeHubTerminal, classes:['Build_HubTerminal_C'] },
  { id:'fluid-truck-station', make:makeFluidTruckStation, classes:['Build_FluidTruckStation_C'] },
  { id:'railway', make:makeRailway, axes:'depth-width-height', extendAxis:0, classes:[...RAILWAY_CLASSES] },
];

// Authored vertices are actor-local metres. The zero anchor is an explicit
// source-pivot choice, not a pivot inferred from the reserve or mesh bounds.
export const BUILDABLE_MODELS = Object.freeze(MODEL_DEFINITIONS.map((model) => Object.freeze({
  ...model,
  axes: model.axes || 'y-up',
  anchorM: Object.freeze(model.anchorM || [0, 0, 0]),
})));

/** Merge an authored metre-space study by material, without fitting it to a
 * named box or clearance reserve. Axis conversion and actor anchoring are the
 * only local transforms applied here.
 */
export function modelParts(model, extendM) {
  const source = [];
  const groups = new Map();
  const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
  const anchor = model.anchorM;
  if (!Array.isArray(anchor) || anchor.length !== 3 || anchor.some((v) => !Number.isFinite(v))) {
    throw new Error('Invalid actor-local model anchor: '+model.id);
  }
  try {
    // Extensible makers take the saved length/height as second argument;
    // every other maker ignores it. Undefined keeps the catalogue default.
    model.make(source, extendM);
    // Adaptive beams are authored -L/2..+L/2 on study Z, which maps to actor X.
    // Saved beams occupy actor-local X=0..length (mapdata footprint_for_instance).
    const startShift = Number.isInteger(model.extendAxis) && model.extendAxis === 0
      && Number.isFinite(extendM) && extendM > 0 ? extendM / 2 : 0;
    for (const {key,geometry,texture} of source) {
      if (!MODEL_MATERIALS[key]) throw new Error('Unknown model material: '+key);
      const flat = geometry.index ? geometry.toNonIndexed() : geometry;
      try {
        const a = flat.attributes.position.array;
        const uvAttr = texture ? flat.attributes.uv : null;
        if (texture && (!uvAttr || uvAttr.count * 3 !== a.length)) {
          throw new Error('Missing or mismatched UV attribute for textured part: ' + model.id + ' (' + texture + ')');
        }
        const groupKey = texture ? key + '|' + texture : key;
        if (!groups.has(groupKey)) groups.set(groupKey, { key, texture: texture || null, positions: [], uv: texture ? [] : null });
        const group = groups.get(groupKey);
        const out = group.positions;
        for (let i=0;i<a.length;i+=3) {
          const raw = model.axes === 'depth-width-height'
            ? [a[i+2],a[i],a[i+1]] : [a[i],-a[i+2],a[i+1]];
          const p = [raw[0]+anchor[0]+startShift, raw[1]+anchor[1], raw[2]+anchor[2]];
          for (let k=0;k<3;k++) {
            if (!Number.isFinite(p[k])) throw new Error('Nonfinite model vertex: '+model.id);
            min[k]=Math.min(min[k],p[k]); max[k]=Math.max(max[k],p[k]);
          }
          out.push(...p);
        }
        if (uvAttr) {
          const u = uvAttr.array;
          for (let i=0;i<u.length;i++) {
            if (!Number.isFinite(u[i])) throw new Error('Nonfinite model UV: '+model.id);
            group.uv.push(u[i]);
          }
        }
      } finally {
        if (flat !== geometry) flat.dispose();
      }
    }
    const span = max.map((v,k)=>v-min[k]);
    if (!groups.size || span.some(v=>!(v>0))) throw new Error('Empty model: '+model.id);
    return Array.from(groups.values(),({key,texture,positions,uv})=>Object.freeze({
      name:'model-'+(texture || key), kind:'solid', color:MODEL_MATERIALS[key],
      opacity:key==='glass' ? .21 : 1,
      positions:Object.freeze(positions),
      ...(texture ? { texture, uv:Object.freeze(uv) } : null),
      space:'model',
    }));
  } finally {
    source.forEach(({geometry})=>geometry.dispose());
  }
}
