import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// SecureStore is the iOS keychain and Android keystore. The web preview has neither.
const web = Platform.OS === 'web';

export const storage = {
  get: async (key: string) => (web ? globalThis.localStorage.getItem(key) : SecureStore.getItemAsync(key)),
  set: async (key: string, value: string) => {
    if (web) globalThis.localStorage.setItem(key, value);
    else await SecureStore.setItemAsync(key, value);
  },
  remove: async (key: string) => {
    if (web) globalThis.localStorage.removeItem(key);
    else await SecureStore.deleteItemAsync(key);
  },
};
