import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { getFirebaseServices, isFirebaseConfigured } from '@/services/firebase/config';
import type { CloudUserProfile } from '@/types/weighing';

interface StoredSyncPrefs {
  lastSyncTime: number;
  autoSync: boolean;
}

function prefsKey(uid: string): string {
  return `cloud_sync_prefs_${uid}`;
}

export async function loadUserSyncPrefs(uid: string): Promise<StoredSyncPrefs> {
  try {
    const raw = await AsyncStorage.getItem(prefsKey(uid));
    if (!raw) return { lastSyncTime: 0, autoSync: true };
    const parsed = JSON.parse(raw) as Partial<StoredSyncPrefs>;
    return {
      lastSyncTime: Number(parsed.lastSyncTime) || 0,
      autoSync: parsed.autoSync ?? true,
    };
  } catch {
    return { lastSyncTime: 0, autoSync: true };
  }
}

export async function saveUserSyncPrefs(
  uid: string,
  prefs: StoredSyncPrefs
): Promise<void> {
  try {
    await AsyncStorage.setItem(prefsKey(uid), JSON.stringify(prefs));
  } catch {
    // Ignore preference persistence errors
  }
}

async function toCloudProfile(user: User): Promise<CloudUserProfile> {
  const prefs = await loadUserSyncPrefs(user.uid);
  const isGoogle = user.providerData.some((p) => p.providerId === 'google.com');
  return {
    uid: user.uid,
    email: user.email ?? '',
    displayName:
      user.displayName?.trim() ||
      (user.email ? user.email.split('@')[0]! : 'Nông Dân Việt'),
    photoUrl: user.photoURL,
    lastSyncTime: prefs.lastSyncTime,
    autoSync: prefs.autoSync,
    provider: isGoogle ? 'google' : 'password',
  };
}

export function mapFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Địa chỉ email không hợp lệ.';
    case 'auth/user-disabled':
      return 'Tài khoản này đã bị vô hiệu hóa.';
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-credential':
      return 'Email hoặc mật khẩu không chính xác.';
    case 'auth/email-already-in-use':
      return 'Email này đã được đăng ký tài khoản.';
    case 'auth/weak-password':
      return 'Mật khẩu phải có ít nhất 6 ký tự.';
    case 'auth/network-request-failed':
      return 'Không có kết nối mạng. Vui lòng thử lại khi có Internet.';
    case 'auth/too-many-requests':
      return 'Quá nhiều yêu cầu. Vui lòng đợi ít phút rồi thử lại.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'Đăng nhập Firebase thất bại. Vui lòng thử lại.';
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
    if (!user) {
      onChange(null);
      return;
    }
    void toCloudProfile(user).then(onChange);
  });
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<CloudUserProfile> {
  if (!isFirebaseConfigured()) {
    throw new Error(
      'Chưa cấu hình Firebase (.env). Vui lòng thêm EXPO_PUBLIC_FIREBASE_*.'
    );
  }
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Không thể khởi tạo Firebase Auth.');
  }
  const cred = await signInWithEmailAndPassword(
    services.auth,
    email.trim(),
    password
  );
  return toCloudProfile(cred.user);
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string
): Promise<CloudUserProfile> {
  if (!isFirebaseConfigured()) {
    throw new Error(
      'Chưa cấu hình Firebase (.env). Vui lòng thêm EXPO_PUBLIC_FIREBASE_*.'
    );
  }
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Không thể khởi tạo Firebase Auth.');
  }
  const cred = await createUserWithEmailAndPassword(
    services.auth,
    email.trim(),
    password
  );
  const cleanName = displayName.trim();
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName });
  }
  return toCloudProfile(cred.user);
}

export async function sendResetPassword(email: string): Promise<void> {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Chưa cấu hình Firebase (.env).');
  }
  await sendPasswordResetEmail(services.auth, email.trim());
}

export async function signInWithGoogleIdToken(
  idToken: string
): Promise<CloudUserProfile> {
  const services = getFirebaseServices();
  if (!services) {
    throw new Error('Chưa cấu hình Firebase (.env).');
  }
  const credential = GoogleAuthProvider.credential(idToken);
  const result = await signInWithCredential(services.auth, credential);
  return toCloudProfile(result.user);
}

export async function signOutFirebase(): Promise<void> {
  const services = getFirebaseServices();
  if (!services) return;
  await signOut(services.auth);
}
