import {
  GoogleSignin,
  isCancelledResponse,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import {
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signOut,
  type Auth,
  type AuthProvider,
  type User,
  type UserCredential,
} from 'firebase/auth';
import { Platform } from 'react-native';
import {
  getFirebaseServices,
  getGoogleOAuthClientIds,
  getGoogleSignInIssues,
  isFirebaseConfigured,
} from '@/services/firebase/config';
import type { CloudUserProfile } from '@/types/weighing';

let googleConfigured = false;

export function configureGoogleSignIn(): void {
  if (Platform.OS === 'web' || googleConfigured) {
    return;
  }
  const { webClientId, iosClientId } = getGoogleOAuthClientIds();
  if (!webClientId) {
    return;
  }
  GoogleSignin.configure({
    webClientId,
    iosClientId: iosClientId || undefined,
    offlineAccess: false,
    profileImageSize: 160,
  });
  googleConfigured = true;
}

function toCloudProfile(
  user: User,
  lastSyncTime = 0,
  autoSync = true
): CloudUserProfile {
  return {
    uid: user.uid,
    email: user.email ?? '',
    displayName:
      user.displayName?.trim() ||
      (user.email ? user.email.split('@')[0]! : 'Nông Dân Việt'),
    photoUrl: user.photoURL,
    lastSyncTime,
    autoSync,
    provider: 'google',
  };
}

export function mapFirebaseAuthError(error: unknown): string {
  if (isErrorWithCode(error)) {
    switch (error.code) {
      case statusCodes.SIGN_IN_CANCELLED:
        return 'Bạn đã hủy đăng nhập Google.';
      case statusCodes.IN_PROGRESS:
        return 'Quá trình đăng nhập đang diễn ra, vui lòng đợi.';
      case statusCodes.PLAY_SERVICES_NOT_AVAILABLE:
        return 'Thiết bị chưa cài đặt hoặc cần cập nhật Google Play Services.';
      case statusCodes.SIGN_IN_REQUIRED:
        return 'Phiên đăng nhập Google đã hết hạn. Vui lòng đăng nhập lại.';
    }
  }

  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/user-disabled':
      return 'Tài khoản Google này đã bị vô hiệu hóa.';
    case 'auth/user-token-expired':
    case 'auth/invalid-user-token':
    case 'auth/requires-recent-login':
      return 'Phiên xác thực đã hết hạn. Vui lòng đăng nhập lại.';
    case 'auth/network-request-failed':
      return 'Không có kết nối mạng. Vui lòng thử lại khi có Internet.';
    case 'auth/popup-closed-by-user':
      return 'Bạn đã đóng cửa sổ đăng nhập Google.';
    case 'auth/account-exists-with-different-credential':
      return 'Email này đã liên kết với phương thức đăng nhập khác.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'Đăng nhập Google thất bại. Vui lòng thử lại.';
  }
}

export function subscribeFirebaseAuth(
  onChange: (user: CloudUserProfile | null) => void
): () => void {
  const services = getFirebaseServices();
  if (!services) {
    onChange(null);
    return () => {};
  }
  return onAuthStateChanged(services.auth, (user) => {
    onChange(user ? toCloudProfile(user) : null);
  });
}

export async function signInWithGoogleAccount(): Promise<CloudUserProfile> {
  if (!isFirebaseConfigured()) {
    throw new Error(
      'Chưa cấu hình Firebase (.env). Vui lòng thêm EXPO_PUBLIC_FIREBASE_*.'
    );
  }

  const googleIssues = getGoogleSignInIssues();
  if (googleIssues.length > 0) {
    throw new Error(`Chưa đủ cấu hình Google Sign-In: ${googleIssues.join(', ')}`);
  }

  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Không thể khởi tạo Firebase Auth.');
  }

  if (Platform.OS === 'web') {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const webAuth = (await import('firebase/auth')) as unknown as {
      signInWithPopup: (
        auth: Auth,
        provider: AuthProvider
      ) => Promise<UserCredential>;
    };
    const result = await webAuth.signInWithPopup(services.auth, provider);
    return toCloudProfile(result.user);
  }

  configureGoogleSignIn();
  if (Platform.OS === 'android') {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
  }

  const response = await GoogleSignin.signIn();
  if (isCancelledResponse(response)) {
    throw new Error('Bạn đã hủy đăng nhập Google.');
  }
  if (!isSuccessResponse(response)) {
    throw new Error('Không nhận được thông tin đăng nhập từ Google.');
  }

  const idToken = response.data.idToken;
  if (!idToken) {
    throw new Error(
      'Không nhận được Google ID Token. Kiểm tra EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID.'
    );
  }

  const credential = GoogleAuthProvider.credential(idToken);
  const firebaseResult = await signInWithCredential(services.auth, credential);
  return toCloudProfile(firebaseResult.user);
}

export async function signOutFirebase(): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;

  if (Platform.OS !== 'web') {
    try {
      configureGoogleSignIn();
      await GoogleSignin.signOut();
    } catch {
      // Ignore if already signed out on Google SDK
    }
  }
  await signOut(services.auth);
}
