import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { FaceValidationResult } from '../types/faceVerification';

interface FaceGuideOverlayProps {
  validation: FaceValidationResult;
  height: number;
  width: number;
}

export function FaceGuideOverlay({ validation, height, width }: FaceGuideOverlayProps) {
  const guideSize = Math.min(width * 0.68, height * 0.54);
  const guideLeft = (width - guideSize) / 2;
  const guideTop = (height - guideSize) / 2 - 8;
  const guideStyle = {
    borderColor:
      validation.status === 'ok' ? '#57D191' : 'rgba(255, 255, 255, 0.86)',
    height: guideSize,
    left: guideLeft,
    top: guideTop,
    width: guideSize,
  };
  const faceBoxStyle = validation.box
    ? {
        borderColor:
          validation.status === 'ok' ? '#57D191' : '#78B8FF',
        height: validation.box.height,
        left: validation.box.x,
        top: validation.box.y,
        width: validation.box.width,
      }
    : null;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View style={styles.dimOverlay} />
      <View style={[styles.faceGuide, guideStyle]} />
      {faceBoxStyle ? <View style={[styles.faceBox, faceBoxStyle]} /> : null}
      <View style={styles.labelWrap}>
        <Text style={styles.labelTitle}>Face guide</Text>
        <Text style={styles.labelText}>{validation.message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dimOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(4, 9, 15, 0.18)',
  },
  faceGuide: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 2,
    backgroundColor: 'rgba(6, 16, 24, 0.12)',
  },
  faceBox: {
    position: 'absolute',
    borderRadius: 24,
    borderWidth: 2,
    backgroundColor: 'rgba(78, 160, 255, 0.08)',
  },
  labelWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(6, 16, 24, 0.72)',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  labelTitle: {
    color: '#A5C7FF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  labelText: {
    color: '#F4F8FF',
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
  },
});