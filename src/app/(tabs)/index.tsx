
import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { supabase } from "../../lib/supabase";

const COLORS = {
  navy: "#101D2C",
  green: "#16A078",
  lightGreen: "#E8F5EF",
  gold: "#D9AE62",
  background: "#F5F7F8",
  white: "#FFFFFF",
  text: "#1D2939",
  muted: "#84909E",
  red: "#E46B6B",
};

type Transaction = {
  id: string;
  type: "income" | "expense";
  category: string;
  description: string | null;
  amount: number;
  transaction_date: string;
};

const formatRupiah = (value: number) => {
  return "Rp " + Math.round(value).toLocaleString("id-ID");
};

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const [userName, setUserName] = useState("Pengguna PentolCash");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [totalIncome, setTotalIncome] = useState(0);
  const [totalExpense, setTotalExpense] = useState(0);
  const [todayIncome, setTodayIncome] = useState(0);
  const [todayExpense, setTodayExpense] = useState(0);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("Home");

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);

      // Mengambil data pengguna yang sedang login
      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user) {
        router.replace("/(auth)/login");
        return;
      }

      const userId = authData.user.id;

      // Mengambil nama pengguna dari tabel profiles
      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", userId)
        .single();

      if (profileError) throw profileError;

      if (profile?.full_name) {
        setUserName(profile.full_name);
      }

      // Mengambil seluruh transaksi milik pengguna
      const { data, error } = await supabase
        .from("transactions")
        .select(
          "id, type, category, description, amount, transaction_date"
        )
        .eq("user_id", userId)
        .order("transaction_date", { ascending: false });

      if (error) throw error;

      const transactionData = (data || []) as Transaction[];

      setTransactions(transactionData);

      // Menghitung total pemasukan dan pengeluaran
      let income = 0;
      let expense = 0;
      let incomeToday = 0;
      let expenseToday = 0;

      const today = new Date().toDateString();

      transactionData.forEach((item) => {
        const amount = Number(item.amount) || 0;

        if (item.type === "income") {
          income += amount;
        } else if (item.type === "expense") {
          expense += amount;
        }

        const transactionDay = new Date(
          item.transaction_date
        ).toDateString();

        if (transactionDay === today) {
          if (item.type === "income") {
            incomeToday += amount;
          } else if (item.type === "expense") {
            expenseToday += amount;
          }
        }
      });

      setTotalIncome(income);
      setTotalExpense(expense);
      setTodayIncome(incomeToday);
      setTodayExpense(expenseToday);
    } catch (error) {
      console.log("Dashboard error:", error);

      Alert.alert(
        "Gagal memuat dashboard",
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan saat mengambil data."
      );
    } finally {
      setLoading(false);
    }
  };

  const balance = totalIncome - totalExpense;
  const todayProfit = todayIncome - todayExpense;

  const quickMenus = [
    {
      title: "Penjualan",
      icon: "cart-outline" as const,
      color: COLORS.green,
    },
    {
      title: "Pemasukan",
      icon: "add-circle-outline" as const,
      color: COLORS.green,
    },
    {
      title: "Pengeluaran",
      icon: "remove-circle-outline" as const,
      color: COLORS.red,
    },
    {
      title: "Stok",
      icon: "cube-outline" as const,
      color: COLORS.gold,
    },
    {
      title: "Produk",
      icon: "pricetag-outline" as const,
      color: "#6477C7",
    },
    {
      title: "Resep",
      icon: "restaurant-outline" as const,
      color: "#D18B55",
    },
    {
      title: "Laporan",
      icon: "bar-chart-outline" as const,
      color: "#6477C7",
    },
  ];

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* HEADER */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>SELAMAT DATANG 👋</Text>
            <Text style={styles.userName}>{userName}</Text>
          </View>

        </View>

        {/* BUSINESS LABEL */}
        <View style={styles.businessLabel}>
          <Ionicons
            name="storefront-outline"
            size={16}
            color={COLORS.green}
          />
          <Text style={styles.businessText}>Usaha Pentol Saya</Text>
          <Ionicons
            name="chevron-down"
            size={15}
            color={COLORS.muted}
          />
        </View>

        {/* BALANCE CARD */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <View>
              <Text style={styles.balanceLabel}>
                TOTAL SALDO USAHA
              </Text>

              <Text style={styles.balanceAmount}>
                {formatRupiah(balance)}
              </Text>
            </View>

            <View style={styles.walletIcon}>
              <Ionicons
                name="wallet-outline"
                size={25}
                color={COLORS.gold}
              />
            </View>
          </View>

          <View style={styles.balanceDivider} />

          <View style={styles.balanceFooter}>
            <View>
              <Text style={styles.balanceSmallLabel}>
                Pemasukan
              </Text>
              <Text style={styles.balanceIncome}>
                + {formatRupiah(totalIncome)}
              </Text>
            </View>

            <View>
              <Text style={styles.balanceSmallLabel}>
                Pengeluaran
              </Text>
              <Text style={styles.balanceExpense}>
                - {formatRupiah(totalExpense)}
              </Text>
            </View>
          </View>

          <View style={styles.cardDecoration} />
        </View>

        {/* PROFIT SUMMARY */}
        <View style={styles.profitCard}>
          <View style={styles.profitIcon}>
            <Ionicons
              name="trending-up-outline"
              size={22}
              color={COLORS.green}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.profitLabel}>
              Keuntungan Hari Ini
            </Text>

            <Text style={styles.profitAmount}>
              {formatRupiah(todayProfit)}
            </Text>
          </View>
        </View>

        {/* QUICK MENU */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Menu Utama</Text>
          <Text style={styles.sectionSubtitle}>Kelola usaha</Text>
        </View>

        <View style={styles.menuGrid}>
          {quickMenus.map((menu) => (
            <TouchableOpacity
              key={menu.title}
              style={styles.menuItem}
              onPress={() => {
                if (menu.title === "Penjualan") {
                  router.push("/sales" as never);
                } else if (menu.title === "Stok") {
                  router.push("/stock");
                } else if (menu.title === "Laporan") {
                  router.push("/reports");
                } else if (menu.title === "Produk") {
                  router.push("/products" as never);
                } else if (menu.title === "Resep") {
                  router.push("/recipes" as never);
                } else {
                  router.push({
                    pathname: "/transaction",
                    params: { type: menu.title === "Pengeluaran" ? "expense" : "income" },
                  });
                }
              }}
            >
              <View
                style={[
                  styles.menuIcon,
                  { backgroundColor: menu.color + "18" },
                ]}
              >
                <Ionicons
                  name={menu.icon}
                  size={27}
                  color={menu.color}
                />
              </View>

              <Text style={styles.menuTitle}>
                {menu.title}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* AI ASSISTANT */}
        <TouchableOpacity
          style={styles.aiCard}
          onPress={() => router.push("/ai")}
        >
          <View style={styles.aiIcon}>
            <Ionicons
              name="sparkles"
              size={24}
              color={COLORS.gold}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.aiTitle}>PentolCash AI</Text>

            <Text style={styles.aiDescription}>
              Dapatkan analisis dan rekomendasi keuangan usahamu.
            </Text>

            <Text style={styles.aiAction}>
              Tanya asisten AI →
            </Text>
          </View>
        </TouchableOpacity>

        {/* RECIPE MANAGEMENT */}
        <TouchableOpacity
          style={styles.recipeCard}
          onPress={() => router.push("/recipes" as never)}
        >
          <View style={styles.recipeIcon}>
            <Ionicons
              name="restaurant-outline"
              size={25}
              color={COLORS.green}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.recipeTitle}>
              Manajemen Resep
            </Text>

            <Text style={styles.recipeDescription}>
              Kelola bahan, resep pentol, dan hitung biaya produksi.
            </Text>

            <Text style={styles.recipeAction}>
              Kelola resep →
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={20}
            color={COLORS.green}
          />
        </TouchableOpacity>

        {/* TRANSACTIONS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Transaksi Terakhir
          </Text>

          <TouchableOpacity onPress={() => router.push("/history" as never)}>
            <Text style={styles.seeAll}>Ubah / Hapus</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.transactionCard}>
          {loading ? (
            <View style={styles.emptyContainer}>
              <ActivityIndicator
                size="large"
                color={COLORS.green}
              />
              <Text style={styles.emptyText}>
                Memuat transaksi...
              </Text>
            </View>
          ) : transactions.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons
                name="receipt-outline"
                size={35}
                color={COLORS.muted}
              />
              <Text style={styles.emptyTitle}>
                Belum ada transaksi
              </Text>
              <Text style={styles.emptyText}>
                Transaksi yang kamu tambahkan akan muncul di sini.
              </Text>
            </View>
          ) : (
            transactions.slice(0, 5).map((item, index) => (
              <View key={item.id}>
                <View style={styles.transactionRow}>
                  <View style={styles.transactionIcon}>
                    <Ionicons
                      name={
                        item.type === "income"
                          ? "cart-outline"
                          : "basket-outline"
                      }
                      size={21}
                      color={
                        item.type === "income"
                          ? COLORS.green
                          : COLORS.red
                      }
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.transactionTitle}>
                      {item.description || item.category}
                    </Text>

                    <Text style={styles.transactionDate}>
                      {formatDate(item.transaction_date)}
                    </Text>
                  </View>

                  <Text
                    style={[
                      styles.transactionAmount,
                      {
                        color:
                          item.type === "income"
                            ? COLORS.green
                            : COLORS.red,
                      },
                    ]}
                  >
                    {item.type === "income" ? "+" : "-"}{" "}
                    {formatRupiah(Number(item.amount))}
                  </Text>
                </View>

                {index !== Math.min(transactions.length, 5) - 1 && (
                  <View style={styles.transactionDivider} />
                )}
              </View>
            ))
          )}
        </View>

        <Text style={styles.footerText}>
          PentolCash • Kelola Usaha Lebih Cerdas
        </Text>
      </ScrollView>

      {/* BOTTOM NAVIGATION */}
      <View style={[styles.bottomNav, { paddingBottom: insets.bottom + 12 }]}>
        {[
          { name: "Home", icon: "home-outline" as const },
          { name: "Transaksi", icon: "receipt-outline" as const },
          { name: "Stok", icon: "cube-outline" as const },
          { name: "AI", icon: "sparkles-outline" as const },
          { name: "Profil", icon: "person-outline" as const },
        ].map((item) => {
          const selected = activeTab === item.name;

          return (
            <TouchableOpacity
              key={item.name}
              style={styles.navItem}
              onPress={() => {
  if (item.name === "Transaksi") {
    router.push("/transaction");
  } else if (item.name === "Stok") {
    router.push("/stock");
  } else if (item.name === "AI") {
    router.push("/ai");
  } else if (item.name === "Profil") {
    router.push("/profile" as never);
  } else {
    setActiveTab(item.name);
  }
}}
            >
              <Ionicons
                name={item.icon}
                size={22}
                color={selected ? COLORS.green : COLORS.muted}
              />

              <Text
                style={[
                  styles.navText,
                  selected && styles.navTextActive,
                ]}
              >
                {item.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 55,
    paddingBottom: 25,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  greeting: {
    fontSize: 11,
    color: COLORS.muted,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  userName: {
    fontSize: 23,
    fontWeight: "800",
    color: COLORS.navy,
    marginTop: 5,
  },
  notification: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: COLORS.white,
    alignItems: "center",
    justifyContent: "center",
  },
  businessLabel: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 7,
    marginBottom: 18,
  },
  businessText: {
    color: COLORS.green,
    fontWeight: "600",
    fontSize: 12,
  },
  balanceCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 22,
    padding: 22,
    overflow: "hidden",
  },
  balanceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  balanceLabel: {
    color: "#A9B8C8",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.2,
  },
  balanceAmount: {
    color: COLORS.white,
    fontSize: 28,
    fontWeight: "800",
    marginTop: 10,
  },
  walletIcon: {
    width: 48,
    height: 48,
    backgroundColor: "#FFFFFF15",
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  balanceDivider: {
    height: 1,
    backgroundColor: "#FFFFFF20",
    marginVertical: 20,
  },
  balanceFooter: {
    flexDirection: "row",
    gap: 45,
  },
  balanceSmallLabel: {
    color: "#A9B8C8",
    fontSize: 11,
  },
  balanceIncome: {
    color: "#5DE0AA",
    fontSize: 14,
    fontWeight: "700",
    marginTop: 6,
  },
  balanceExpense: {
    color: "#FF9999",
    fontSize: 14,
    fontWeight: "700",
    marginTop: 6,
  },
  cardDecoration: {
    position: "absolute",
    width: 145,
    height: 145,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: "#FFFFFF12",
    right: -65,
    top: -75,
  },
  profitCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    marginTop: 15,
    gap: 12,
  },
  profitIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: COLORS.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  profitLabel: {
    color: COLORS.muted,
    fontSize: 11,
  },
  profitAmount: {
    color: COLORS.navy,
    fontWeight: "800",
    fontSize: 18,
    marginTop: 4,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 27,
    marginBottom: 15,
  },
  sectionTitle: {
    color: COLORS.navy,
    fontWeight: "800",
    fontSize: 17,
  },
  sectionSubtitle: {
    color: COLORS.muted,
    fontSize: 11,
  },
  menuGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    backgroundColor: COLORS.white,
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  menuItem: {
    alignItems: "center",
    width: "33.33%",
    flex: 0,
    gap: 9,
    paddingVertical: 12,
  },
  menuIcon: {
    width: 51,
    height: 51,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  menuTitle: {
    color: COLORS.text,
    fontSize: 10,
    fontWeight: "600",
  },
  aiCard: {
    marginTop: 20,
    backgroundColor: "#192D3B",
    borderRadius: 20,
    padding: 17,
    flexDirection: "row",
    gap: 13,
    alignItems: "center",
  },
  aiIcon: {
    width: 45,
    height: 45,
    backgroundColor: "#FFFFFF15",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  aiTitle: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: "800",
  },
  aiDescription: {
    color: "#C3D0D9",
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },
  aiAction: {
    color: COLORS.gold,
    fontWeight: "700",
    fontSize: 11,
    marginTop: 8,
  },
    recipeCard: {
    marginTop: 14,
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 17,
    flexDirection: "row",
    gap: 13,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E3EEE9",
  },

  recipeIcon: {
    width: 48,
    height: 48,
    backgroundColor: COLORS.lightGreen,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },

  recipeTitle: {
    color: COLORS.navy,
    fontSize: 15,
    fontWeight: "800",
  },

  recipeDescription: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 5,
  },

  recipeAction: {
    color: COLORS.green,
    fontWeight: "700",
    fontSize: 11,
    marginTop: 8,
  },
  seeAll: {
    color: COLORS.green,
    fontSize: 12,
    fontWeight: "700",
  },
  transactionCard: {
    backgroundColor: COLORS.white,
    borderRadius: 19,
    paddingHorizontal: 15,
  },
  transactionRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    gap: 11,
  },
  transactionIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  transactionTitle: {
    color: COLORS.text,
    fontWeight: "700",
    fontSize: 12,
  },
  transactionDate: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 5,
  },
  transactionAmount: {
    fontSize: 11,
    fontWeight: "800",
  },
  transactionDivider: {
    height: 1,
    backgroundColor: "#EEF0F2",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 30,
    gap: 10,
  },
  emptyTitle: {
    color: COLORS.text,
    fontSize: 13,
    fontWeight: "700",
  },
  emptyText: {
    color: COLORS.muted,
    fontSize: 11,
    textAlign: "center",
  },
  footerText: {
    textAlign: "center",
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 25,
  },
  bottomNav: {
    flexDirection: "row",
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: "#EDF0F2",
    paddingTop: 12,
    paddingBottom: 22,
    justifyContent: "space-around",
  },
  navItem: {
    alignItems: "center",
    gap: 5,
    flex: 1,
  },
  navText: {
    fontSize: 9,
    color: COLORS.muted,
    fontWeight: "600",
  },
  navTextActive: {
    color: COLORS.green,
    fontWeight: "800",
  },
});
