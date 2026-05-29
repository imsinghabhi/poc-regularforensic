import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { FaceVerificationScreen } from './src/screens/FaceVerificationScreen';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      <FaceVerificationScreen />
    </SafeAreaProvider>
  );
}

export default App;
