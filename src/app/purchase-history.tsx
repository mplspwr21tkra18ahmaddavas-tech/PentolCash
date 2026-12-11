import React, { useCallback, useState } from "react";
import {
  View,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Text } from '../components/besar';
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { supabase } from "../lib/supabase";

type PurchaseRecord = {
  id: string;
  description: string | null;
  amount: number | string;
  transaction_date: string;
  created_at?: string;
};

const COLORS = {
  navy: "#101D2C",
  green: "#16A078",
  background: "#F5F7F8",
  white: "#FFFFFF",
  text: "#172B3A",
  muted: "#7B8794",
  border: "#E7ECEF",
  red: "#D95D5D",
};

const formatRupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

const formatDate = (value: string) => {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
};

export default function PurchaseHistoryScreen() {
  const [records, setRecords] = useState<PurchaseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const loadHistory = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setErrorMessage("");

    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      const user = authData.user;
      if (!user) throw new Error("Silakan login terlebih dahulu.");

      const { data, error } = await supabase
        .from("transactions")
        .select("id, description, amount, transaction_date, created_at")
        .eq("user_id", user.id)
        .eq("type", "expense")
        .eq("category", "Pembelian Bahan Baku")
        .order("transaction_date", { ascending: false })
        .order("created_at", { ascending: false });

      if (error) throw error;
      setRecords((data ?? []) as PurchaseRecord[]);
    } catch (error: any) {
      setErrorMessage(error?.message || "Gagal memuat riwayat pembelian.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const totalSpent = records.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={22} color={COLORS.white} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Riwayat Pembelian</Text>
          <Text style={styles.headerSubtitle}>Catatan pengeluaran bahan baku</Text>
        </View>
        <TouchableOpacity
          style={styles.addButton}
          onPress={() => router.push("/purchase" as never)}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={23} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadHistory(true)}
            tintColor={COLORS.green}
          />
        }
      >
        <View style={styles.summaryCard}>
          <View style={styles.summaryIcon}>
            <Ionicons name="wallet-outline" size={23} color={COLORS.green} />
          </View>
          <Text style={styles.summaryLabel}>Total pembelian tercatat</Text>
          <Text style={styles.summaryAmount}>{formatRupiah(totalSpent)}</Text>
          <Text style={styles.summaryFootnote}>
            {records.length} transaksi pembelian bahan baku
          </Text>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Semua Pembelian</Text>
          <Text style={styles.countText}>{records.length} data</Text>
        </View>

        {loading ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="large" color={COLORS.green} />
            <Text style={styles.stateText}>Memuat riwayat pembelian...</Text>
          </View>
        ) : errorMessage ? (
          <View style={styles.stateBox}>
            <Ionicons name="alert-circle-outline" size={34} color={COLORS.red} />
            <Text style={styles.errorText}>{errorMessage}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => loadHistory()}
            >
              <Text style={styles.retryText}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        ) : records.length === 0 ? (
          <View style={styles.stateBox}>
            <View style={styles.emptyIcon}>
              <Ionicons name="receipt-outline" size={32} color={COLORS.muted} />
            </View>
            <Text style={styles.emptyTitle}>Belum Ada Pembelian</Text>
            <Text style={styles.stateText}>
              Pembelian bahan baku yang dicatat akan muncul di halaman ini.
            </Text>
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.push("/purchase" as never)}
              activeOpacity={0.85}
            >
              <Ionicons name="cart-outline" size={18} color={COLORS.white} />
              <Text style={styles.primaryButtonText}>Catat Pembelian</Text>
            </TouchableOpacity>
          </View>
        ) : (
          records.map((item) => (
            <View key={item.id} style={styles.recordCard}>
              <View style={styles.recordTop}>
                <View style={styles.recordIcon}>
                  <Ionicons name="cart-outline" size={20} color={COLORS.green} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.recordTitle} numberOfLines={2}>
                    {item.description || "Pembelian bahan baku"}
                  </Text>
                  <Text style={styles.recordDate}>
                    {formatDate(item.transaction_date)}
                  </Text>
                </View>
                <Text style={styles.recordAmount}>
                  -{formatRupiah(Number(item.amount || 0))}
                </Text>
              </View>
              <View style={styles.recordFooter}>
                <View style={styles.expenseTag}>
                  <View style={styles.expenseDot} />
                  <Text style={styles.expenseTagText}>Pengeluaran</Text>
                </View>
                <Text style={styles.recordId}>#{item.id.slice(0, 8)}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: {
    backgroundColor: COLORS.navy,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { color: COLORS.white, fontSize: 19, fontWeight: "800" },
  headerSubtitle: { color: "#B9C5CE", fontSize: 12, marginTop: 3 },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: COLORS.green,
    alignItems: "center",
    justifyContent: "center",
  },
  content: { padding: 18, paddingBottom: 35 },
  summaryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 19,
    marginBottom: 25,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: "#E8F6F1",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 13,
  },
  summaryLabel: { color: COLORS.muted, fontSize: 13 },
  summaryAmount: {
    color: COLORS.navy,
    fontSize: 25,
    fontWeight: "800",
    marginTop: 5,
  },
  summaryFootnote: { color: COLORS.muted, fontSize: 11, marginTop: 6 },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  sectionTitle: { color: COLORS.text, fontSize: 16, fontWeight: "800" },
  countText: { color: COLORS.muted, fontSize: 12 },
  recordCard: {
    backgroundColor: COLORS.white,
    borderRadius: 17,
    padding: 15,
    marginBottom: 11,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  recordTop: { flexDirection: "row", alignItems: "center", gap: 11 },
  recordIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#E8F6F1",
    alignItems: "center",
    justifyContent: "center",
  },
  recordTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 19,
  },
  recordDate: { color: COLORS.muted, fontSize: 11, marginTop: 4 },
  recordAmount: {
    color: COLORS.red,
    fontSize: 12,
    fontWeight: "800",
    maxWidth: 115,
    textAlign: "right",
  },
  recordFooter: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: 13,
    paddingTop: 11,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  expenseTag: { flexDirection: "row", alignItems: "center", gap: 6 },
  expenseDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.red },
  expenseTagText: { color: COLORS.muted, fontSize: 10 },
  recordId: { color: "#A3ADB6", fontSize: 10 },
  stateBox: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 25,
    alignItems: "center",
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  stateText: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 19,
    marginTop: 10,
  },
  errorText: {
    color: COLORS.red,
    fontSize: 12,
    textAlign: "center",
    marginTop: 10,
  },
  retryButton: {
    marginTop: 15,
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: "#FCEEEE",
    borderRadius: 11,
  },
  retryText: { color: COLORS.red, fontSize: 12, fontWeight: "700" },
  emptyIcon: {
    width: 62,
    height: 62,
    borderRadius: 20,
    backgroundColor: "#F0F3F5",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 15,
    fontWeight: "800",
    marginTop: 13,
  },
  primaryButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: COLORS.green,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 12,
    marginTop: 17,
  },
  primaryButtonText: { color: COLORS.white, fontSize: 12, fontWeight: "800" },
});
