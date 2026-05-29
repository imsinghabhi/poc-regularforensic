import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { LivenessStepState } from '../types/faceVerification';

interface LivenessProgressProps {
  currentInstruction: string;
  progress: number;
  stepStates: LivenessStepState[];
}

export function LivenessProgress({ currentInstruction, progress, stepStates }: LivenessProgressProps) {
  return (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.label}>Liveness check</Text>
          <Text style={styles.title}>{currentInstruction}</Text>
        </View>
        <Text style={styles.progressText}>{progress}%</Text>
      </View>

      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress}%` }]} />
      </View>

      <View style={styles.stepsWrap}>
        {stepStates.map(step => (
          <View key={step.id} style={styles.stepRow}>
            <View
              style={[
                styles.stepDot,
                step.completed
                  ? styles.stepDotDone
                  : step.active
                    ? styles.stepDotActive
                    : styles.stepDotIdle,
              ]}
            />
            <View style={styles.stepTextWrap}>
              <Text style={styles.stepTitle}>{step.title}</Text>
              <Text style={styles.stepInstruction}>{step.instruction}</Text>
            </View>
            <Text style={styles.stepStatus}>{step.completed ? 'Done' : step.active ? 'Now' : 'Pending'}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 28,
    backgroundColor: '#0B1723',
    borderWidth: 1,
    borderColor: 'rgba(122, 162, 255, 0.16)',
    padding: 18,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 16,
  },
  label: {
    color: '#89B3FF',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  title: {
    color: '#F4F8FF',
    fontSize: 16,
    fontWeight: '700',
    marginTop: 6,
    lineHeight: 22,
  },
  progressText: {
    color: '#57D191',
    fontSize: 18,
    fontWeight: '800',
  },
  progressTrack: {
    height: 10,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#57D191',
  },
  stepsWrap: {
    gap: 12,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  stepDotDone: {
    backgroundColor: '#57D191',
  },
  stepDotActive: {
    backgroundColor: '#78B8FF',
  },
  stepDotIdle: {
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  stepTextWrap: {
    flex: 1,
  },
  stepTitle: {
    color: '#F4F8FF',
    fontSize: 14,
    fontWeight: '700',
  },
  stepInstruction: {
    color: '#9FB3C8',
    fontSize: 12,
    marginTop: 2,
  },
  stepStatus: {
    color: '#B7C9DD',
    fontSize: 12,
    fontWeight: '700',
  },
});