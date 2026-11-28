import { MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useWeighing } from '@/context/WeighingContext';
import { CurrencyUtils } from '@/utils/currency';

interface AccountSyncModalProps {
  visible: boolean;
  unsyncedCount: number;
  totalTicketCount: number;
  onDismiss: () => void;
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
    isSigningIn,
    syncState,
    isGoogleSignInReady,
    googleConfigIssues,
    setAutoSync,
    signInWithGoogle,
    signOutCloud,
    performCloudSync,
    restoreFromCloud,
    resetSyncState,
  } = useWeighing();

  const isSyncing = syncState.status === 'syncing' || isSigningIn;

  const handleClose = () => {
    resetSyncState();
    onDismiss();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <MaterialIcons name="cloud-sync" size={26} color={colors.primary} />
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                Đồng bộ Google &amp; Firestore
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

          <ScrollView showsVerticalScrollIndicator={false}>
            {currentUser === null ? (
              <View style={{ gap: 12 }}>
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
                    Đăng nhập 1 chạm với Google để:
                  </Text>
                  <Text
                    style={[
                      styles.infoBody,
                      { color: colors.onPrimaryContainer },
                    ]}
                  >
                    • Lưu trữ phiếu cân an toàn trên Cloud Firestore{'\n'}•
                    Đồng bộ tự động giữa các máy Android &amp; iOS{'\n'}• Hoạt
                    động 100% ngoại tuyến ngoài ruộng khi mất sóng
                  </Text>
                </View>

                {!isGoogleSignInReady && (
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
                      Cần bổ sung cấu hình Google Sign-In
                    </Text>
                    {googleConfigIssues.map((issue) => (
                      <Text
                        key={issue}
                        style={[
                          styles.noticeText,
                          { color: colors.onSecondaryContainer },
                        ]}
                      >
                        • {issue}
                      </Text>
                    ))}
                  </View>
                )}

                <Pressable
                  disabled={isSyncing}
                  onPress={() => {
                    void signInWithGoogle();
                  }}
                  style={({ pressed }) => [
                    styles.googleBtn,
                    {
                      backgroundColor: '#FFFFFF',
                      borderColor: colors.outlineVariant,
                      opacity: isSyncing ? 0.65 : pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  {isSigningIn ? (
                    <>
                      <ActivityIndicator color="#1B5E20" />
                      <Text style={styles.googleBtnText}>
                        Đang kết nối Google...
                      </Text>
                    </>
                  ) : (
                    <>
                      <MaterialCommunityIcons
                        name="google"
                        size={22}
                        color="#EA4335"
                      />
                      <Text style={styles.googleBtnText}>
                        Đăng nhập bằng Google
                      </Text>
                    </>
                  )}
                </Pressable>

                <Text
                  style={[styles.securityNote, { color: colors.textSecondary }]}
                >
                  Xác thực an toàn qua Firebase Auth &amp; Google Sign-In. Không
                  cần nhập mật khẩu thủ công.
                </Text>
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
                  {currentUser.photoUrl ? (
                    <Image
                      source={{ uri: currentUser.photoUrl }}
                      style={styles.avatarImage}
                    />
                  ) : (
                    <View
                      style={[
                        styles.avatar,
                        { backgroundColor: colors.primary },
                      ]}
                    >
                      <Text style={styles.avatarText}>
                        {currentUser.displayName.slice(0, 1).toUpperCase()}
                      </Text>
                    </View>
                  )}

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
                    <Text
                      style={[styles.statVal, { color: colors.textPrimary }]}
                    >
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
                  style={[styles.outlineBtn, { borderColor: colors.tertiary }]}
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
                    Đăng xuất tài khoản Google
                  </Text>
                </Pressable>
              </View>
            )}

            {syncState.status === 'syncing' && !isSigningIn && (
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
      </View>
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
  noticeBox: { borderRadius: 12, padding: 12 },
  noticeTitle: { fontSize: 13, fontWeight: '800', marginBottom: 4 },
  noticeText: { fontSize: 12, lineHeight: 17 },
  infoCard: { borderRadius: 12, padding: 12 },
  infoTitle: { fontSize: 13, fontWeight: '800', marginBottom: 4 },
  infoBody: { fontSize: 12, lineHeight: 18 },
  googleBtn: {
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  googleBtnText: {
    color: '#1F1F1F',
    fontSize: 15,
    fontWeight: '700',
  },
  securityNote: {
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 12,
  },
  avatarImage: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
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
