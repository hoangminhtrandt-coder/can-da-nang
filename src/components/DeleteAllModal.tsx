import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useWeighing } from '@/context/WeighingContext';

interface DeleteAllModalProps {
  visible: boolean;
  onDismiss: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteAllModal({
  visible,
  onDismiss,
  onConfirm,
}: DeleteAllModalProps) {
  const { colors } = useWeighing();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onDismiss}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <View
            style={[styles.iconWrap, { backgroundColor: colors.errorContainer }]}
          >
            <MaterialIcons name="warning" size={28} color={colors.error} />
          </View>
          <Text style={[styles.title, { color: colors.textPrimary }]}>
            Xóa vĩnh viễn tất cả phiếu cân?
          </Text>
          <Text style={[styles.body, { color: colors.textSecondary }]}>
            Thao tác này sẽ xóa toàn bộ phiếu cân và dữ liệu các bao cân trên
            máy (và đồng bộ xóa trên Firestore nếu đã đăng nhập).
          </Text>
          <Text style={[styles.guarantee, { color: colors.error }]}>
            Cam kết: Hệ thống sẽ KHÔNG tự động thêm lại bất kỳ dữ liệu mẫu nào
            sau khi xóa.
          </Text>
          <View style={styles.actions}>
            <Pressable
              onPress={onDismiss}
              style={[
                styles.btn,
                { borderWidth: 1, borderColor: colors.outlineVariant },
              ]}
            >
              <Text style={[styles.btnText, { color: colors.textSecondary }]}>
                Hủy bỏ
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                void onConfirm().then(() => onDismiss());
              }}
              style={[styles.btn, { backgroundColor: colors.error }]}
            >
              <Text style={[styles.btnText, { color: '#FFFFFF' }]}>
                Xóa vĩnh viễn
              </Text>
            </Pressable>
          </View>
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
    padding: 20,
  },
  card: { borderRadius: 18, padding: 20, alignItems: 'center' },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  body: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 8,
  },
  guarantee: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 18,
  },
  actions: { flexDirection: 'row', gap: 10, width: '100%' },
  btn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  btnText: { fontSize: 14, fontWeight: '700' },
});
