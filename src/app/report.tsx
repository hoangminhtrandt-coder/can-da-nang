import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useWeighing } from '@/context/WeighingContext';
import { getCommodityCategory, type TicketWithEntries } from '@/types/weighing';
import { CurrencyUtils } from '@/utils/currency';

export default function RevenueReportScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, tickets } = useWeighing();

  const stats = useMemo(() => {
    const totalTickets = tickets.length;
    const totalBags = tickets.reduce((s, t) => s + t.bagCount, 0);
    const totalNetWeight = tickets.reduce((s, t) => s + t.netWeight, 0);
    const totalRevenue = tickets.reduce((s, t) => s + t.finalPaymentAmount, 0);
    const paidCount = tickets.filter((t) => t.ticket.isPaid).length;
    const unpaidCount = totalTickets - paidCount;

    const grouped = new Map<string, TicketWithEntries[]>();
    for (const item of tickets) {
      const key = item.ticket.commodityType;
      const list = grouped.get(key);
      if (list) list.push(item);
      else grouped.set(key, [item]);
    }

    return {
      totalTickets,
      totalBags,
      totalNetWeight,
      totalRevenue,
      paidCount,
      unpaidCount,
      commodities: Array.from(grouped.entries()),
    };
  }, [tickets]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.topBar,
          { backgroundColor: colors.primary, paddingTop: insets.top + 8 },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={10} style={styles.navBtn}>
          <MaterialIcons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={styles.topTitle}>BÁO CÁO DOANH THU &amp; SẢN LƯỢNG</Text>
          <Text style={styles.topSub}>CÂN ĐA NĂNG - Design by MinhDev</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.body,
          { paddingBottom: 24 + insets.bottom },
        ]}
      >
        <View
          style={[
            styles.overviewCard,
            { backgroundColor: colors.primaryContainer },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.primary }]}>
            TỔNG QUAN TOÀN BỘ
          </Text>

          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.onPrimaryContainer }]}>
              Tổng doanh thu giao dịch:
            </Text>
            <Text style={[styles.valHighlight, { color: colors.secondary }]}>
              {CurrencyUtils.formatMoney(stats.totalRevenue)}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.onPrimaryContainer }]}>
              Tổng khối lượng tịnh:
            </Text>
            <Text style={[styles.valHighlight, { color: colors.primary }]}>
              {CurrencyUtils.formatWeightCompact(stats.totalNetWeight)}
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.onPrimaryContainer }]}>
              Tổng số bao đã cân:
            </Text>
            <Text style={[styles.valBold, { color: colors.onPrimaryContainer }]}>
              {stats.totalBags} bao
            </Text>
          </View>

          <View style={styles.row}>
            <Text style={[styles.label, { color: colors.onPrimaryContainer }]}>
              Tổng số phiếu:
            </Text>
            <Text style={[styles.valBold, { color: colors.onPrimaryContainer }]}>
              {stats.totalTickets} phiếu ({stats.paidCount} đã trả,{' '}
              {stats.unpaidCount} chưa trả)
            </Text>
          </View>
        </View>

        <Text style={[styles.groupTitle, { color: colors.textPrimary }]}>
          THEO TỪNG LOẠI NÔNG SẢN
        </Text>

        {stats.commodities.length === 0 ? (
          <Text style={[styles.emptyMsg, { color: colors.outline }]}>
            Chưa có dữ liệu thống kê.
          </Text>
        ) : (
          stats.commodities.map(([commodity, list]) => {
            const cat = getCommodityCategory(commodity);
            const subNet = list.reduce((s, x) => s + x.netWeight, 0);
            const subRev = list.reduce((s, x) => s + x.finalPaymentAmount, 0);
            const subBags = list.reduce((s, x) => s + x.bagCount, 0);

            return (
              <View
                key={commodity}
                style={[
                  styles.itemCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.outlineVariant,
                  },
                ]}
              >
                <View style={styles.itemHeader}>
                  <Text style={[styles.itemName, { color: colors.primary }]}>
                    {cat.icon} {commodity}
                  </Text>
                  <Text
                    style={[styles.itemCount, { color: colors.textSecondary }]}
                  >
                    {list.length} phiếu
                  </Text>
                </View>

                <View
                  style={[
                    styles.divider,
                    { backgroundColor: colors.outlineVariant },
                  ]}
                />

                <View style={styles.row}>
                  <Text style={[styles.smallLabel, { color: colors.textSecondary }]}>
                    Sản lượng tịnh:
                  </Text>
                  <Text style={[styles.valBold, { color: colors.textPrimary }]}>
                    {CurrencyUtils.formatWeightCompact(subNet)}
                  </Text>
                </View>
                <View style={styles.row}>
                  <Text style={[styles.smallLabel, { color: colors.textSecondary }]}>
                    Tổng số bao:
                  </Text>
                  <Text style={[styles.valBold, { color: colors.textPrimary }]}>
                    {subBags} bao
                  </Text>
                </View>
                <View style={styles.row}>
                  <Text style={[styles.smallLabel, { color: colors.textSecondary }]}>
                    Thành tiền:
                  </Text>
                  <Text style={[styles.valBold, { color: colors.secondary }]}>
                    {CurrencyUtils.formatMoney(subRev)}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingBottom: 12,
    gap: 8,
  },
  navBtn: { padding: 6 },
  topTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  topSub: { color: 'rgba(255,255,255,0.85)', fontSize: 11 },
  body: { padding: 12, gap: 12 },
  overviewCard: {
    borderRadius: 14,
    padding: 16,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '900',
    marginBottom: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  label: { fontSize: 14 },
  smallLabel: { fontSize: 13 },
  valHighlight: { fontSize: 16, fontWeight: '900' },
  valBold: { fontSize: 14, fontWeight: '700' },
  groupTitle: { fontSize: 13, fontWeight: '800', marginTop: 4 },
  emptyMsg: { fontSize: 14, textAlign: 'center', paddingVertical: 20 },
  itemCard: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemName: { fontSize: 16, fontWeight: '800' },
  itemCount: { fontSize: 12 },
  divider: { height: 1, marginVertical: 4 },
});
