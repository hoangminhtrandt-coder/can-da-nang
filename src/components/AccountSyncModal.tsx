import { MaterialIcons } from '@expo/vector-icons';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useWeighing } from '@/context/WeighingContext';
import { getGoogleOAuthClientIds } from '@/services/firebase/config';
import { CurrencyUtils } from '@/utils/currency';

WebBrowser.maybeCompleteAuthSession();

interface AccountSyncModalProps {
  visible: boolean;
  unsyncedCount: number;
  totalTicketCount: number;
  onDismiss: () => void;
}

function GoogleSignInButton({
  onToken,
}: {
  onToken: (idToken: string) => Promise<boolean>;
}) {
  const { colors } = useWeighing();
  const ids = getGoogleOAuthClientIds();
  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    webClientId: ids.webClientId || undefined,
    iosClientId: ids.iosClientId || undefined,
    androidClientId: ids.androidClientId || undefined,
  });

  useEffect(() => {
    if (response?.type === 'success') {
      const idToken = response.params?.id_token;
      if (idToken) {
        void onToken(idToken);
      }
    }
  }, [response, onToken]);

  return (
    <Pressable
      disabled={!request}
      onPress={() => void promptAsync()}
      style={[
        styles.googleBtn,
        {
          borderColor: colors.outlineVariant,
          backgroundColor: colors.surface,
          opacity: request ? 1 : 0.6,
        },
      ]}
    >
      <MaterialIcons name="account-circle" size={20} color="#4285F4" />
      <Text style={[styles.googleBtnText, { color: colors.textPrimary }]}>
        Đăng nhập bằng Google
      </Text>
    </Pressable>
  );
}

