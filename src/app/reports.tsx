
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Text } from '../components/besar';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase } from '../lib/supabase';

type Transaction = {
  id: string;
  type: 'income' | 'expense';
  category: string;
  description: string;
  amount: number;
  transaction_date: string;
};

const formatRupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value);

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

export default function ReportsScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'all'>('day');
  const [typeFilter, setTypeFilter] = useState<
    'all' | 'income' | 'expense'
  >('all');
  const [section, setSection] = useState<'summary' | 'history'>('summary');

  const loadTransactions = useCallback(async () => {
    try {
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError || !authData.user) {
        setTransactions([]);
        return;
      }

      const { data, error } = await supabase
        .from('transactions')
        .select(
          'id, type, category, description, amount, transaction_date'
        )
        .eq('user_id', authData.user.id)
        .order('transaction_date', { ascending: false });

      if (error) throw error;

      setTransactions((data || []) as Transaction[]);
    } catch (error: any) {
      console.log('Gagal memuat laporan:', error.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  const periodTransactions = useMemo(() => {
    if (period === 'all') return transactions;

    if (period === 'day' || period === 'week') {
      const key = (d: Date) =>
        [
          d.getFullYear(),
          String(d.getMonth() + 1).padStart(2, '0'),
          String(d.getDate()).padStart(2, '0'),
        ].join('-');
      const end = new Date();
      const start = new Date();
      // Minggu dihitung mulai hari Senin
      if (period === 'week') start.setDate(start.getDate() - ((start.getDay() + 6) % 7));

      return transactions.filter((item) => {
        const date = item.transaction_date.slice(0, 10);
        return date >= key(start) && date <= key(end);
      });
    }

    const now = new Date();

    return transactions.filter((item) => {
      const date = new Date(item.transaction_date);
      return (
        date.getMonth() === now.getMonth() &&
        date.getFullYear() === now.getFullYear()
      );
    });
  }, [transactions, period]);

  const income = periodTransactions
    .filter((item) => item.type === 'income')
    .reduce((total, item) => total + Number(item.amount), 0);

  const expense = periodTransactions
    .filter((item) => item.type === 'expense')
    .reduce((total, item) => total + Number(item.amount), 0);

  const balance = income - expense;
  const maxValue = Math.max(income, expense, 1);

  const filteredTransactions = periodTransactions.filter((item) => {
    if (typeFilter === 'all') return true;
    return item.type === typeFilter;
  });

  const onRefresh = () => {
    setRefreshing(true);
    loadTransactions();
  };

 
 return (
    <View style={styles.container}>
      <StatusBar
  barStyle="dark-content"
/>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color="#111C2E" />
        </TouchableOpacity>

        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Laporan Keuangan</Text>
          <Text style={styles.headerSubtitle}>
            Pantau keuangan usaha pentolmu
          </Text>
        </View>

        <TouchableOpacity onPress={onRefresh} style={styles.refreshButton}>
          <Ionicons name="refresh" size={21} color="#0F7A55" />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#0F7A55"
          />
        }
        contentContainerStyle={styles.content}
      >
        <View style={styles.periodRow}>
          {([
            ['day', 'Hari Ini'],
            ['week', 'Minggu Ini'],
            ['month', 'Bulan Ini'],
            ['all', 'Semua'],
          ] as const).map(([value, label]) => (
            <TouchableOpacity
              key={value}
              style={[styles.periodButton, period === value && styles.periodActive]}
              onPress={() => setPeriod(value)}
            >
              <Text style={[styles.periodText, period === value && styles.periodTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator size="large" color="#0F7A55" />
            <Text style={styles.loadingText}>Memuat laporan...</Text>
          </View>
        ) : (
          <>
            <View style={styles.balanceCard}>
              <Text style={styles.balanceLabel}>Saldo Bersih</Text>
              <Text style={styles.balanceValue}>
                {formatRupiah(balance)}
              </Text>
              <Text style={styles.balanceDescription}>
                Pemasukan dikurangi pengeluaran
              </Text>
            </View>

            <View style={styles.summaryRow}>
              <View style={styles.summaryCard}>
                <View style={styles.summaryIconIncome}>
                  <Ionicons
                    name="trending-up"
                    size={19}
                    color="#0F7A55"
                  />
                </View>
                <Text style={styles.summaryLabel}>Pemasukan</Text>
                <Text style={styles.incomeValue}>
                  {formatRupiah(income)}
                </Text>
              </View>

              <View style={styles.summaryCard}>
                <View style={styles.summaryIconExpense}>
                  <Ionicons
                    name="trending-down"
                    size={19}
                    color="#C0392B"
                  />
                </View>
                <Text style={styles.summaryLabel}>Pengeluaran</Text>
                <Text style={styles.expenseValue}>
                  {formatRupiah(expense)}
                </Text>
              </View>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Perbandingan Keuangan</Text>
              <Text style={styles.cardSubtitle}>
                Grafik pemasukan dan pengeluaran
              </Text>

              <View style={styles.chartItem}>
                <View style={styles.chartLabelRow}>
                  <Text style={styles.chartLabel}>Pemasukan</Text>
                  <Text style={styles.chartAmount}>
                    {formatRupiah(income)}
                  </Text>
                </View>
                <View style={styles.chartTrack}>
                  <View
                    style={[
                      styles.chartBarIncome,
                      { width: `${(income / maxValue) * 100}%` },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.chartItem}>
                <View style={styles.chartLabelRow}>
                  <Text style={styles.chartLabel}>Pengeluaran</Text>
                  <Text style={styles.chartAmount}>
                    {formatRupiah(expense)}
                  </Text>
                </View>
                <View style={styles.chartTrack}>
                  <View
                    style={[
                      styles.chartBarExpense,
                      { width: `${(expense / maxValue) * 100}%` },
                    ]}
                  />
                </View>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.cardTitle}>Aktivitas Keuangan</Text>
            </View>

            <View style={styles.sectionTabs}>
              <TouchableOpacity
                style={[
                  styles.sectionTab,
                  section === 'summary' && styles.sectionTabActive,
                ]}
                onPress={() => setSection('summary')}
              >
                <Text
                  style={[
                    styles.sectionTabText,
                    section === 'summary' && styles.sectionTabTextActive,
                  ]}
                >
                  Ringkasan
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.sectionTab,
                  section === 'history' && styles.sectionTabActive,
                ]}
                onPress={() => setSection('history')}
              >
                <Text
                  style={[
                    styles.sectionTabText,
                    section === 'history' && styles.sectionTabTextActive,
                  ]}
                >
                  Riwayat Transaksi
                </Text>
              </TouchableOpacity>
            </View>

            {section === 'summary' ? (
              <View style={styles.card}>
                <View style={styles.historyHeader}>
                  <Text style={styles.cardTitle}>Transaksi Terbaru</Text>
                  <TouchableOpacity
                    onPress={() => setSection('history')}
                  >
                    <Text style={styles.seeAll}>Lihat semua</Text>
                  </TouchableOpacity>
                </View>

                {periodTransactions.length === 0 ? (
                  <EmptyState />
                ) : (
                  periodTransactions.slice(0, 5).map((item) => (
                    <TransactionItem key={item.id} item={item} />
                  ))
                )}
              </View>
            ) : (
              <View style={styles.card}>
                <View style={styles.filterRow}>
                  {[
                    { label: 'Semua', value: 'all' },
                    { label: 'Pemasukan', value: 'income' },
                    { label: 'Pengeluaran', value: 'expense' },
                  ].map((filter) => (
                    <TouchableOpacity
                      key={filter.value}
                      style={[
                        styles.filterButton,
                        typeFilter === filter.value &&
                          styles.filterActive,
                      ]}
                      onPress={() =>
                        setTypeFilter(filter.value as any)
                      }
                    >
                      <Text
                        style={[
                          styles.filterText,
                          typeFilter === filter.value &&
                            styles.filterTextActive,
                        ]}
                      >
                        {filter.label}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {filteredTransactions.length === 0 ? (
                  <EmptyState />
                ) : (
                  filteredTransactions.map((item) => (
                    <TransactionItem key={item.id} item={item} />
                  ))
                )}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function TransactionItem({ item }: { item: Transaction }) {
  const isIncome = item.type === 'income';

  return (
    <View style={styles.transactionItem}>
      <View
        style={[
          styles.transactionIcon,
          {
            backgroundColor: isIncome ? '#E8F6F1' : '#FDECEC',
          },
        ]}
      >
        <Ionicons
          name={isIncome ? 'arrow-down' : 'arrow-up'}
          size={19}
          color={isIncome ? '#0F7A55' : '#C0392B'}
        />
      </View>

      <View style={styles.transactionInfo}>
        <Text style={styles.transactionCategory}>
          {item.category}
        </Text>
        <Text style={styles.transactionDescription} numberOfLines={1}>
          {item.description || item.category}
        </Text>
        <Text style={styles.transactionDate}>
          {formatDate(item.transaction_date)}
        </Text>
      </View>

      <Text
        style={[
          styles.transactionAmount,
          { color: isIncome ? '#0F7A55' : '#C0392B' },
        ]}
      >
        {isIncome ? '+' : '-'}
        {formatRupiah(Number(item.amount))}
      </Text>
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.emptyState}>
      <Ionicons name="receipt-outline" size={38} color="#64748B" />
      <Text style={styles.emptyTitle}>Belum ada transaksi</Text>
      <Text style={styles.emptyDescription}>
        Transaksi yang kamu catat akan muncul di sini.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F7F9',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 20,
    backgroundColor: '#FFFFFF',
    gap: 13,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#E8EBF0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#111C2E',
    fontSize: 19,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: '#5F6B7A',
    fontSize: 12,
    marginTop: 4,
  },
  refreshButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#E8EBF0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  periodRow: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    padding: 5,
    borderRadius: 13,
    marginBottom: 18,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    borderRadius: 10,
  },
  periodActive: {
    backgroundColor: '#13966A',
  },
  periodText: {
    color: '#5F6B7A',
    fontWeight: '600',
    fontSize: 13,
  },
  periodTextActive: {
    color: '#FFFFFF',
  },
  balanceCard: {
    backgroundColor: '#E8F6F1',
    borderRadius: 20,
    padding: 22,
    borderWidth: 1,
    borderColor: '#BFE3D4',
    marginBottom: 14,
  },
  balanceLabel: {
    color: '#5F6B7A',
    fontSize: 13,
  },
  balanceValue: {
    color: '#111C2E',
    fontSize: 27,
    fontWeight: 'bold',
    marginTop: 10,
  },
  balanceDescription: {
    color: '#5F6B7A',
    fontSize: 12,
    marginTop: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 15,
    borderRadius: 17,
    minHeight: 120,
  },
  summaryIconIncome: {
    backgroundColor: '#E8F6F1',
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  summaryIconExpense: {
    backgroundColor: '#FDECEC',
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  summaryLabel: {
    color: '#5F6B7A',
    fontSize: 12,
  },
  incomeValue: {
    color: '#0F7A55',
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 7,
  },
  expenseValue: {
    color: '#C0392B',
    fontSize: 15,
    fontWeight: 'bold',
    marginTop: 7,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 17,
    marginBottom: 18,
  },
  cardTitle: {
    color: '#111C2E',
    fontSize: 16,
    fontWeight: 'bold',
  },
  cardSubtitle: {
    color: '#5F6B7A',
    fontSize: 12,
    marginTop: 6,
    marginBottom: 22,
  },
  chartItem: {
    marginBottom: 19,
  },
  chartLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 9,
  },
  chartLabel: {
    color: '#334155',
    fontSize: 13,
  },
  chartAmount: {
    color: '#111C2E',
    fontSize: 12,
    fontWeight: '600',
  },
  chartTrack: {
    height: 10,
    backgroundColor: '#E8EBF0',
    borderRadius: 10,
    overflow: 'hidden',
  },
  chartBarIncome: {
    height: 10,
    backgroundColor: '#36D399',
    borderRadius: 10,
  },
  chartBarExpense: {
    height: 10,
    backgroundColor: '#FB7185',
    borderRadius: 10,
  },
  sectionHeader: {
    marginBottom: 12,
  },
  sectionTabs: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    padding: 5,
    marginBottom: 15,
  },
  sectionTab: {
    flex: 1,
    paddingVertical: 11,
    alignItems: 'center',
    borderRadius: 10,
  },
  sectionTabActive: {
    backgroundColor: '#13966A',
  },
  sectionTabText: {
    color: '#5F6B7A',
    fontSize: 12,
    fontWeight: '600',
  },
  sectionTabTextActive: {
    color: '#FFFFFF',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  seeAll: {
    color: '#0F7A55',
    fontSize: 12,
    fontWeight: '600',
  },
  transactionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E6EB',
    gap: 11,
  },
  transactionIcon: {
    width: 39,
    height: 39,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  transactionInfo: {
    flex: 1,
  },
  transactionCategory: {
    color: '#111C2E',
    fontSize: 13,
    fontWeight: '600',
  },
  transactionDescription: {
    color: '#5F6B7A',
    fontSize: 11,
    marginTop: 4,
  },
  transactionDate: {
    color: '#64748B',
    fontSize: 10,
    marginTop: 4,
  },
  transactionAmount: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  filterRow: {
    flexDirection: 'row',
    gap: 7,
    marginBottom: 8,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    backgroundColor: '#E8EBF0',
    alignItems: 'center',
  },
  filterActive: {
    backgroundColor: '#13966A',
  },
  filterText: {
    color: '#5F6B7A',
    fontSize: 11,
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 30,
  },
  emptyTitle: {
    color: '#111C2E',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 12,
  },
  emptyDescription: {
    color: '#5F6B7A',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
  },
  loading: {
    paddingVertical: 80,
    alignItems: 'center',
  },
  loadingText: {
    color: '#5F6B7A',
    marginTop: 12,
  },
});
