import type {
  DetectedFace,
  FaceValidationResult,
  FaceValidationStatus,
  LivenessStepId,
  LivenessStepState,
} from '../types/faceVerification';

const FACE_TOO_FAR_RATIO = 0.18;
const FACE_TOO_CLOSE_RATIO = 0.72;
const CENTER_OFFSET_RATIO = 0.16;
const EYE_OPEN_THRESHOLD = 0.62;
const EYE_CLOSED_THRESHOLD = 0.28;
const TURN_THRESHOLD_DEGREES = 15;
const SMILE_THRESHOLD = 0.75;

export const LIVENESS_STEPS: Array<{
  id: LivenessStepId;
  title: string;
  instruction: string;
}> = [
  {
    id: 'blink',
    title: 'Blink',
    instruction: 'Blink your eyes once.',
  },
  {
    id: 'turn-left',
    title: 'Turn left',
    instruction: 'Turn your head to the left.',
  },
  {
    id: 'turn-right',
    title: 'Turn right',
    instruction: 'Turn your head to the right.',
  },
  {
    id: 'smile',
    title: 'Smile',
    instruction: 'Smile naturally.',
  },
];

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(maximum, Math.max(minimum, value));
}

function getMessage(status: FaceValidationStatus): string {
  switch (status) {
    case 'no-face':
      return 'No face detected. Move into the frame.';
    case 'multiple-faces':
      return 'Multiple faces detected. Keep only one person in frame.';
    case 'too-far':
      return 'Face too far. Move closer to the camera.';
    case 'too-close':
      return 'Face too close. Move slightly away.';
    case 'not-centered':
      return 'Face not centered. Align your face with the guide.';
    default:
      return 'Face detected. Follow the on-screen liveness steps.';
  }
}

export function analyzeFaces(
  faces: DetectedFace[],
  frameWidth: number,
  frameHeight: number,
): FaceValidationResult {
  const safeWidth = frameWidth > 0 ? frameWidth : 1;
  const safeHeight = frameHeight > 0 ? frameHeight : 1;

  if (faces.length === 0) {
    return {
      status: 'no-face',
      message: getMessage('no-face'),
      face: null,
      box: null,
      metrics: {
        sizeRatio: 0,
        offsetX: 1,
        offsetY: 1,
      },
    };
  }

  if (faces.length > 1) {
    return {
      status: 'multiple-faces',
      message: getMessage('multiple-faces'),
      face: faces[0],
      box: faces[0].bounds,
      metrics: {
        sizeRatio: 0,
        offsetX: 1,
        offsetY: 1,
      },
    };
  }

  const face = faces[0];
  const { bounds } = face;
  const sizeRatio = Math.max(
    bounds.width / safeWidth,
    bounds.height / safeHeight,
  );
  const centerX = bounds.x + bounds.width / 2;
  const centerY = bounds.y + bounds.height / 2;
  const offsetX = Math.abs(centerX / safeWidth - 0.5);
  const offsetY = Math.abs(centerY / safeHeight - 0.5);

  if (sizeRatio < FACE_TOO_FAR_RATIO) {
    return {
      status: 'too-far',
      message: getMessage('too-far'),
      face,
      box: bounds,
      metrics: {
        sizeRatio,
        offsetX,
        offsetY,
      },
    };
  }

  if (sizeRatio > FACE_TOO_CLOSE_RATIO) {
    return {
      status: 'too-close',
      message: getMessage('too-close'),
      face,
      box: bounds,
      metrics: {
        sizeRatio,
        offsetX,
        offsetY,
      },
    };
  }

  if (offsetX > CENTER_OFFSET_RATIO || offsetY > CENTER_OFFSET_RATIO) {
    return {
      status: 'not-centered',
      message: getMessage('not-centered'),
      face,
      box: bounds,
      metrics: {
        sizeRatio,
        offsetX,
        offsetY,
      },
    };
  }

  return {
    status: 'ok',
    message: getMessage('ok'),
    face,
    box: bounds,
    metrics: {
      sizeRatio,
      offsetX,
      offsetY,
    },
  };
}

export function createInitialLivenessSteps(): LivenessStepState[] {
  return LIVENESS_STEPS.map((step, index) => ({
    id: step.id,
    title: step.title,
    instruction: step.instruction,
    completed: false,
    active: index === 0,
  }));
}

export function toFileUri(path: string): string {
  if (!path) {
    return '';
  }

  return path.startsWith('file://') ? path : `file://${path}`;
}

function calculateFaceQualityScore(validation: FaceValidationResult): number {
  const centerScore = clamp(
    1 - Math.max(validation.metrics.offsetX, validation.metrics.offsetY) / 0.5,
    0,
    1,
  );
  const sizeScore = clamp(
    1 - Math.abs(validation.metrics.sizeRatio - 0.34) / 0.34,
    0,
    1,
  );

  return Math.round((centerScore * 0.5 + sizeScore * 0.5) * 30);
}

export function calculateConfidenceScore(
  validation: FaceValidationResult,
  completedSteps: number,
): number {
  const livenessScore = Math.round(
    clamp(completedSteps / LIVENESS_STEPS.length, 0, 1) * 70,
  );
  const faceScore = validation.status === 'ok' ? calculateFaceQualityScore(validation) : 0;

  return clamp(livenessScore + faceScore, 0, 100);
}

export function isEyesOpen(face: DetectedFace): boolean {
  const leftEye = face.leftEyeOpenProbability ?? 0;
  const rightEye = face.rightEyeOpenProbability ?? 0;
  return leftEye >= EYE_OPEN_THRESHOLD && rightEye >= EYE_OPEN_THRESHOLD;
}

export function isEyesClosed(face: DetectedFace): boolean {
  const leftEye = face.leftEyeOpenProbability ?? 1;
  const rightEye = face.rightEyeOpenProbability ?? 1;
  return leftEye <= EYE_CLOSED_THRESHOLD && rightEye <= EYE_CLOSED_THRESHOLD;
}

export function isLookingLeft(face: DetectedFace): boolean {
  const yawAngle = face.yawAngle ?? 0;
  return yawAngle <= -TURN_THRESHOLD_DEGREES;
}

export function isLookingRight(face: DetectedFace): boolean {
  const yawAngle = face.yawAngle ?? 0;
  return yawAngle >= TURN_THRESHOLD_DEGREES;
}

export function isSmiling(face: DetectedFace): boolean {
  return (face.smilingProbability ?? 0) >= SMILE_THRESHOLD;
}