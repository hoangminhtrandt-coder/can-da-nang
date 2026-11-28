import { MaterialIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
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
import {
  COMMODITY_CATEGORIES,
  type CommodityCategory,
  type CreateTicketInput,
} from '@/types/weighing';

const CREATE_TICKET_KBD_ID = 'create_ticket_kbd_done';

interface CreateTicketModalProps {
  visible: boolean;
  onDismiss: () => void;
  onCreate: (input: CreateTicketInput) => Promise<void>;
}

export function CreateTicketModal({
  visible,
  onDismiss,
  onCreate,
}: CreateTicketModalProps) {
  const { colors } = useWeighing();
  const insets = useSafeAreaInsets();
  const keyboardHeight = useKeyboardHeight();
  const { height: windowHeight } = useWindowDimensions();

  const [selectedCategory, setSelectedCategory] = useState<CommodityCategory>(
    COMMODITY_CATEGORIES[0]!
  );
  const [title, setTitle] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [variety, setVariety] = useState(
    COMMODITY_CATEGORIES[0]!.defaultVariety
  );
  const [unitPriceText, setUnitPriceText] = useState(
    String(COMMODITY_CATEGORIES[0]!.defaultPrice)
  );
  const [tareText, setTareText] = useState(
    String(COMMODITY_CATEGORIES[0]!.defaultTare)
  );
  const [moistureText, setMoistureText] = useState('');
  const [depositText, setDepositText] = useState('');
  const [laborText, setLaborText] = useState('');
  const [bonusText, setBonusText] = useState('');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const resetForm = () => {
    const first = COMMODITY_CATEGORIES[0]!;
    setSelectedCategory(first);
    setTitle('');
    setCustomerName('');
    setCustomerPhone('');
    setAddress('');
    setVariety(first.defaultVariety);
    setUnitPriceText(String(first.defaultPrice));
    setTareText(String(first.defaultTare));
    setMoistureText('');
    setDepositText('');
    setLaborText('');
    setBonusText('');
    setNote('');
  };

  const handleCategorySelect = (cat: CommodityCategory) => {
    setSelectedCategory(cat);
    setTareText(String(cat.defaultTare));
    setVariety(cat.defaultVariety);
    setUnitPriceText(String(cat.defaultPrice));
  };

  const parseNum = (raw: string, fallback = 0): number => {
    const normalized = raw.replace(',', '.').trim();
    const val = Number.parseFloat(normalized);
    return Number.isFinite(val) && val >= 0 ? val : fallback;
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    Keyboard.dismiss();
    setIsSubmitting(true);
    try {
      const cleanCustomer = customerName.trim() || 'Khách hàng';
      const cleanTitle =
        title.trim() ||
        `Cân ${selectedCategory.displayName} - ${cleanCustomer}`;
      await onCreate({
        title: cleanTitle,
        customerName: cleanCustomer,
        customerPhone,
        address,
        commodityCategory: selectedCategory,
        variety,
        unitPrice: parseNum(unitPriceText, 0),
        tarePerBag: parseNum(tareText, selectedCategory.defaultTare),
        moisturePercent: parseNum(moistureText, 0),
        depositAmount: parseNum(depositText, 0),
        laborCost: parseNum(laborText, 0),
        bonusAmount: parseNum(bonusText, 0),
        note,
      });
      resetForm();
    } finally {
      setIsSubmitting(false);
    }
  };

  const dialogMaxHeight =
    keyboardHeight > 0
      ? Math.max(260, windowHeight - keyboardHeight - insets.top - 24)
      : windowHeight * 0.88;

  const dialogContent = (
    <Pressable
      style={[
        styles.overlay,
        Platform.OS === 'android' && keyboardHeight > 0
          ? { paddingBottom: keyboardHeight + 12 }
          : null,
      ]}
      onPress={() => Keyboard.dismiss()}
    >
      <Pressable
        onPress={(e) => e.stopPropagation()}
        style={[
          styles.dialog,
          {
            backgroundColor: colors.surface,
            borderColor: colors.outlineVariant,
            maxHeight: dialogMaxHeight,
          },
        ]}
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: colors.primary }]}>
              Tạo phiếu cân mới
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Nhập thông tin ban đầu để tự động tính tiền
            </Text>
          </View>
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
          <Pressable
            onPress={() => {
              Keyboard.dismiss();
              onDismiss();
            }}
            hitSlop={10}
            style={styles.closeBtn}
          >
            <MaterialIcons
              name="close"
              size={24}
              color={colors.textSecondary}
            />
          </Pressable>
        </View>

        <ScrollView
          style={{ flexShrink: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={styles.scrollContent}
        >
          <Text style={[styles.sectionLabel, { color: colors.primary }]}>
            CHỌN MẶT HÀNG CÂN
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.chipRow}
          >
            {COMMODITY_CATEGORIES.map((cat) => {
              const selected = selectedCategory.id === cat.id;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => handleCategorySelect(cat)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: selected
                        ? colors.primary
                        : colors.surfaceVariant,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: selected ? '#FFFFFF' : colors.textPrimary },
                    ]}
                  >
                    {cat.icon} {cat.displayName}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <FieldInput
            label="Tên phiếu cân"
            value={title}
            onChangeText={setTitle}
            placeholder="Ví dụ: Cân lúa vụ Hè Thu"
            colors={colors}
          />

          <FieldInput
            label="Tên khách hàng / Chủ hàng *"
            value={customerName}
            onChangeText={setCustomerName}
            placeholder="Ví dụ: Nguyễn Văn An"
            colors={colors}
          />

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <FieldInput
                label="Số điện thoại"
                value={customerPhone}
                onChangeText={setCustomerPhone}
                placeholder="0912..."
                keyboardType="phone-pad"
                accessoryID={CREATE_TICKET_KBD_ID}
                colors={colors}
              />
            </View>
            <View style={{ flex: 1 }}>
              <FieldInput
                label="Giống / Quy cách"
                value={variety}
                onChangeText={setVariety}
                placeholder="ST25, Robusta..."
                colors={colors}
              />
            </View>
          </View>

          <View style={styles.twoCol}>
            <View style={{ flex: 1.2 }}>
              <FieldInput
                label="Đơn giá (đ/kg) *"
                value={unitPriceText}
                onChangeText={setUnitPriceText}
                placeholder="8500"
                keyboardType="numeric"
                accessoryID={CREATE_TICKET_KBD_ID}
                colors={colors}
              />
            </View>
            <View style={{ flex: 1 }}>
              <FieldInput
                label="Trừ bì (kg/bao)"
                value={tareText}
                onChangeText={setTareText}
                placeholder="0.8"
                keyboardType="decimal-pad"
                accessoryID={CREATE_TICKET_KBD_ID}
                colors={colors}
              />
            </View>
          </View>

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <FieldInput
                label="Trừ độ ẩm (%)"
                value={moistureText}
                onChangeText={setMoistureText}
                placeholder="0"
                keyboardType="decimal-pad"
                accessoryID={CREATE_TICKET_KBD_ID}
                colors={colors}
              />
            </View>
            <View style={{ flex: 1 }}>
              <FieldInput
                label="Tiền đặt cọc (đ)"
                value={depositText}
                onChangeText={setDepositText}
                placeholder="0"
                keyboardType="numeric"
                accessoryID={CREATE_TICKET_KBD_ID}
                colors={colors}
              />
            </View>
          </View>

          <View style={styles.twoCol}>
            <View style={{ flex: 1 }}>
              <FieldInput
                label="Công bốc xếp (đ)"
                value={laborText}
                onChangeText={setLaborText}
                placeholder="0"
                keyboardType="numeric"
                accessoryID={CREATE_TICKET_KBD_ID}
                colors={colors}
              />
            </View>
            <View style={{ flex: 1 }}>
              <FieldInput
                label="Thưởng thêm (đ)"
                value={bonusText}
                onChangeText={setBonusText}
                placeholder="0"
                keyboardType="numeric"
                accessoryID={CREATE_TICKET_KBD_ID}
                colors={colors}
              />
            </View>
          </View>

          <FieldInput
            label="Địa điểm cân / Địa chỉ"
            value={address}
            onChangeText={setAddress}
            placeholder="Ấp, xã, huyện..."
            colors={colors}
          />

          <FieldInput
            label="Ghi chú"
            value={note}
            onChangeText={setNote}
            placeholder="Ghi chú thêm về lô hàng"
            multiline
            colors={colors}
          />
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            onPress={() => {
              Keyboard.dismiss();
              onDismiss();
            }}
            style={[styles.cancelBtn, { borderColor: colors.outlineVariant }]}
          >
            <Text style={[styles.cancelText, { color: colors.textSecondary }]}>
              Hủy
            </Text>
          </Pressable>
          <Pressable
            onPress={() => {
              void handleSubmit();
            }}
            disabled={isSubmitting}
            style={[
              styles.submitBtn,
              {
                backgroundColor: colors.primary,
                opacity: isSubmitting ? 0.6 : 1,
              },
            ]}
          >
            <MaterialIcons name="scale" size={20} color="#FFFFFF" />
            <Text style={styles.submitText}>Bắt đầu cân</Text>
          </Pressable>
        </View>
      </Pressable>
    </Pressable>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onDismiss}
    >
      {Platform.OS === 'ios' ? (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          {dialogContent}
        </KeyboardAvoidingView>
      ) : (
        dialogContent
      )}
      <KeyboardDoneAccessory
        nativeID={CREATE_TICKET_KBD_ID}
        accentColor={colors.primary}
      />
    </Modal>
  );
}

