import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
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
  measurementId?: string;
}

export function getFirebaseEnvConfig(): FirebaseEnvConfig {
  const measurementId = process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID?.trim();
  return {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim() ?? '',
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() ?? '',
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim() ?? '',
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() ?? '',
    messagingSenderId:
      process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() ?? '',
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim() ?? '',
    ...(measurementId ? { measurementId } : {}),
  };
}

export function getGoogleOAuthClientIds(): {
  webClientId: string;
  iosClientId: string;
  iosUrlScheme: string;
  androidClientId: string;
} {
  return {
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID?.trim() ?? '',
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID?.trim() ?? '',
    iosUrlScheme:
      process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME?.trim() ?? '',
    androidClientId:
      process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID?.trim() ?? '',
  };
}

export function getFirebaseConfigurationIssues(): string[] {
  const cfg = getFirebaseEnvConfig();
  const issues: string[] = [];

  if (!cfg.apiKey || cfg.apiKey.startsWith('your_')) {
    issues.push('Thiếu EXPO_PUBLIC_FIREBASE_API_KEY');
  }
  if (!cfg.projectId || cfg.projectId.startsWith('your-')) {
    issues.push('Thiếu EXPO_PUBLIC_FIREBASE_PROJECT_ID');
  }
  if (!cfg.appId || cfg.appId.includes('abcdef123456')) {
    issues.push('Thiếu EXPO_PUBLIC_FIREBASE_APP_ID');
  }
  return issues;
}

export function getGoogleSignInIssues(): string[] {
  const issues = getFirebaseConfigurationIssues();
  const google = getGoogleOAuthClientIds();

  if (Platform.OS !== 'web') {
    if (!google.webClientId || google.webClientId.includes('xxxx')) {
      issues.push('Thiếu EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID');
    }
    if (Platform.OS === 'ios') {
      const hasIosPlist = Boolean(
        Constants.expoConfig?.extra?.hasIosGoogleServices
      );
      const hasScheme = google.iosUrlScheme.startsWith(
        'com.googleusercontent.apps.'
      );
      if (!hasIosPlist && !hasScheme) {
        issues.push(
          'Thiếu GoogleService-Info.plist hoặc EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME (cho iOS)'
        );
      }
    }
  }
  return issues;
}

export function isFirebaseConfigured(): boolean {
  return getFirebaseConfigurationIssues().length === 0;
}

export function isGoogleSignInConfigured(): boolean {
  return getGoogleSignInIssues().length === 0;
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
