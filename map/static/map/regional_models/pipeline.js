// v36 pipe profiles swept along saved regional fragments, in world metres.
// Layout, provenance and clipping limits: docs/regional-pipelines.md.

export const PIPE_CLASSES = Object.freeze([
  'Build_Pipeline_C', 'Build_Pipeline_NoIndicator_C',
  'Build_PipelineMK2_C', 'Build_PipelineMK2_NoIndicator_C',
]);

export { PIPE_LAYOUT, PIPE_BODY_RADIUS, PIPE_MAX_RADIUS, pipeRadiusForClass, pipeIndicatorCenters, pipeParts, regionalPipeParts } from './pipelineProfile.js';