function FieldInput({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  accessoryID,
  colors,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad' | 'phone-pad';
  multiline?: boolean;
  accessoryID?: string;
  colors: ReturnType<typeof useWeighing>['colors'];
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.outline}
        keyboardType={keyboardType}
        multiline={multiline}
        numberOfLines={multiline ? 2 : 1}
        returnKeyType={multiline ? 'default' : 'done'}
        inputAccessoryViewID={
          Platform.OS === 'ios' && accessoryID ? accessoryID : undefined
        }
        style={[
          styles.input,
          {
            color: colors.textPrimary,
            backgroundColor: colors.background,
            borderColor: colors.outlineVariant,
            minHeight: multiline ? 64 : 44,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.52)',
    justifyContent: 'center',
    padding: 14,
  },
  dialog: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 18,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    gap: 8,
  },
  title: { fontSize: 20, fontWeight: '800' },
  subtitle: { fontSize: 12, marginTop: 2 },
  hideKbdPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  hideKbdText: { fontSize: 12, fontWeight: '700' },
  closeBtn: { padding: 4 },
  scrollContent: { paddingBottom: 10 },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
    marginBottom: 8,
  },
  chipRow: { flexDirection: 'row', gap: 8, paddingBottom: 12 },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10 },
  chipText: { fontSize: 13, fontWeight: '700' },
  twoCol: { flexDirection: 'row', gap: 10 },
  fieldWrap: { marginBottom: 10 },
  fieldLabel: { fontSize: 12, fontWeight: '600', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
  },
  footer: { flexDirection: 'row', gap: 10, paddingTop: 10 },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelText: { fontSize: 15, fontWeight: '700' },
  submitBtn: {
    flex: 1.7,
    height: 46,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
