import fs from 'node:fs';
import path from 'node:path';
import type { ConfigContext, ExpoConfig } from 'expo/config';

export default ({ config }: ConfigContext): ExpoConfig => {
  const androidGoogleServicesPath = path.resolve(
    __dirname,
    process.env.GOOGLE_SERVICES_JSON ?? './google-services.json'
  );
  const iosGoogleServicesPath = path.resolve(
    __dirname,
    process.env.GOOGLE_SERVICE_INFO_PLIST ?? './GoogleService-Info.plist'
  );

  const hasAndroidGoogleServices = fs.existsSync(androidGoogleServicesPath);
  const hasIosGoogleServices = fs.existsSync(iosGoogleServicesPath);
  const iosUrlScheme =
    process.env.EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME?.trim() ?? '';
  const hasValidIosUrlScheme = iosUrlScheme.startsWith(
    'com.googleusercontent.apps.'
  );

  const plugins: NonNullable<ExpoConfig['plugins']> = [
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
  ];

  if (hasValidIosUrlScheme) {
    plugins.push([
      '@react-native-google-signin/google-signin',
      { iosUrlScheme },
    ]);
  } else if (hasAndroidGoogleServices && hasIosGoogleServices) {
    plugins.push('@react-native-google-signin/google-signin');
  }

  const existingUrlTypes = Array.isArray(config.ios?.infoPlist?.CFBundleURLTypes)
    ? config.ios.infoPlist.CFBundleURLTypes
    : [];
  const manualIosUrlTypes =
    !hasIosGoogleServices && hasValidIosUrlScheme
      ? [...existingUrlTypes, { CFBundleURLSchemes: [iosUrlScheme] }]
      : existingUrlTypes;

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
        UIDesignRequiresCompatibility: true,
        NSPhotoLibraryAddUsageDescription:
          'Ứng dụng cần quyền lưu trữ để xuất và chia sẻ phiếu cân PDF/Excel.',
        ...(manualIosUrlTypes.length > 0
          ? { CFBundleURLTypes: manualIosUrlTypes }
          : {}),
      },
      ...(hasIosGoogleServices
        ? { googleServicesFile: './GoogleService-Info.plist' }
        : {}),
    },
    android: {
      package: 'com.aistudio.cannongsan.agri',
      versionCode: 2,
      softwareKeyboardLayoutMode: 'resize',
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
    plugins,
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
