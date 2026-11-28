import AsyncStorage from '@react-native-async-storage/async-storage';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  type Auth,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import { Platform } from 'react-native';

export interface FirebaseEnvConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

export function getFirebaseEnvConfig(): FirebaseEnvConfig {
  return {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim() ?? '',
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() ?? '',
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim() ?? '',
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() ?? '',
    messagingSenderId:
      process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() ?? '',
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim() ?? '',
  };
}

export function isFirebaseConfigured(): boolean {
  const cfg = getFirebaseEnvConfig();
  return Boolean(
    cfg.apiKey &&
      cfg.projectId &&
      cfg.appId &&
      !cfg.apiKey.startsWith('your_') &&
      !cfg.projectId.startsWith('your-')
  );
}

export function getGoogleOAuthClientIds(): {
  webClientId: string;
  iosClientId: string;
  androidClientId: string;
} {
  return {
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ?? '',
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() ?? '',
    androidClientId:
      process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim() ?? '',
  };
}

let cachedApp: FirebaseApp | null = null;
let cachedAuth: Auth | null = null;
let cachedDb: Firestore | null = null;

export function getFirebaseServices(): {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
} | null {
  if (!isFirebaseConfigured()) {
    return null;
  }

  const config = getFirebaseEnvConfig();
  if (!cachedApp) {
    cachedApp = getApps().length === 0 ? initializeApp(config) : getApp();
  }

  if (!cachedAuth) {
    if (Platform.OS === 'web') {
      cachedAuth = getAuth(cachedApp);
    } else {
      try {
        cachedAuth = initializeAuth(cachedApp, {
          persistence: getReactNativePersistence(AsyncStorage),
        });
      } catch {
        cachedAuth = getAuth(cachedApp);
      }
    }
  }

  if (!cachedDb) {
    if (Platform.OS === 'web') {
      cachedDb = getFirestore(cachedApp);
    } else {
      try {
        cachedDb = initializeFirestore(cachedApp, {
          experimentalForceLongPolling: true,
        });
      } catch {
        cachedDb = getFirestore(cachedApp);
      }
    }
  }

  return {
    app: cachedApp,
    auth: cachedAuth,
    db: cachedDb,
  };
}
