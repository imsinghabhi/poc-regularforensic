/**
 * @format
 */

import React from 'react';
import ReactTestRenderer from 'react-test-renderer';
import App from '../App';

jest.mock('react-native-vision-camera', () => ({
  useCameraDevice: () => ({
    id: 'mock-front-camera',
    position: 'front',
    hasFlash: false,
  }),
}));

jest.mock('react-native-vision-camera-face-detector', () => {
  const ReactMock = require('react');
  const { View } = require('react-native');

  const MockCamera = ReactMock.forwardRef((_props: unknown, ref: React.Ref<View>) => (
    <View ref={ref} />
  ));

  MockCamera.requestCameraPermission = jest.fn(async () => 'granted');

  return {
    Camera: MockCamera,
  };
});

test('renders correctly', async () => {
  await ReactTestRenderer.act(() => {
    ReactTestRenderer.create(<App />);
  });
});
