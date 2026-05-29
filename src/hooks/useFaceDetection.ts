import type { DetectedFace, FaceValidationResult } from '../types/faceVerification';
import { analyzeFaces } from '../utils/faceVerification';

export function useFaceDetection(
  faces: DetectedFace[],
  frameWidth: number,
  frameHeight: number,
): FaceValidationResult {
  return analyzeFaces(faces, frameWidth, frameHeight);
}