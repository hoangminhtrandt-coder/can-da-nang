import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardDoneAccessory } from '@/components/KeyboardDoneAccessory';
import { useWeighing } from '@/context/WeighingContext';
import { useKeyboardHeight } from '@/hooks/useKeyboardHeight';
import type { WeighEntry } from '@/types/weighing';
import { CurrencyUtils } from '@/utils/currency';

const QUICK_WEIGHTS = [50, 55, 60, 65, 70] as const;
const CONFIG_KBD_ID = 'weighing_config_kbd_done';
const EDIT_BAG_KBD_ID = 'weighing_edit_bag_kbd_done';

export default function WeighingScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const { height: windowHeight } = useWindowDimensions();
  const tallyScrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const prevBagCountRef = useRef<number>(0);

  const {
    colors,
    getTicketById,
    currentNumpadInput,
    isSoundEnabled,
    toggleSound,
    onDigitClick,
    onDotClick,
    onBackspaceClick,
    onClearClick,
    clearNumpadSilent,
    onQuickAddWeight,
    onSaveBag,
    onUndoLastBag,
    onEditEntry,
    onDeleteEntry,
    updateTicketConfig,
  } = useWeighing();

  const ticketWithEntries = id ? getTicketById(id) : undefined;

  const [showConfigModal, setShowConfigModal] = useState(false);
  const [priceInput, setPriceInput] = useState('');
  const [tareInput, setTareInput] = useState('');
  const [moistureInput, setMoistureInput] = useState('');
  const [depositInput, setDepositInput] = useState('');
  const [laborInput, setLaborInput] = useState('');
  const [bonusInput, setBonusInput] = useState('');

  const [entryToEdit, setEntryToEdit] = useState<WeighEntry | null>(null);
  const [editWeightInput, setEditWeightInput] = useState('');

  useEffect(() => {
    clearNumpadSilent();
  }, [id, clearNumpadSilent]);

  useEffect(() => {
    const bagCount = ticketWithEntries?.bagCount ?? 0;
    if (bagCount > prevBagCountRef.current) {
      setTimeout(() => {
        tallyScrollRef.current?.scrollToEnd({ animated: true });
      }, 60);
    }
    prevBagCountRef.current = bagCount;
  }, [ticketWithEntries?.bagCount]);

  const groupsOf5 = useMemo(() => {
    if (!ticketWithEntries) return [];
    const groups: WeighEntry[][] = [];
    for (let i = 0; i < ticketWithEntries.sortedEntries.length; i += 5) {
      groups.push(ticketWithEntries.sortedEntries.slice(i, i + 5));
    }
    return groups;
  }, [ticketWithEntries]);

  if (!ticketWithEntries) {
    return (
      <View
        style={[
          styles.emptyCenter,
          { backgroundColor: colors.background, paddingTop: insets.top },
        ]}
      >
        <Text style={[styles.emptyText, { color: colors.textPrimary }]}>
          Không tìm thấy thông tin phiếu cân
        </Text>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backPrimaryBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.backPrimaryBtnText}>Quay lại</Text>
        </Pressable>
      </View>
    );
  }

  const t = ticketWithEntries.ticket;

  const openConfig = () => {
    setPriceInput(String(t.unitPrice));
    setTareInput(String(t.tarePerBag));
    setMoistureInput(String(t.moisturePercent));
    setDepositInput(String(t.depositAmount));
    setLaborInput(String(t.laborCost));
    setBonusInput(String(t.bonusAmount));
    setShowConfigModal(true);
  };

  const handleSaveConfig = async () => {
    Keyboard.dismiss();
    const parseVal = (raw: string, fallback: number) => {
      const n = Number.parseFloat(raw.replace(',', '.').trim());
      return Number.isFinite(n) && n >= 0 ? n : fallback;
    };
    await updateTicketConfig(t.id, {
      unitPrice: parseVal(priceInput, t.unitPrice),
      tarePerBag: parseVal(tareInput, t.tarePerBag),
      moisturePercent: parseVal(moistureInput, t.moisturePercent),
      depositAmount: parseVal(depositInput, t.depositAmount),
      laborCost: parseVal(laborInput, t.laborCost),
      bonusAmount: parseVal(bonusInput, t.bonusAmount),
    });
    setShowConfigModal(false);
  };

  const configMaxHeight =
    keyboardHeight > 0
      ? Math.max(240, windowHeight - keyboardHeight - insets.top - 24)
      : windowHeight * 0.84;

  const configModalInner = (
    <Pressable
      style={[
        styles.modalBackdrop,
        Platform.OS === 'android' && keyboardHeight > 0
          ? { paddingBottom: keyboardHeight + 12 }
          : null,
      ]}
      onPress={() => Keyboard.dismiss()}
    >
      <Pressable
        onPress={(e) => e.stopPropagation()}
        style={[
          styles.modalCard,
          { backgroundColor: colors.surface, maxHeight: configMaxHeight },
        ]}
      >
        <View style={styles.modalHeader}>
          <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
            Chỉnh sửa đơn giá &amp; khấu trừ
          </Text>
          {keyboardHeight > 0 && (
            <Pressable
              onPress={() => Keyboard.dismiss()}
              hitSlop={8}
              style={[
                styles.hideKbdPill,
                { backgroundColor: colors.primaryContainer },
              ]}
            >
              <Text style={[styles.hideKbdText, { color: colors.primary }]}>
                Ẩn phím
              </Text>
            </Pressable>
          )}
        </View>

        <ScrollView
          style={{ flexShrink: 1 }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
          showsVerticalScrollIndicator={false}
        >
          <ConfigInput
            label="Đơn giá (đ/kg)"
            value={priceInput}
            onChangeText={setPriceInput}
            accessoryID={CONFIG_KBD_ID}
            colors={colors}
          />
          <ConfigInput
            label="Trừ bì quy định (kg/bao)"
            value={tareInput}
            onChangeText={setTareInput}
            accessoryID={CONFIG_KBD_ID}
            colors={colors}
          />
          <ConfigInput
            label="Trừ độ ẩm (%)"
            value={moistureInput}
            onChangeText={setMoistureInput}
            accessoryID={CONFIG_KBD_ID}
            colors={colors}
          />
          <ConfigInput
            label="Tiền đặt cọc (đ)"
            value={depositInput}
            onChangeText={setDepositInput}
            accessoryID={CONFIG_KBD_ID}
            colors={colors}
          />
          <ConfigInput
            label="Công bốc xếp (đ)"
            value={laborInput}
            onChangeText={setLaborInput}
            accessoryID={CONFIG_KBD_ID}
            colors={colors}
          />
          <ConfigInput
            label="Thưởng thêm (đ)"
            value={bonusInput}
            onChangeText={setBonusInput}
            accessoryID={CONFIG_KBD_ID}
            colors={colors}
          />
        </ScrollView>

        <View style={styles.modalActions}>
          <Pressable
            onPress={() => {
              Keyboard.dismiss();
              setShowConfigModal(false);
            }}
            style={[
              styles.modalBtn,
              { borderColor: colors.outlineVariant, borderWidth: 1 },
            ]}
          >
            <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>
              Hủy
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              void handleSaveConfig();
            }}
            style={[styles.modalBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>
              Lưu cập nhật
            </Text>
          </Pressable>
        </View>
      </Pressable>
    </Pressable>
  );

  const editBagInner = (
    <Pressable
      style={[
        styles.modalBackdrop,
        Platform.OS === 'android' && keyboardHeight > 0
          ? { paddingBottom: keyboardHeight + 12 }
          : null,
      ]}
      onPress={() => Keyboard.dismiss()}
    >
      <Pressable
        onPress={(e) => e.stopPropagation()}
        style={[styles.modalCard, { backgroundColor: colors.surface }]}
      >
        <View style={styles.modalHeader}>
          <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
            Chỉnh sửa Bao #{entryToEdit?.bagIndex}
          </Text>
          {keyboardHeight > 0 && (
            <Pressable
              onPress={() => Keyboard.dismiss()}
              hitSlop={8}
              style={[
                styles.hideKbdPill,
                { backgroundColor: colors.primaryContainer },
              ]}
            >
              <Text style={[styles.hideKbdText, { color: colors.primary }]}>
                Ẩn phím
              </Text>
            </Pressable>
          )}
        </View>

        <ConfigInput
          label="Khối lượng (kg)"
          value={editWeightInput}
          onChangeText={setEditWeightInput}
          accessoryID={EDIT_BAG_KBD_ID}
          autoFocus
          colors={colors}
        />

        <View style={styles.modalActions}>
          <Pressable
            onPress={async () => {
              Keyboard.dismiss();
              if (entryToEdit) {
                await onDeleteEntry(entryToEdit);
              }
              setEntryToEdit(null);
            }}
            style={[
              styles.modalBtn,
              { backgroundColor: colors.errorContainer },
            ]}
          >
            <Text style={{ color: colors.error, fontWeight: '800' }}>
              Xóa bao
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              Keyboard.dismiss();
              setEntryToEdit(null);
            }}
            style={[
              styles.modalBtn,
              { borderColor: colors.outlineVariant, borderWidth: 1 },
            ]}
          >
            <Text style={{ color: colors.textSecondary, fontWeight: '700' }}>
              Đóng
            </Text>
          </Pressable>
          <Pressable
            onPress={async () => {
              Keyboard.dismiss();
              const w = Number.parseFloat(
                editWeightInput.replace(',', '.').trim()
              );
              if (entryToEdit && Number.isFinite(w) && w > 0) {
                await onEditEntry(entryToEdit, w);
              }
              setEntryToEdit(null);
            }}
            style={[styles.modalBtn, { backgroundColor: colors.primary }]}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>
              Cập nhật
            </Text>
          </Pressable>
        </View>
      </Pressable>
    </Pressable>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: colors.primary, paddingTop: insets.top + 8 },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.navBtn}>
          <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>
        <View style={styles.topCenter}>
          <Text style={styles.topTitle} numberOfLines={1}>
            {t.title}
          </Text>
          <Text style={styles.topSub} numberOfLines={1}>
            {t.customerName} • {t.commodityType} •{' '}
            {CurrencyUtils.formatMoneyRaw(t.unitPrice)} đ/kg
          </Text>
        </View>
        <View style={styles.topRight}>
          <Pressable onPress={toggleSound} hitSlop={8} style={styles.navBtn}>
            <MaterialIcons
              name={isSoundEnabled ? 'volume-up' : 'volume-off'}
              size={22}
              color="#FFFFFF"
            />
          </Pressable>
          <Pressable onPress={openConfig} hitSlop={8} style={styles.navBtn}>
            <MaterialIcons name="settings" size={22} color="#FFFFFF" />
          </Pressable>
          <Pressable
            onPress={() =>
              router.push({ pathname: '/ticket/[id]', params: { id: t.id } })
            }
            hitSlop={8}
            style={styles.navBtn}
          >
            <MaterialIcons name="receipt-long" size={22} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      {/* Live Summary Header */}
      <View
        style={[
          styles.summaryStrip,
          { backgroundColor: colors.primaryContainer },
        ]}
      >
        <View>
          <Text
            style={[styles.stripLabel, { color: colors.onPrimaryContainer }]}
          >
            Số bao đã cân
          </Text>
          <Text style={[styles.stripValue, { color: colors.primary }]}>
            {ticketWithEntries.bagCount} bao
          </Text>
        </View>
        <View style={{ alignItems: 'center' }}>
          <Text
            style={[styles.stripLabel, { color: colors.onPrimaryContainer }]}
          >
            Khối lượng tịnh
          </Text>
          <Text style={[styles.stripValue, { color: colors.primary }]}>
            {CurrencyUtils.formatWeight(ticketWithEntries.netWeight)}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <Text
            style={[styles.stripLabel, { color: colors.onPrimaryContainer }]}
          >
            Tổng thanh toán
          </Text>
          <Text style={[styles.stripValue, { color: colors.secondary }]}>
            {CurrencyUtils.formatMoney(ticketWithEntries.finalPaymentAmount)}
          </Text>
        </View>
      </View>

      {/* Bag Tally List (5 bags per group) */}
      <ScrollView
        ref={tallyScrollRef}
        style={styles.tallyScroll}
        contentContainerStyle={styles.tallyContent}
        keyboardShouldPersistTaps="handled"
      >
        {groupsOf5.length === 0 ? (
          <View style={styles.tallyEmpty}>
            <Text style={[styles.tallyEmptyText, { color: colors.outline }]}>
              Chưa có bao nào được cân.{'\n'}Nhập khối lượng bàn cân và nhấn
              &apos;LƯU BAO CÂN&apos;
            </Text>
          </View>
        ) : (
          groupsOf5.map((group, gIndex) => {
            const groupSum = group.reduce((s, e) => s + e.weight, 0);
            const firstBag = group[0]?.bagIndex ?? 0;
            const lastBag = group[group.length - 1]?.bagIndex ?? 0;
            const isFull5 = group.length === 5;

            return (
              <View
                key={`grp_${gIndex}_${firstBag}`}
                style={[
                  styles.groupCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: isFull5
                      ? colors.primary
                      : colors.outlineVariant,
                  },
                ]}
              >
                <View style={styles.bagRow}>
                  {group.map((entry) => {
                    const isLatest =
                      entry.bagIndex === ticketWithEntries.bagCount;
                    return (
                      <Pressable
                        key={entry.id}
                        onPress={() => {
                          setEntryToEdit(entry);
                          setEditWeightInput(String(entry.weight));
                        }}
                        style={[
                          styles.bagCell,
                          {
                            backgroundColor: isLatest
                              ? colors.primaryContainer
                              : colors.background,
                            borderColor: isLatest
                              ? colors.primary
                              : colors.outlineVariant,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.bagIndexText,
                            {
                              color: isLatest
                                ? colors.primary
                                : colors.textSecondary,
                            },
                          ]}
                        >
                          #{entry.bagIndex}
                        </Text>
                        <Text
                          style={[
                            styles.bagWeightText,
                            {
                              color: isLatest
                                ? colors.primary
                                : colors.textPrimary,
                            },
                          ]}
                        >
                          {entry.weight}
                        </Text>
                      </Pressable>
                    );
                  })}
                  {Array.from({ length: 5 - group.length }, (_, k) => (
                    <View key={`sp_${k}`} style={{ flex: 1 }} />
                  ))}
                </View>

                <View
                  style={[
                    styles.subtotalBar,
                    {
                      backgroundColor: isFull5
                        ? colors.primaryContainer
                        : colors.surfaceVariant,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.subtotalLabel,
                      {
                        color: isFull5
                          ? colors.primary
                          : colors.textSecondary,
                      },
                    ]}
                  >
                    {isFull5
                      ? `TỔNG 5 MÃ (#${firstBag} - #${lastBag}):`
                      : `TỔNG ${group.length} MÃ (#${firstBag} - #${lastBag}):`}
                  </Text>
                  <Text
                    style={[
                      styles.subtotalVal,
                      { color: isFull5 ? colors.primary : colors.textPrimary },
                    ]}
                  >
                    {CurrencyUtils.formatWeight(groupSum)}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* LCD Weight Display */}
      <View style={[styles.lcdCard, { backgroundColor: colors.lcdBg }]}>
        <View>
          <Text style={[styles.lcdBagLabel, { color: colors.lcdLabel }]}>
            BAO #{ticketWithEntries.bagCount + 1}
          </Text>
          <Text style={styles.lcdTareLabel}>
            Bì: -{t.tarePerBag} kg
            {t.moisturePercent > 0 ? ` • Ẩm: ${t.moisturePercent}%` : ''}
          </Text>
        </View>
        <View style={styles.lcdRight}>
          <Text
            style={[
              styles.lcdWeight,
              {
                color:
                  currentNumpadInput.length === 0
                    ? colors.lcdMuted
                    : colors.lcdText,
                fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
              },
            ]}
          >
            {currentNumpadInput.length === 0 ? '0.0' : currentNumpadInput}
          </Text>
          <Text style={[styles.lcdUnit, { color: colors.lcdLabel }]}>kg</Text>
        </View>
      </View>

      {/* Quick Preset Weight Buttons */}
      <View style={styles.presetRow}>
        {QUICK_WEIGHTS.map((w) => (
          <Pressable
            key={w}
            onPress={() => {
              void onQuickAddWeight(t.id, w);
            }}
            style={[
              styles.presetBtn,
              {
                borderColor: colors.outlineVariant,
                backgroundColor: colors.surface,
              },
            ]}
          >
            <Text style={[styles.presetText, { color: colors.primary }]}>
              {w}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* High-Speed Touch Numpad */}
      <View
        style={[
          styles.numpadWrap,
          { paddingBottom: Math.max(8, insets.bottom) },
        ]}
      >
        <View style={styles.numpadRow}>
          <NumpadKey label="7" colors={colors} onPress={() => onDigitClick('7')} />
          <NumpadKey label="8" colors={colors} onPress={() => onDigitClick('8')} />
          <NumpadKey label="9" colors={colors} onPress={() => onDigitClick('9')} />
          <NumpadIconKey
            icon="backspace"
            tint={colors.error}
            colors={colors}
            onPress={onBackspaceClick}
          />
        </View>

        <View style={styles.numpadRow}>
          <NumpadKey label="4" colors={colors} onPress={() => onDigitClick('4')} />
          <NumpadKey label="5" colors={colors} onPress={() => onDigitClick('5')} />
          <NumpadKey label="6" colors={colors} onPress={() => onDigitClick('6')} />
          <NumpadKey
            label="C"
            textColor={colors.error}
            colors={colors}
            onPress={onClearClick}
          />
        </View>

        <View style={styles.numpadRow}>
          <NumpadKey label="1" colors={colors} onPress={() => onDigitClick('1')} />
          <NumpadKey label="2" colors={colors} onPress={() => onDigitClick('2')} />
          <NumpadKey label="3" colors={colors} onPress={() => onDigitClick('3')} />
          <NumpadIconKey
            icon="undo"
            tint={colors.secondary}
            colors={colors}
            onPress={() => {
              void onUndoLastBag(t.id);
            }}
          />
        </View>

        <View style={styles.numpadRow}>
          <NumpadKey label="0" colors={colors} onPress={() => onDigitClick('0')} />
          <NumpadKey label="." colors={colors} onPress={onDotClick} />
          <Pressable
            onPress={() => {
              void onSaveBag(t.id);
            }}
            style={({ pressed }) => [
              styles.saveBagBtn,
              {
                backgroundColor: colors.primary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={styles.saveBagText}>LƯU BAO CÂN</Text>
          </Pressable>
        </View>
      </View>

      {/* Edit Ticket Config Modal (Keyboard Safe) */}
      <Modal
        visible={showConfigModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowConfigModal(false)}
      >
        {Platform.OS === 'ios' ? (
          <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
            {configModalInner}
          </KeyboardAvoidingView>
        ) : (
          configModalInner
        )}
        <KeyboardDoneAccessory
          nativeID={CONFIG_KBD_ID}
          accentColor={colors.primary}
        />
      </Modal>

      {/* Edit/Delete Bag Modal (Keyboard Safe) */}
      <Modal
        visible={entryToEdit !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setEntryToEdit(null)}
      >
        {Platform.OS === 'ios' ? (
          <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
            {editBagInner}
          </KeyboardAvoidingView>
        ) : (
          editBagInner
        )}
        <KeyboardDoneAccessory
          nativeID={EDIT_BAG_KBD_ID}
          accentColor={colors.primary}
        />
      </Modal>
    </View>
  );
}

function NumpadKey({
  label,
  textColor,
  colors,
  onPress,
}: {
  label: string;
  textColor?: string;
  colors: ReturnType<typeof useWeighing>['colors'];
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.numpadBtn,
        {
          backgroundColor: colors.surfaceVariant,
          opacity: pressed ? 0.72 : 1,
        },
      ]}
    >
      <Text
        style={[
          styles.numpadBtnText,
          { color: textColor ?? colors.textPrimary },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function NumpadIconKey({
  icon,
  tint,
  colors,
  onPress,
}: {
  icon: 'backspace' | 'undo';
  tint: string;
  colors: ReturnType<typeof useWeighing>['colors'];
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.numpadBtn,
        {
          backgroundColor: colors.surfaceVariant,
          opacity: pressed ? 0.72 : 1,
        },
      ]}
    >
      <MaterialIcons name={icon} size={22} color={tint} />
    </Pressable>
  );
}

function ConfigInput({
  label,
  value,
  onChangeText,
  accessoryID,
  autoFocus = false,
  colors,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  accessoryID: string;
  autoFocus?: boolean;
  colors: ReturnType<typeof useWeighing>['colors'];
}) {
  return (
    <View style={{ marginBottom: 10 }}>
      <Text
        style={{
          fontSize: 12,
          fontWeight: '600',
          color: colors.textSecondary,
          marginBottom: 4,
        }}
      >
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType="decimal-pad"
        inputAccessoryViewID={Platform.OS === 'ios' ? accessoryID : undefined}
        autoFocus={autoFocus}
        selectTextOnFocus
        style={{
          borderWidth: 1,
          borderColor: colors.outlineVariant,
          borderRadius: 10,
          paddingHorizontal: 12,
          paddingVertical: 10,
          fontSize: 15,
          color: colors.textPrimary,
          backgroundColor: colors.background,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  emptyCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 14,
  },
  emptyText: { fontSize: 16, fontWeight: '700' },
  backPrimaryBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  backPrimaryBtnText: { color: '#FFFFFF', fontWeight: '700' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingBottom: 10,
    gap: 6,
  },
  navBtn: { padding: 6 },
  topCenter: { flex: 1 },
  topTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  topSub: { color: 'rgba(255,255,255,0.88)', fontSize: 11 },
  topRight: { flexDirection: 'row', alignItems: 'center' },
  summaryStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  stripLabel: { fontSize: 11 },
  stripValue: { fontSize: 15, fontWeight: '900' },
  tallyScroll: { flex: 1 },
  tallyContent: { padding: 8, gap: 8 },
  tallyEmpty: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tallyEmptyText: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
  },
  groupCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 6,
    gap: 6,
  },
  bagRow: {
    flexDirection: 'row',
    gap: 6,
  },
  bagCell: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 6,
    alignItems: 'center',
  },
  bagIndexText: { fontSize: 11, fontWeight: '600' },
  bagWeightText: { fontSize: 16, fontWeight: '900', marginTop: 1 },
  subtotalBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  subtotalLabel: { fontSize: 12, fontWeight: '800' },
  subtotalVal: { fontSize: 15, fontWeight: '900' },
  lcdCard: {
    marginHorizontal: 10,
    marginTop: 4,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 9,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  lcdBagLabel: { fontSize: 12, fontWeight: '800' },
  lcdTareLabel: { fontSize: 11, color: '#D1D5DB', marginTop: 2 },
  lcdRight: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  lcdWeight: { fontSize: 34, fontWeight: '800' },
  lcdUnit: { fontSize: 17, fontWeight: '600', marginBottom: 4 },
  presetRow: {
    flexDirection: 'row',
    gap: 6,
    marginHorizontal: 10,
    marginTop: 6,
  },
  presetBtn: {
    flex: 1,
    height: 34,
    borderWidth: 1,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  presetText: { fontSize: 13, fontWeight: '800' },
  numpadWrap: {
    paddingHorizontal: 10,
    paddingTop: 6,
    gap: 6,
  },
  numpadRow: {
    flexDirection: 'row',
    gap: 6,
  },
  numpadBtn: {
    flex: 1,
    height: 50,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  numpadBtnText: {
    fontSize: 20,
    fontWeight: '800',
  },
  saveBagBtn: {
    flex: 2.08,
    height: 50,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBagText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    borderRadius: 18,
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    flex: 1,
  },
  hideKbdPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  hideKbdText: {
    fontSize: 12,
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 8,
    paddingTop: 10,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
