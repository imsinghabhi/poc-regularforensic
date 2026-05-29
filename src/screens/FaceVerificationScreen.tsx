import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Camera as FaceDetectorCamera,
  type Camera as CameraHandle,
} from 'react-native-vision-camera-face-detector';
import { useCameraDevice } from 'react-native-vision-camera';
import { FaceGuideOverlay } from '../components/FaceGuideOverlay';
import { FaceVerificationCamera } from '../components/FaceVerificationCamera';
import { LivenessProgress } from '../components/LivenessProgress';
import { useFaceDetection } from '../hooks/useFaceDetection';
import { useLivenessValidation } from '../hooks/useLivenessValidation';
import type { DetectedFace, VerificationResult } from '../types/faceVerification';
import { calculateConfidenceScore, toFileUri } from '../utils/faceVerification';

interface FaceVerificationScreenProps {
  onVerificationComplete?: (result: VerificationResult) => void;
}

type PermissionState = 'idle' | 'requesting' | 'granted' | 'denied';

function isPermissionGranted(status: string): boolean {
  return status === 'granted' || status === 'authorized';
}

export function FaceVerificationScreen({ onVerificationComplete }: FaceVerificationScreenProps) {
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const cameraRef = useRef<CameraHandle | null>(null);
  const device = useCameraDevice('front');

  const [permissionState, setPermissionState] = useState<PermissionState>('idle');
  const [faces, setFaces] = useState<DetectedFace[]>([]);
  const [previewSize, setPreviewSize] = useState({ width: 0, height: 0 });
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);

  const previewWidth = Math.max(0, previewSize.width || screenWidth - 32);
  const previewHeight = Math.max(0, previewSize.height || Math.round(previewWidth * 1.28));

  const validation = useFaceDetection(faces, previewWidth, previewHeight);
  const liveness = useLivenessValidation(validation.face);

  async function requestPermission(): Promise<void> {
    setPermissionState('requesting');
    setCaptureError(null);

    try {
      const status = await FaceDetectorCamera.requestCameraPermission();
      setPermissionState(isPermissionGranted(String(status)) ? 'granted' : 'denied');
    } catch {
      setPermissionState('denied');
    }
  }

  useEffect(() => {
    requestPermission();
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function captureVerifiedImage(): Promise<void> {
      if (
        !validation.face ||
        !liveness.isComplete ||
        permissionState !== 'granted' ||
        !device ||
        isCapturing ||
        verificationResult
      ) {
        return;
      }

      setIsCapturing(true);
      setCaptureError(null);

      try {
        const photo = await cameraRef.current?.takePhoto({ flash: 'off' });

        if (!photo?.path) {
          throw new Error('Could not capture the final photo.');
        }

        const result: VerificationResult = {
          success: true,
          confidenceScore: calculateConfidenceScore(validation, liveness.completedCount),
          imageUri: toFileUri(photo.path),
          timestamp: new Date().toISOString(),
        };

        if (cancelled) {
          return;
        }

        setVerificationResult(result);
        onVerificationComplete?.(result);
      } catch (error) {
        if (!cancelled) {
          setCaptureError(
            error instanceof Error
              ? error.message
              : 'Unable to capture the verified face image.',
          );
        }
      } finally {
        if (!cancelled) {
          setIsCapturing(false);
        }
      }
    }

    captureVerifiedImage();

    return () => {
      cancelled = true;
    };
  }, [
    device,
    isCapturing,
    liveness.completedCount,
    liveness.isComplete,
    onVerificationComplete,
    permissionState,
    validation,
    verificationResult,
  ]);

  function handleRetry(): void {
    setVerificationResult(null);
    setCaptureError(null);
    setFaces([]);
    liveness.resetLiveness();
    requestPermission();
  }

  const statusMessage =
    validation.status === 'ok' ? liveness.currentInstruction : validation.message;

  const canShowCamera = permissionState === 'granted' && Boolean(device);
  const screenStatus =
    verificationResult != null
      ? 'success'
      : captureError != null
        ? 'error'
        : permissionState === 'requesting'
          ? 'requesting'
          : permissionState === 'denied'
            ? 'permission-denied'
            : 'ready';

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 16,
            paddingBottom: insets.bottom + 24,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <Text style={styles.kicker}>Face verification</Text>
          <Text style={styles.title}>Secure liveness check with face capture</Text>
          <Text style={styles.subtitle}>
            Keep one face inside the guide, then follow each action until the
            final photo is captured automatically.
          </Text>
        </View>

        <View
          onLayout={event => {
            const { width, height } = event.nativeEvent.layout;
            setPreviewSize({ width, height });
          }}
          style={styles.cameraCard}
        >
          {canShowCamera ? (
            <FaceVerificationCamera
              ref={cameraRef}
              device={device}
              isActive={screenStatus === 'ready'}
              isReady={previewWidth > 0 && previewHeight > 0}
              onFacesDetected={setFaces}
              previewHeight={previewHeight}
              previewWidth={previewWidth}
            />
          ) : (
            <View style={styles.placeholderCard}>
              {permissionState === 'requesting' ? (
                <>
                  <ActivityIndicator color="#D4E8FF" size="large" />
                  <Text style={styles.placeholderTitle}>Requesting camera access…</Text>
                </>
              ) : permissionState === 'denied' ? (
                <>
                  <Text style={styles.placeholderTitle}>Camera access required</Text>
                  <Text style={styles.placeholderSubtitle}>
                    Grant camera permission to start face verification.
                  </Text>
                  <Pressable onPress={requestPermission} style={styles.primaryButton}>
                    <Text style={styles.primaryButtonText}>Retry permission</Text>
                  </Pressable>
                </>
              ) : (
                <ActivityIndicator color="#D4E8FF" size="large" />
              )}
            </View>
          )}

          {canShowCamera ? (
            <FaceGuideOverlay
              height={previewHeight}
              validation={validation}
              width={previewWidth}
            />
          ) : null}
        </View>

        <View style={styles.statusCard}>
          <Text style={styles.statusLabel}>Current state</Text>
          <Text style={styles.statusText}>{statusMessage}</Text>

          <View style={styles.statusRow}>
            <Text style={styles.statusMeta}>
              {permissionState === 'granted' ? 'Camera ready' : 'Waiting for camera'}
            </Text>
            <Text style={styles.statusMeta}>
              {validation.status === 'ok'
                ? `${liveness.completedCount}/4 steps`
                : 'Hold steady'}
            </Text>
          </View>
        </View>

        <LivenessProgress
          currentInstruction={liveness.currentInstruction}
          progress={liveness.progress}
          stepStates={liveness.stepStates}
        />

        {(screenStatus === 'capturing' || isCapturing) ? (
          <View style={styles.infoCard}>
            <ActivityIndicator color="#57D191" />
            <Text style={styles.infoText}>Capturing the final verification photo…</Text>
          </View>
        ) : null}

        {captureError ? (
          <View style={[styles.infoCard, styles.errorCard]}>
            <Text style={styles.errorTitle}>Capture failed</Text>
            <Text style={styles.errorText}>{captureError}</Text>
            <Pressable onPress={handleRetry} style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {verificationResult ? (
          <View style={[styles.infoCard, styles.successCard]}>
            <Text style={styles.successTitle}>Verification complete</Text>
            <Text style={styles.successText}>
              Confidence score: {verificationResult.confidenceScore}
            </Text>
            <Text style={styles.successText}>Image URI: {verificationResult.imageUri}</Text>
            <Text style={styles.successText}>Timestamp: {verificationResult.timestamp}</Text>
            <Pressable onPress={handleRetry} style={styles.primaryButton}>
              <Text style={styles.primaryButtonText}>Verify again</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#061018',
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 16,
  },
  header: {
    gap: 10,
  },
  kicker: {
    color: '#89B3FF',
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  title: {
    color: '#F4F8FF',
    fontSize: 30,
    fontWeight: '800',
    lineHeight: 36,
  },
  subtitle: {
    color: '#9FB3C8',
    fontSize: 15,
    lineHeight: 22,
  },
  cameraCard: {
    minHeight: 420,
    aspectRatio: 0.78,
    borderRadius: 32,
    overflow: 'hidden',
    backgroundColor: '#07111A',
    borderWidth: 1,
    borderColor: 'rgba(122, 162, 255, 0.12)',
  },
  placeholderCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#07111A',
    padding: 24,
    gap: 10,
  },
  placeholderTitle: {
    color: '#F4F8FF',
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  placeholderSubtitle: {
    color: '#9FB3C8',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  statusCard: {
    borderRadius: 28,
    backgroundColor: '#0B1723',
    borderWidth: 1,
    borderColor: 'rgba(122, 162, 255, 0.16)',
    padding: 18,
    gap: 10,
  },
  statusLabel: {
    color: '#89B3FF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  statusText: {
    color: '#F4F8FF',
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 22,
  },
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  statusMeta: {
    color: '#9FB3C8',
    fontSize: 12,
    fontWeight: '600',
  },
  infoCard: {
    borderRadius: 24,
    backgroundColor: '#0B1723',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 18,
    gap: 12,
  },
  errorCard: {
    borderColor: 'rgba(255, 121, 121, 0.28)',
    backgroundColor: 'rgba(85, 21, 28, 0.34)',
  },
  successCard: {
    borderColor: 'rgba(87, 209, 145, 0.28)',
    backgroundColor: 'rgba(10, 52, 35, 0.42)',
  },
  infoText: {
    color: '#D4E8FF',
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'center',
  },
  errorTitle: {
    color: '#FFD1D1',
    fontSize: 16,
    fontWeight: '800',
  },
  errorText: {
    color: '#FFDCDC',
    fontSize: 14,
    lineHeight: 20,
  },
  successTitle: {
    color: '#B8F3D0',
    fontSize: 16,
    fontWeight: '800',
  },
  successText: {
    color: '#DDF8EA',
    fontSize: 13,
    lineHeight: 20,
  },
  primaryButton: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: '#57D191',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  primaryButtonText: {
    color: '#04140D',
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryButton: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  secondaryButtonText: {
    color: '#F4F8FF',
    fontSize: 14,
    fontWeight: '800',
  },
});