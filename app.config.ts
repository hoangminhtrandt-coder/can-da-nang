import fs from 'node:fs';
import path from 'node:path';
import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const androidGoogleServicesPath = path.resolve(__dirname, 'google-services.json');
  const iosGoogleServicesPath = path.resolve(__dirname, 'GoogleService-Info.plist');

  const hasAndroidGoogleServices = fs.existsSync(androidGoogleServicesPath);
  const hasIosGoogleServices = fs.existsSync(iosGoogleServicesPath);

  return {
    ...config,
    name: 'CÂN ĐA NĂNG',
    slug: 'can-da-nang',
    version: '2.0.0',
    orientation: 'portrait',
    icon: './assets/images/icon.png',
    scheme: 'candanang',
    userInterfaceStyle: 'automatic',
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.aistudio.cannongsan.agri',
      buildNumber: '1',
      infoPlist: {
        ITSAppUsesNonExemptEncryption: false,
        NSPhotoLibraryAddUsageDescription:
          'Ứng dụng cần quyền lưu trữ để xuất và chia sẻ phiếu cân PDF/Excel.',
      },
      ...(hasIosGoogleServices
        ? { googleServicesFile: './GoogleService-Info.plist' }
        : {}),
    },
    android: {
      package: 'com.aistudio.cannongsan.agri',
      versionCode: 2,
      adaptiveIcon: {
        backgroundColor: '#054E3A',
        foregroundImage: './assets/images/adaptive-icon.png',
      },
      predictiveBackGestureEnabled: false,
      ...(hasAndroidGoogleServices
        ? { googleServicesFile: './google-services.json' }
        : {}),
    },
    web: {
      bundler: 'metro',
      output: 'single',
      favicon: './assets/images/favicon.png',
    },
    plugins: [
      'expo-router',
      'expo-sqlite',
      [
        'expo-audio',
        {
          microphonePermission: false,
          recordAudioAndroid: false,
          enableBackgroundRecording: false,
          enableBackgroundPlayback: false,
        },
      ],
      [
        'expo-splash-screen',
        {
          backgroundColor: '#054E3A',
          image: './assets/images/splash-icon.png',
          imageWidth: 160,
        },
      ],
      'expo-build-properties',
    ],
    experiments: {
      typedRoutes: true,
    },
    extra: {
      appAuthor: 'Design by MinhDev',
      firebaseConfigured: Boolean(
        process.env.EXPO_PUBLIC_FIREBASE_API_KEY &&
          process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID
      ),
      hasAndroidGoogleServices,
      hasIosGoogleServices,
    },
  };
};
