import { MaterialIcons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWeighing } from '@/context/WeighingContext';
import type { WeighEntry } from '@/types/weighing';
import { CurrencyUtils } from '@/utils/currency';
import { exportAndShareTicketCsv, printTicketPdf } from '@/utils/exportActions';
import { numberToVietnameseWords } from '@/utils/numberToVietnameseWords';

export default function TicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, getTicketById, togglePaidStatus } = useWeighing();

  const item = id ? getTicketById(id) : undefined;

  const groupsOf5 = useMemo(() => {
    if (!item) return [];
    const groups: WeighEntry[][] = [];
    for (let i = 0; i < item.sortedEntries.length; i += 5) {
      groups.push(item.sortedEntries.slice(i, i + 5));
    }
    return groups;
  }, [item]);

  if (!item) {
    return (
      <View
        style={[
          styles.emptyCenter,
          { backgroundColor: colors.background, paddingTop: insets.top },
        ]}
      >
        <Text style={[styles.emptyText, { color: colors.textPrimary }]}>
          Không tìm thấy phiếu cân
        </Text>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.backBtnText}>Quay lại</Text>
        </Pressable>
      </View>
    );
  }

  const t = item.ticket;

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
          <MaterialIcons name="arrow-back" size={26} color="#FFFFFF" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.topTitle}>HÓA ĐƠN PHIẾU CÂN</Text>
          <Text style={styles.topSub}>CÂN ĐA NĂNG - Design by MinhDev</Text>
        </View>
        <Pressable
          onPress={() => {
            void exportAndShareTicketCsv(item);
          }}
          hitSlop={8}
          style={styles.navBtn}
        >
          <MaterialIcons name="share" size={24} color="#FFFFFF" />
        </Pressable>
        <Pressable
          onPress={() => {
            void printTicketPdf(item);
          }}
          hitSlop={8}
          style={styles.navBtn}
        >
          <MaterialIcons name="print" size={24} color="#FFFFFF" />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollBody,
          { paddingBottom: 24 + insets.bottom },
        ]}
      >
        {/* General Info Card */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.outlineVariant,
            },
          ]}
        >
          <View style={styles.cardTitleRow}>
            <Text style={[styles.ticketTitle, { color: colors.primary }]}>
              {t.title}
            </Text>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor: t.isPaid
                    ? colors.primaryContainer
                    : colors.surfaceVariant,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: t.isPaid ? colors.primary : colors.secondary },
                ]}
              >
                {t.isPaid ? 'ĐÃ THANH TOÁN' : 'CHƯA THANH TOÁN'}
              </Text>
            </View>
          </View>

          <DetailRow label="Khách hàng:" value={t.customerName} bold colors={colors} />
          {t.customerPhone ? (
            <DetailRow label="Điện thoại:" value={t.customerPhone} colors={colors} />
          ) : null}
          {t.address ? (
            <DetailRow label="Địa chỉ:" value={t.address} colors={colors} />
          ) : null}
          <DetailRow
            label="Loại hàng hóa:"
            value={`${t.commodityType}${t.variety ? ` (${t.variety})` : ''}`}
            colors={colors}
          />
          <DetailRow
            label="Thời gian lập:"
            value={CurrencyUtils.formatDate(t.createdAt)}
            colors={colors}
          />
          <DetailRow
            label="Đơn giá:"
            value={`${CurrencyUtils.formatMoney(t.unitPrice)} / kg`}
            bold
            colors={colors}
          />
          <DetailRow
            label="Mức trừ bì:"
            value={`${t.tarePerBag} kg / bao`}
            colors={colors}
          />
          {t.moisturePercent > 0 ? (
            <DetailRow
              label="Trừ độ ẩm:"
              value={`${t.moisturePercent}%`}
              colors={colors}
            />
          ) : null}
          {t.note ? <DetailRow label="Ghi chú:" value={t.note} colors={colors} /> : null}
        </View>

        {/* Detailed 5-Bag Breakdown */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.outlineVariant,
            },
          ]}
        >
          <View style={styles.cardTitleRow}>
            <Text style={[styles.sectionTitle, { color: colors.primary }]}>
              BẢNG KÊ CHI TIẾT
            </Text>
            <View
              style={[
                styles.countPill,
                { backgroundColor: colors.primaryContainer },
              ]}
            >
              <Text style={[styles.countPillText, { color: colors.primary }]}>
                {item.bagCount} mã (bao)
              </Text>
            </View>
          </View>
          <Text style={[styles.sectionHint, { color: colors.textSecondary }]}>
            Đầy đủ 5 mã sẽ tự động tính tổng riêng từng đợt
          </Text>

          <View
            style={[styles.divider, { backgroundColor: colors.outlineVariant }]}
          />

          {groupsOf5.length === 0 ? (
            <Text style={[styles.noBagsText, { color: colors.outline }]}>
              Chưa có mã cân nào trong phiếu này.
            </Text>
          ) : (
            groupsOf5.map((group, gIndex) => {
              const firstBag = group[0]?.bagIndex ?? 0;
              const lastBag = group[group.length - 1]?.bagIndex ?? 0;
              const groupSum = group.reduce((s, e) => s + e.weight, 0);
              const isFull5 = group.length === 5;

              return (
                <View
                  key={`det_grp_${gIndex}`}
                  style={[
                    styles.groupBox,
                    {
                      backgroundColor: colors.surfaceVariant,
                      borderColor: isFull5
                        ? colors.primary
                        : colors.outlineVariant,
                    },
                  ]}
                >
                  <View style={styles.groupHeader}>
                    <Text
                      style={[styles.groupHeaderTitle, { color: colors.primary }]}
                    >
                      ĐỢT {gIndex + 1} (Mã #{firstBag} → #{lastBag})
                    </Text>
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '700',
                        color: isFull5 ? colors.primary : colors.secondary,
                      }}
                    >
                      {isFull5 ? 'Đủ 5 mã' : `${group.length} mã`}
                    </Text>
                  </View>

                  <View style={styles.bagGridRow}>
                    {group.map((entry) => (
                      <View
                        key={entry.id}
                        style={[
                          styles.singleBagBox,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.outlineVariant,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.singleBagIdx,
                            { color: colors.textSecondary },
                          ]}
                        >
                          #{entry.bagIndex}
                        </Text>
                        <Text
                          style={[
                            styles.singleBagVal,
                            { color: colors.textPrimary },
                          ]}
                        >
                          {entry.weight}
                        </Text>
                      </View>
                    ))}
                    {Array.from({ length: 5 - group.length }, (_, k) => (
                      <View key={`d_sp_${k}`} style={{ flex: 1 }} />
                    ))}
                  </View>

                  <View
                    style={[
                      styles.groupSubtotal,
                      {
                        backgroundColor: isFull5
                          ? colors.primaryContainer
                          : colors.secondaryContainer,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.groupSubLabel,
                        { color: isFull5 ? colors.primary : colors.secondary },
                      ]}
                    >
                      {isFull5
                        ? `👉 TỔNG 5 MÃ (#${firstBag} - #${lastBag}):`
                        : `👉 TỔNG ${group.length} MÃ (#${firstBag} - #${lastBag}):`}
                    </Text>
                    <Text
                      style={[
                        styles.groupSubVal,
                        { color: isFull5 ? colors.primary : colors.secondary },
                      ]}
                    >
                      {CurrencyUtils.formatWeight(groupSum)}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </View>

        {/* Financial Summary */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.primaryContainer,
              borderColor: colors.primary,
            },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.primary }]}>
            TỔNG KẾT TÍNH TIỀN
          </Text>
          <View style={{ height: 8 }} />
          <DetailRow
            label="Tổng khối lượng thô:"
            value={CurrencyUtils.formatWeight(item.grossWeight)}
            colors={colors}
          />
          <DetailRow
            label={`Tổng trừ bì (${item.bagCount} bao × ${t.tarePerBag} kg):`}
            value={`- ${CurrencyUtils.formatWeight(item.totalTareWeight)}`}
            colors={colors}
          />
          {t.moisturePercent > 0 ? (
            <DetailRow
              label={`Trừ độ ẩm (${t.moisturePercent}%):`}
              value={`- ${CurrencyUtils.formatWeight(item.moistureDeductionWeight)}`}
              colors={colors}
            />
          ) : null}
          <DetailRow
            label="Khối lượng tịnh thực tế:"
            value={CurrencyUtils.formatWeight(item.netWeight)}
            bold
            highlight
            colors={colors}
          />
          <DetailRow
            label="Thành tiền hàng:"
            value={CurrencyUtils.formatMoney(item.rawGoodsValue)}
            colors={colors}
          />
          {t.depositAmount > 0 ? (
            <DetailRow
              label="Trừ tiền đặt cọc:"
              value={`- ${CurrencyUtils.formatMoney(t.depositAmount)}`}
              colors={colors}
            />
          ) : null}
          {t.laborCost > 0 ? (
            <DetailRow
              label="Trừ tiền công bốc xếp:"
              value={`- ${CurrencyUtils.formatMoney(t.laborCost)}`}
              colors={colors}
            />
          ) : null}
          {t.bonusAmount > 0 ? (
            <DetailRow
              label="Cộng thưởng thêm:"
              value={`+ ${CurrencyUtils.formatMoney(t.bonusAmount)}`}
              colors={colors}
            />
          ) : null}

          <View
            style={[styles.divider, { backgroundColor: colors.outlineVariant }]}
          />

          <View style={styles.finalPayRow}>
            <Text style={[styles.finalPayLabel, { color: colors.primary }]}>
              THỰC THANH TOÁN:
            </Text>
            <Text style={[styles.finalPayValue, { color: colors.secondary }]}>
              {CurrencyUtils.formatMoney(item.finalPaymentAmount)}
            </Text>
          </View>
          <Text style={[styles.wordsText, { color: colors.primary }]}>
            Bằng chữ: {numberToVietnameseWords(item.finalPaymentAmount)}
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <Pressable
            onPress={() => {
              void togglePaidStatus(t.id);
            }}
            style={[
              styles.actionBtn,
              {
                backgroundColor: t.isPaid ? colors.secondary : colors.primary,
              },
            ]}
          >
            <MaterialIcons name="check-circle" size={20} color="#FFFFFF" />
            <Text style={styles.actionBtnText}>
              {t.isPaid ? 'Đổi: Chưa trả' : 'Xác nhận đã trả'}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              void printTicketPdf(item);
            }}
            style={[
              styles.actionBtn,
              {
                borderWidth: 1.5,
                borderColor: colors.primary,
                backgroundColor: colors.surface,
              },
            ]}
          >
            <MaterialIcons name="print" size={20} color={colors.primary} />
            <Text style={[styles.actionBtnText, { color: colors.primary }]}>
              In phiếu
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function DetailRow({
  label,
  value,
  bold = false,
  highlight = false,
  colors,
}: {
  label: string;
  value: string;
  bold?: boolean;
  highlight?: boolean;
  colors: ReturnType<typeof useWeighing>['colors'];
}) {
  return (
    <View style={styles.detailRow}>
      <Text
        style={[
          styles.detailLabel,
          {
            color: colors.textSecondary,
            fontWeight: highlight || bold ? '700' : '400',
            fontSize: highlight ? 16 : 14,
          },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.detailValue,
          {
            color: highlight ? colors.primary : colors.textPrimary,
            fontWeight: highlight || bold ? '800' : '500',
            fontSize: highlight ? 17 : bold ? 15 : 14,
          },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  emptyCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  emptyText: { fontSize: 17, fontWeight: '700' },
  backBtn: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
  backBtnText: { color: '#FFFFFF', fontWeight: '700' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingBottom: 12,
    gap: 6,
  },
  navBtn: { padding: 6 },
  topTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  topSub: { color: 'rgba(255,255,255,0.88)', fontSize: 12 },
  scrollBody: { padding: 12, gap: 14 },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 15,
  },
  cardTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  ticketTitle: { flex: 1, fontSize: 19, fontWeight: '800' },
  statusBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5 },
  statusText: { fontSize: 11, fontWeight: '800' },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 4,
    gap: 10,
  },
  detailLabel: { flex: 1 },
  detailValue: { flex: 1, textAlign: 'right' },
  sectionTitle: { fontSize: 17, fontWeight: '900' },
  countPill: { borderRadius: 6, paddingHorizontal: 10, paddingVertical: 4 },
  countPillText: { fontSize: 13, fontWeight: '800' },
  sectionHint: { fontSize: 12, marginBottom: 8 },
  divider: { height: 1, marginVertical: 10 },
  noBagsText: { fontSize: 14, paddingVertical: 10 },
  groupBox: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    marginBottom: 10,
    gap: 8,
  },
  groupHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  groupHeaderTitle: { fontSize: 13, fontWeight: '800' },
  bagGridRow: { flexDirection: 'row', gap: 6 },
  singleBagBox: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 7,
    alignItems: 'center',
  },
  singleBagIdx: { fontSize: 11, fontWeight: '600' },
  singleBagVal: { fontSize: 16, fontWeight: '900', marginTop: 1 },
  groupSubtotal: {
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  groupSubLabel: { fontSize: 13, fontWeight: '800' },
  groupSubVal: { fontSize: 16, fontWeight: '900' },
  finalPayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  finalPayLabel: { fontSize: 16, fontWeight: '900' },
  finalPayValue: { fontSize: 22, fontWeight: '900' },
  wordsText: { marginTop: 6, fontSize: 14, fontWeight: '700' },
  actionRow: { flexDirection: 'row', gap: 12 },
  actionBtn: {
    flex: 1,
    height: 50,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  actionBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});
