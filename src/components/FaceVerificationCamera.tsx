import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import {
  Camera as FaceDetectorCamera,
  type Camera as CameraHandle,
} from 'react-native-vision-camera-face-detector';
import type { DetectedFace } from '../types/faceVerification';

interface FaceVerificationCameraProps {
  device: object | null;
  isActive: boolean;
  isReady: boolean;
  previewHeight: number;
  previewWidth: number;
  onFacesDetected: (faces: DetectedFace[]) => void;
}

export const FaceVerificationCamera = React.forwardRef<CameraHandle, FaceVerificationCameraProps>(
  function FaceVerificationCamera(
    {
      device,
      isActive,
      isReady,
      onFacesDetected,
      previewHeight,
      previewWidth,
    },
    ref,
  ) {
    if (!device) {
      return (
        <View style={styles.placeholder}>
          <ActivityIndicator color="#D4E8FF" />
          <Text style={styles.placeholderText}>Looking for the front camera…</Text>
        </View>
      );
    }

    return (
      <View style={styles.cameraShell}>
        <FaceDetectorCamera
          ref={ref}
          autoMode
          device={device}
          isActive={isActive && isReady}
          onFacesDetected={onFacesDetected}
          photo
          performanceMode="fast"
          runClassifications
          runContours
          runLandmarks
          style={StyleSheet.absoluteFill}
          trackingEnabled
          windowHeight={previewHeight}
          windowWidth={previewWidth}
        />
      </View>
    );
  },
);

const styles = StyleSheet.create({
  cameraShell: {
    flex: 1,
    overflow: 'hidden',
    borderRadius: 32,
    backgroundColor: '#07111A',
  },
  placeholder: {
    flex: 1,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#07111A',
    gap: 12,
  },
  placeholderText: {
    color: '#D4E8FF',
    fontSize: 14,
    fontWeight: '500',
  },
});