export function AccountSyncModal({
  visible,
  unsyncedCount,
  totalTicketCount,
  onDismiss,
}: AccountSyncModalProps) {
  const {
    colors,
    currentUser,
    syncState,
    isFirebaseReady,
    setAutoSync,
    signInEmail,
    registerEmail,
    sendPasswordReset,
    signInGoogleToken,
    signOutCloud,
    performCloudSync,
    restoreFromCloud,
    resetSyncState,
  } = useWeighing();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [localHint, setLocalHint] = useState<string | null>(null);

  const googleIds = getGoogleOAuthClientIds();
  const hasGoogleOAuth = Boolean(
    googleIds.webClientId || googleIds.iosClientId || googleIds.androidClientId
  );

  const isSyncing = syncState.status === 'syncing';

  const handleClose = () => {
    resetSyncState();
    onDismiss();
  };

  const handleAuthSubmit = async () => {
    setLocalHint(null);
    if (!email.trim() || !password) {
      setLocalHint('Vui lòng nhập đầy đủ Email và Mật khẩu.');
      return;
    }
    if (mode === 'login') {
      await signInEmail(email, password);
    } else {
      await registerEmail(email, password, displayName);
    }
  };

  const handleForgotPassword = async () => {
    setLocalHint(null);
    if (!email.trim()) {
      setLocalHint('Nhập Email trước khi yêu cầu đặt lại mật khẩu.');
      return;
    }
    await sendPasswordReset(email);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <MaterialIcons name="cloud-sync" size={26} color={colors.primary} />
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                Firebase Auth &amp; Firestore
              </Text>
            </View>
            <Pressable onPress={handleClose} hitSlop={10}>
              <MaterialIcons
                name="close"
                size={24}
                color={colors.textSecondary}
              />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {!isFirebaseReady && (
              <View
                style={[
                  styles.noticeBox,
                  { backgroundColor: colors.secondaryContainer },
                ]}
              >
                <Text
                  style={[
                    styles.noticeTitle,
                    { color: colors.onSecondaryContainer },
                  ]}
                >
                  Chế độ ngoại tuyến (Chưa nạp cấu hình Firebase)
                </Text>
                <Text
                  style={[
                    styles.noticeText,
                    { color: colors.onSecondaryContainer },
                  ]}
                >
                  Ứng dụng vẫn cân hàng và lưu SQLite cục bộ 100%. Để đồng bộ
                  Firebase Auth &amp; Firestore giữa Android và iOS, hãy thêm biến
                  EXPO_PUBLIC_FIREBASE_* vào tệp .env hoặc GitHub Secret ENV_FILE.
                </Text>
              </View>
            )}

            {currentUser === null ? (
              <View style={{ gap: 10 }}>
                <View
                  style={[
                    styles.infoCard,
                    { backgroundColor: colors.primaryContainer },
                  ]}
                >
                  <Text
                    style={[
                      styles.infoTitle,
                      { color: colors.onPrimaryContainer },
                    ]}
                  >
                    Đăng nhập để đồng bộ Android &amp; iOS:
                  </Text>
                  <Text
                    style={[
                      styles.infoBody,
                      { color: colors.onPrimaryContainer },
                    ]}
                  >
                    • Lưu trữ phiếu cân an toàn trên Cloud Firestore{'\n'}•
                    Đồng bộ 2 chiều theo thời gian thực giữa nhiều thiết bị{'\n'}
                    • Hoạt động 100% ngoại tuyến ngoài ruộng khi mất sóng
                  </Text>
                </View>

                <View
                  style={[
                    styles.segmentWrap,
                    { backgroundColor: colors.surfaceVariant },
                  ]}
                >
                  <Pressable
                    onPress={() => setMode('login')}
                    style={[
                      styles.segmentBtn,
                      mode === 'login' && { backgroundColor: colors.primary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        {
                          color:
                            mode === 'login' ? '#FFFFFF' : colors.textSecondary,
                        },
                      ]}
                    >
                      Đăng nhập
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setMode('register')}
                    style={[
                      styles.segmentBtn,
                      mode === 'register' && { backgroundColor: colors.primary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.segmentText,
                        {
                          color:
                            mode === 'register'
                              ? '#FFFFFF'
                              : colors.textSecondary,
                        },
                      ]}
                    >
                      Đăng ký mới
                    </Text>
                  </Pressable>
                </View>

                {mode === 'register' && (
                  <TextInput
                    value={displayName}
                    onChangeText={setDisplayName}
                    placeholder="Họ tên / Tên vựa nông sản"
                    placeholderTextColor={colors.outline}
                    style={[
                      styles.input,
                      {
                        color: colors.textPrimary,
                        backgroundColor: colors.background,
                        borderColor: colors.outlineVariant,
                      },
                    ]}
                  />
                )}

                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email tài khoản Firebase"
                  placeholderTextColor={colors.outline}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  style={[
                    styles.input,
                    {
                      color: colors.textPrimary,
                      backgroundColor: colors.background,
                      borderColor: colors.outlineVariant,
                    },
                  ]}
                />

                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Mật khẩu (ít nhất 6 ký tự)"
                  placeholderTextColor={colors.outline}
                  secureTextEntry
                  style={[
                    styles.input,
                    {
                      color: colors.textPrimary,
                      backgroundColor: colors.background,
                      borderColor: colors.outlineVariant,
                    },
                  ]}
                />

                {localHint && (
                  <Text style={[styles.errorText, { color: colors.error }]}>
                    {localHint}
                  </Text>
                )}

                <Pressable
                  disabled={isSyncing}
                  onPress={() => {
                    void handleAuthSubmit();
                  }}
                  style={[
                    styles.primaryBtn,
                    {
                      backgroundColor: colors.primary,
                      opacity: isSyncing ? 0.6 : 1,
                    },
                  ]}
                >
                  {isSyncing ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <MaterialIcons name="login" size={20} color="#FFFFFF" />
                      <Text style={styles.primaryBtnText}>
                        {mode === 'login'
                          ? 'ĐĂNG NHẬP FIREBASE'
                          : 'TẠO TÀI KHOẢN & ĐỒNG BỘ'}
                      </Text>
                    </>
                  )}
                </Pressable>

                {mode === 'login' && (
                  <Pressable
                    onPress={() => {
                      void handleForgotPassword();
                    }}
                    style={{ alignSelf: 'flex-end', paddingVertical: 2 }}
                  >
                    <Text style={{ color: colors.tertiary, fontSize: 13 }}>
                      Quên mật khẩu?
                    </Text>
                  </Pressable>
                )}

                {hasGoogleOAuth && (
                  <GoogleSignInButton onToken={signInGoogleToken} />
                )}
              </View>
            ) : (
              <View style={{ gap: 12 }}>
                <View
                  style={[
                    styles.userCard,
                    {
                      backgroundColor: colors.primaryContainer,
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <View
                    style={[styles.avatar, { backgroundColor: colors.primary }]}
                  >
                    <Text style={styles.avatarText}>
                      {currentUser.displayName.slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Text
                        style={[
                          styles.userName,
                          { color: colors.onPrimaryContainer },
                        ]}
                      >
                        {currentUser.displayName}
                      </Text>
                      <MaterialIcons
                        name="verified"
                        size={16}
                        color={colors.primary}
                      />
                    </View>
                    <Text
                      style={[
                        styles.userEmail,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {currentUser.email}
                    </Text>
                    {currentUser.lastSyncTime > 0 && (
                      <Text style={[styles.syncTime, { color: colors.outline }]}>
                        Đồng bộ gần nhất:{' '}
                        {CurrencyUtils.formatDate(currentUser.lastSyncTime)}
                      </Text>
                    )}
                  </View>
                </View>

                <View
                  style={[
                    styles.statsRow,
                    { backgroundColor: colors.surfaceVariant },
                  ]}
                >
                  <View>
                    <Text
                      style={[
                        styles.statLabel,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Tổng phiếu trên máy
                    </Text>
                    <Text style={[styles.statVal, { color: colors.textPrimary }]}>
                      {totalTicketCount} phiếu
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text
                      style={[
                        styles.statLabel,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Chờ đồng bộ lên Cloud
                    </Text>
                    <Text
                      style={[
                        styles.statVal,
                        {
                          color:
                            unsyncedCount > 0
                              ? colors.secondary
                              : colors.success,
                        },
                      ]}
                    >
                      {unsyncedCount} phiếu
                    </Text>
                  </View>
                </View>

                <View style={styles.switchRow}>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.switchTitle, { color: colors.textPrimary }]}
                    >
                      Tự động đồng bộ Firestore
                    </Text>
                    <Text
                      style={[styles.switchSub, { color: colors.textSecondary }]}
                    >
                      Tự đẩy dữ liệu mỗi khi cân hoặc chỉnh sửa phiếu
                    </Text>
                  </View>
                  <Switch
                    value={currentUser.autoSync}
                    onValueChange={(val) => {
                      void setAutoSync(val);
                    }}
                    trackColor={{
                      false: colors.outlineVariant,
                      true: colors.primary,
                    }}
                  />
                </View>

                <Pressable
                  disabled={isSyncing}
                  onPress={() => {
                    void performCloudSync();
                  }}
                  style={[
                    styles.primaryBtn,
                    {
                      backgroundColor: colors.primary,
                      opacity: isSyncing ? 0.6 : 1,
                    },
                  ]}
                >
                  <MaterialIcons name="cloud-upload" size={20} color="#FFFFFF" />
                  <Text style={styles.primaryBtnText}>
                    {unsyncedCount > 0
                      ? `ĐỒNG BỘ ${unsyncedCount} PHIẾU LÊN FIRESTORE`
                      : 'ĐỒNG BỘ 2 CHIỀU NGAY'}
                  </Text>
                </Pressable>

                <Pressable
                  disabled={isSyncing}
                  onPress={() => {
                    void restoreFromCloud();
                  }}
                  style={[
                    styles.outlineBtn,
                    { borderColor: colors.tertiary },
                  ]}
                >
                  <Text style={{ color: colors.tertiary, fontWeight: '700' }}>
                    Khôi phục &amp; Gộp dữ liệu từ Firestore
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    void signOutCloud();
                  }}
                  style={[styles.outlineBtn, { borderColor: colors.error }]}
                >
                  <Text style={{ color: colors.error, fontWeight: '700' }}>
                    Đăng xuất tài khoản
                  </Text>
                </Pressable>
              </View>
            )}

            {syncState.status === 'syncing' && (
              <View style={styles.statusBox}>
                <Text style={[styles.statusMsg, { color: colors.primary }]}>
                  {syncState.message}
                </Text>
                <View
                  style={[
                    styles.progressTrack,
                    { backgroundColor: colors.surfaceVariant },
                  ]}
                >
                  <View
                    style={[
                      styles.progressFill,
                      {
                        backgroundColor: colors.primary,
                        width: `${Math.round(syncState.progress * 100)}%`,
                      },
                    ]}
                  />
                </View>
              </View>
            )}

            {syncState.status === 'success' && (
              <View
                style={[
                  styles.feedbackRow,
                  { backgroundColor: colors.primaryContainer },
                ]}
              >
                <MaterialIcons
                  name="check-circle"
                  size={18}
                  color={colors.success}
                />
                <Text style={[styles.feedbackText, { color: colors.primary }]}>
                  {syncState.message}
                </Text>
              </View>
            )}

            {syncState.status === 'error' && (
              <View
                style={[
                  styles.feedbackRow,
                  { backgroundColor: colors.errorContainer },
                ]}
              >
                <MaterialIcons name="error" size={18} color={colors.error} />
                <Text style={[styles.feedbackText, { color: colors.error }]}>
                  {syncState.errorMessage}
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'center',
    padding: 16,
  },
  card: { borderRadius: 20, padding: 18, maxHeight: '88%' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 18, fontWeight: '800' },
  noticeBox: { borderRadius: 12, padding: 12, marginBottom: 12 },
  noticeTitle: { fontSize: 13, fontWeight: '800', marginBottom: 4 },
  noticeText: { fontSize: 12, lineHeight: 17 },
  infoCard: { borderRadius: 12, padding: 12 },
  infoTitle: { fontSize: 13, fontWeight: '800', marginBottom: 4 },
  infoBody: { fontSize: 12, lineHeight: 18 },
  segmentWrap: { flexDirection: 'row', borderRadius: 10, padding: 4 },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  segmentText: { fontSize: 13, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
  },
  errorText: { fontSize: 12, fontWeight: '600' },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  googleBtn: {
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  googleBtnText: { fontSize: 14, fontWeight: '700' },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  userName: { fontSize: 15, fontWeight: '800' },
  userEmail: { fontSize: 12 },
  syncTime: { fontSize: 11, marginTop: 2 },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    borderRadius: 12,
  },
  statLabel: { fontSize: 11 },
  statVal: { fontSize: 15, fontWeight: '800', marginTop: 2 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  switchTitle: { fontSize: 14, fontWeight: '700' },
  switchSub: { fontSize: 12 },
  outlineBtn: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusBox: { marginTop: 12, gap: 6 },
  statusMsg: { fontSize: 12, fontWeight: '600' },
  progressTrack: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progressFill: { height: 6 },
  feedbackRow: {
    marginTop: 12,
    borderRadius: 10,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  feedbackText: { flex: 1, fontSize: 12, fontWeight: '600' },
});
