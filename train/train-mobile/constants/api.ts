import { Platform } from 'react-native';

// ✅ Changer uniquement cette ligne quand tu changes de réseau
const API_URL = Platform.OS === 'web'
  ? 'http://localhost:8000'
  : process.env.EXPO_PUBLIC_API_URL || 'http://192.168.43.84:8000';

export default API_URL;