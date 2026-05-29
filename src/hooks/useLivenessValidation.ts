import { useEffect, useState } from 'react';
import type {
  DetectedFace,
  LivenessStepId,
  LivenessStepState,
} from '../types/faceVerification';
import {
  LIVENESS_STEPS,
  isEyesClosed,
  isEyesOpen,
  isLookingLeft,
  isLookingRight,
  isSmiling,
} from '../utils/faceVerification';

type BlinkPhase = 'waiting-open' | 'waiting-close' | 'waiting-reopen';

function markStepComplete(
  stepId: LivenessStepId,
  completedStepIds: LivenessStepId[],
): LivenessStepId[] {
  if (completedStepIds.includes(stepId)) {
    return completedStepIds;
  }

  return [...completedStepIds, stepId];
}

function buildSteps(completedStepIds: LivenessStepId[]): LivenessStepState[] {
  return LIVENESS_STEPS.map((step, index) => ({
    id: step.id,
    title: step.title,
    instruction: step.instruction,
    completed: completedStepIds.includes(step.id),
    active: completedStepIds.length === index,
  }));
}

export function useLivenessValidation(face: DetectedFace | null) {
  const [completedStepIds, setCompletedStepIds] = useState<LivenessStepId[]>([]);
  const [blinkPhase, setBlinkPhase] = useState<BlinkPhase>('waiting-open');

  const currentStep = LIVENESS_STEPS[completedStepIds.length] ?? null;
  const stepStates = buildSteps(completedStepIds);
  const currentInstruction = currentStep?.instruction ?? 'Hold still while we capture the final image.';
  const completedCount = completedStepIds.length;
  const isComplete = completedCount === LIVENESS_STEPS.length;
  const progress = Math.round((completedCount / LIVENESS_STEPS.length) * 100);

  useEffect(() => {
    if (!face || !currentStep) {
      return;
    }

    if (currentStep.id === 'blink') {
      if (blinkPhase === 'waiting-open' && isEyesOpen(face)) {
        setBlinkPhase('waiting-close');
        return;
      }

      if (blinkPhase === 'waiting-close' && isEyesClosed(face)) {
        setBlinkPhase('waiting-reopen');
        return;
      }

      if (blinkPhase === 'waiting-reopen' && isEyesOpen(face)) {
        setCompletedStepIds(previous => markStepComplete('blink', previous));
      }

      return;
    }

    if (currentStep.id === 'turn-left' && isLookingLeft(face)) {
      setCompletedStepIds(previous => markStepComplete('turn-left', previous));
      return;
    }

    if (currentStep.id === 'turn-right' && isLookingRight(face)) {
      setCompletedStepIds(previous => markStepComplete('turn-right', previous));
      return;
    }

    if (currentStep.id === 'smile' && isSmiling(face)) {
      setCompletedStepIds(previous => markStepComplete('smile', previous));
    }
  }, [blinkPhase, currentStep, face]);

  useEffect(() => {
    if (currentStep?.id !== 'blink') {
      setBlinkPhase('waiting-open');
    }
  }, [currentStep?.id]);

  function resetLiveness(): void {
    setCompletedStepIds([]);
    setBlinkPhase('waiting-open');
  }

  return {
    currentInstruction,
    currentStep,
    completedCount,
    isComplete,
    progress,
    resetLiveness,
    stepStates,
  };
}