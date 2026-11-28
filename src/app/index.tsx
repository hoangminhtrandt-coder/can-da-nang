import { MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AccountSyncModal } from '@/components/AccountSyncModal';
import { CreateTicketModal } from '@/components/CreateTicketModal';
import { DeleteAllModal } from '@/components/DeleteAllModal';
import { useWeighing } from '@/context/WeighingContext';
import {
  COMMODITY_CATEGORIES,
  getCommodityCategory,
  type TicketWithEntries,
} from '@/types/weighing';
import { CurrencyUtils } from '@/utils/currency';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    colors,
    isLoading,
    tickets,
    filteredTickets,
    selectedFilter,
    searchQuery,
    currentUser,
    setSelectedFilter,
    setSearchQuery,
    createTicket,
    deleteTicket,
    deleteAllTicketsPermanently,
  } = useWeighing();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showSyncModal, setShowSyncModal] = useState(false);
  const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);

  const filterList = useMemo(
    () => ['Tất cả', ...COMMODITY_CATEGORIES.map((c) => c.displayName)],
    []
  );

  const totalWeight = useMemo(
    () => filteredTickets.reduce((sum, item) => sum + item.netWeight, 0),
    [filteredTickets]
  );
  const totalRevenue = useMemo(
    () =>
      filteredTickets.reduce((sum, item) => sum + item.finalPaymentAmount, 0),
    [filteredTickets]
  );
  const unsyncedCount = useMemo(
    () => tickets.filter((item) => !item.ticket.isSynced).length,
    [tickets]
  );

  const confirmDeleteTicket = (item: TicketWithEntries) => {
    Alert.alert(
      'Xác nhận xóa phiếu cân',
      `Bạn có chắc chắn muốn xóa vĩnh viễn phiếu "${item.ticket.title}"? Thao tác này không thể hoàn tác.`,
      [
        { text: 'Hủy', style: 'cancel' },
        {
          text: 'Xóa',
          style: 'destructive',
          onPress: () => {
            void deleteTicket(item.ticket.id);
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top App Bar */}
      <View
        style={[
          styles.topBar,
          { backgroundColor: colors.primary, paddingTop: insets.top + 8 },
        ]}
      >
        <View style={styles.brandBlock}>
          <Text style={styles.brandTitle}>CÂN ĐA NĂNG</Text>
          <Text style={styles.brandSub}>Design by MinhDev • Android &amp; iOS</Text>
        </View>

        <View style={styles.topActions}>
          <Pressable
            onPress={() => setShowSyncModal(true)}
            hitSlop={8}
            style={styles.iconBtn}
            accessibilityLabel="Đồng bộ Firebase"
          >
            <MaterialIcons
              name={
                currentUser && unsyncedCount === 0
                  ? 'cloud-done'
                  : 'cloud-queue'
              }
              size={24}
              color="#FFFFFF"
            />
            {unsyncedCount > 0 && (
              <View
                style={[
                  styles.unsyncedDot,
                  { backgroundColor: colors.secondary },
                ]}
              />
            )}
          </Pressable>

          <Pressable
            onPress={() => router.push('/report')}
            hitSlop={8}
            style={styles.iconBtn}
            accessibilityLabel="Thống kê báo cáo"
          >
            <MaterialIcons name="assessment" size={24} color="#FFFFFF" />
          </Pressable>

          {tickets.length > 0 && (
            <Pressable
              onPress={() => setShowDeleteAllModal(true)}
              hitSlop={8}
              style={styles.iconBtn}
              accessibilityLabel="Xóa tất cả"
            >
              <MaterialIcons name="delete-sweep" size={24} color="#FFFFFF" />
            </Pressable>
          )}
        </View>
      </View>

      {/* Summary Dashboard Card */}
      <View
        style={[
          styles.summaryCard,
          { backgroundColor: colors.primaryContainer },
        ]}
      >
        <View style={styles.summaryColLeft}>
          <Text
            style={[styles.summaryLabel, { color: colors.onPrimaryContainer }]}
          >
            Tổng sản lượng tịnh
          </Text>
          <Text style={[styles.summaryValue, { color: colors.primary }]}>
            {CurrencyUtils.formatWeightCompact(totalWeight)}
          </Text>
          <Text
            style={[styles.summaryMeta, { color: colors.onPrimaryContainer }]}
          >
            {filteredTickets.length} phiếu cân lưu trữ
          </Text>
        </View>

        <View style={styles.summaryColRight}>
          <Text
            style={[styles.summaryLabel, { color: colors.onPrimaryContainer }]}
          >
            Tổng doanh thu
          </Text>
          <Text style={[styles.summaryValue, { color: colors.primary }]}>
            {CurrencyUtils.formatMoney(totalRevenue)}
          </Text>
          <Pressable
            onPress={() => setShowSyncModal(true)}
            style={styles.cloudStatusRow}
          >
            <MaterialIcons
              name={currentUser ? 'cloud-done' : 'cloud-off'}
              size={14}
              color={currentUser ? colors.primary : colors.textSecondary}
            />
            <Text
              style={[
                styles.cloudStatusText,
                {
                  color: currentUser ? colors.primary : colors.textSecondary,
                },
              ]}
              numberOfLines={1}
            >
              {currentUser ? 'Firestore: Đã kết nối' : 'Chưa đăng nhập Cloud'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Search Bar */}
      <View
        style={[
          styles.searchWrap,
          {
            backgroundColor: colors.surface,
            borderColor: colors.outlineVariant,
          },
        ]}
      >
        <MaterialIcons name="search" size={20} color={colors.outline} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Tìm kiếm khách hàng, loại hàng, phiếu..."
          placeholderTextColor={colors.outline}
          returnKeyType="search"
          clearButtonMode="while-editing"
          style={[styles.searchInput, { color: colors.textPrimary }]}
        />
        {searchQuery.length > 0 && (
          <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
            <MaterialIcons name="close" size={18} color={colors.outline} />
          </Pressable>
        )}
      </View>

      {/* Filter Chips */}
      <View style={styles.filterContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {filterList.map((catName) => {
            const selected = selectedFilter === catName;
            return (
              <Pressable
                key={catName}
                onPress={() => setSelectedFilter(catName)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: selected ? colors.primary : colors.surface,
                    borderColor: selected
                      ? colors.primary
                      : colors.outlineVariant,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: selected ? '#FFFFFF' : colors.textPrimary },
                  ]}
                >
                  {catName}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Ticket List */}
      {isLoading ? (
        <View style={styles.emptyBox}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
            Đang tải dữ liệu phiếu cân...
          </Text>
        </View>
      ) : filteredTickets.length === 0 ? (
        <View style={styles.emptyBox}>
          <MaterialIcons name="scale" size={64} color={colors.outline} />
          <Text style={[styles.emptyTitle, { color: colors.textSecondary }]}>
            {searchQuery
              ? 'Không tìm thấy phiếu cân nào'
              : 'Chưa có phiếu cân nào'}
          </Text>
          <Text style={[styles.emptySub, { color: colors.outline }]}>
            Bấm &quot;Tạo phiếu mới&quot; để bắt đầu cân hàng!
          </Text>
        </View>
      ) : (
        <FlatList
          data={filteredTickets}
          keyExtractor={(item) => item.ticket.id}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[
            styles.listContent,
            { paddingBottom: 92 + insets.bottom },
          ]}
          renderItem={({ item }) => {
            const t = item.ticket;
            const cat = getCommodityCategory(t.commodityType);
            return (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/weighing/[id]',
                    params: { id: t.id },
                  })
                }
                style={[
                  styles.ticketCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.outlineVariant,
                  },
                ]}
              >
                <View style={styles.ticketHeader}>
                  <Text style={styles.catEmoji}>{cat.icon}</Text>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={[styles.ticketTitle, { color: colors.textPrimary }]}
                      numberOfLines={1}
                    >
                      {t.title}
                    </Text>
                    <Text
                      style={[
                        styles.ticketMeta,
                        { color: colors.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {t.customerName} • {CurrencyUtils.formatDate(t.createdAt)}
                    </Text>
                  </View>

                  <View style={styles.ticketActions}>
                    {t.isSynced && (
                      <MaterialIcons
                        name="cloud-done"
                        size={16}
                        color={colors.primary}
                      />
                    )}
                    <Pressable
                      onPress={() =>
                        router.push({
                          pathname: '/ticket/[id]',
                          params: { id: t.id },
                        })
                      }
                      hitSlop={8}
                      style={styles.cardActionBtn}
                    >
                      <MaterialIcons
                        name="receipt-long"
                        size={22}
                        color={colors.primary}
                      />
                    </Pressable>
                    <Pressable
                      onPress={() => confirmDeleteTicket(item)}
                      hitSlop={8}
                      style={styles.cardActionBtn}
                    >
                      <MaterialIcons
                        name="delete"
                        size={22}
                        color={colors.error}
                      />
                    </Pressable>
                  </View>
                </View>

                <View
                  style={[
                    styles.ticketStats,
                    { backgroundColor: colors.surfaceVariant },
                  ]}
                >
                  <View>
                    <Text
                      style={[
                        styles.statHint,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Số bao
                    </Text>
                    <Text
                      style={[styles.statVal, { color: colors.textPrimary }]}
                    >
                      {item.bagCount} bao
                    </Text>
                  </View>
                  <View>
                    <Text
                      style={[
                        styles.statHint,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Khối lượng tịnh
                    </Text>
                    <Text style={[styles.statVal, { color: colors.primary }]}>
                      {CurrencyUtils.formatWeight(item.netWeight)}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text
                      style={[
                        styles.statHint,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {t.isPaid ? 'Đã trả' : 'Thanh toán'}
                    </Text>
                    <Text style={[styles.statVal, { color: colors.secondary }]}>
                      {CurrencyUtils.formatMoney(item.finalPaymentAmount)}
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          }}
        />
      )}

      {/* Floating Action Button */}
      <Pressable
        onPress={() => setShowCreateModal(true)}
        style={[
          styles.fab,
          {
            backgroundColor: colors.primary,
            bottom: 18 + insets.bottom,
          },
        ]}
      >
        <MaterialIcons name="add" size={24} color="#FFFFFF" />
        <Text style={styles.fabText}>Tạo phiếu mới</Text>
      </Pressable>

      <CreateTicketModal
        visible={showCreateModal}
        onDismiss={() => setShowCreateModal(false)}
        onCreate={async (input) => {
          const newId = await createTicket(input);
          setShowCreateModal(false);
          router.push({ pathname: '/weighing/[id]', params: { id: newId } });
        }}
      />

      <AccountSyncModal
        visible={showSyncModal}
        unsyncedCount={unsyncedCount}
        totalTicketCount={tickets.length}
        onDismiss={() => setShowSyncModal(false)}
      />

      <DeleteAllModal
        visible={showDeleteAllModal}
        onDismiss={() => setShowDeleteAllModal(false)}
        onConfirm={deleteAllTicketsPermanently}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  brandBlock: { flex: 1 },
  brandTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  brandSub: {
    color: 'rgba(255,255,255,0.85)',
    fontSize: 11,
    fontWeight: '600',
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBtn: {
    padding: 6,
    position: 'relative',
  },
  unsyncedDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 9,
    height: 9,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  summaryCard: {
    margin: 12,
    borderRadius: 16,
    padding: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  summaryColLeft: { flex: 1 },
  summaryColRight: { flex: 1, alignItems: 'flex-end' },
  summaryLabel: { fontSize: 12, opacity: 0.85 },
  summaryValue: { fontSize: 19, fontWeight: '900', marginTop: 2 },
  summaryMeta: { fontSize: 12, opacity: 0.75, marginTop: 4 },
  cloudStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 5,
  },
  cloudStatusText: { fontSize: 11, fontWeight: '700' },
  searchWrap: {
    marginHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
  },
  filterContainer: {
    marginVertical: 8,
  },
  filterRow: {
    paddingHorizontal: 12,
    gap: 8,
  },
  filterChip: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '700',
  },
  emptyBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
  },
  listContent: {
    paddingHorizontal: 12,
    gap: 10,
  },
  ticketCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  ticketHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  catEmoji: { fontSize: 22 },
  ticketTitle: { fontSize: 16, fontWeight: '800' },
  ticketMeta: { fontSize: 12, marginTop: 2 },
  ticketActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  cardActionBtn: { padding: 4 },
  ticketStats: {
    marginTop: 10,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statHint: { fontSize: 11 },
  statVal: { fontSize: 14, fontWeight: '800', marginTop: 1 },
  fab: {
    position: 'absolute',
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 16,
    elevation: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
});
