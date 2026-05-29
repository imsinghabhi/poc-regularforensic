export type FaceVerificationStatus =
  | 'idle'
  | 'requesting-permission'
  | 'permission-denied'
  | 'ready'
  | 'capturing'
  | 'success'
  | 'error';

export type FaceValidationStatus =
  | 'no-face'
  | 'multiple-faces'
  | 'too-far'
  | 'too-close'
  | 'not-centered'
  | 'ok';

export type LivenessStepId = 'blink' | 'turn-left' | 'turn-right' | 'smile';

export interface FaceBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DetectedFace {
  bounds: FaceBounds;
  leftEyeOpenProbability?: number | null;
  rightEyeOpenProbability?: number | null;
  smilingProbability?: number | null;
  yawAngle?: number | null;
  pitchAngle?: number | null;
  rollAngle?: number | null;
}

export interface FaceValidationMetrics {
  sizeRatio: number;
  offsetX: number;
  offsetY: number;
}

export interface FaceValidationResult {
  status: FaceValidationStatus;
  message: string;
  face: DetectedFace | null;
  box: FaceBounds | null;
  metrics: FaceValidationMetrics;
}

export interface LivenessStepState {
  id: LivenessStepId;
  title: string;
  instruction: string;
  completed: boolean;
  active: boolean;
}

export interface VerificationResult {
  success: boolean;
  confidenceScore: number;
  imageUri: string;
  timestamp: string;
}