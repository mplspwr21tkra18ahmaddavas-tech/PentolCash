
import React, { useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";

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

export default function HomeScreen() {
  const [activeTab, setActiveTab] = useState("Home");

  const transactions = [
    {
      title: "Penjualan Pentol",
      date: "Hari ini, 09:30",
      amount: "+ Rp150.000",
      type: "income",
      icon: "cart-outline" as const,
    },
    {
      title: "Pembelian Bahan Baku",
      date: "Hari ini, 08:15",
      amount: "- Rp50.000",
      type: "expense",
      icon: "basket-outline" as const,
    },
    {
      title: "Penjualan Pentol",
      date: "Kemarin, 17:20",
      amount: "+ Rp120.000",
      type: "income",
      icon: "cart-outline" as const,
    },
  ];

  const quickMenus = [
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
      title: "Laporan",
      icon: "bar-chart-outline" as const,
      color: "#6477C7",
    },
  ];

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
            <Text style={styles.greeting}>SELAMAT PAGI 👋</Text>
            <Text style={styles.userName}>Pemilik Pentol</Text>
          </View>

          <TouchableOpacity style={styles.notification}>
            <Ionicons
              name="notifications-outline"
              size={23}
              color={COLORS.navy}
            />
            <View style={styles.notificationDot} />
          </TouchableOpacity>
        </View>

        {/* BUSINESS LABEL */}
        <View style={styles.businessLabel}>
          <Ionicons name="storefront-outline" size={16} color={COLORS.green} />
          <Text style={styles.businessText}>Usaha Pentol Saya</Text>
          <Ionicons name="chevron-down" size={15} color={COLORS.muted} />
        </View>

        {/* BALANCE CARD */}
        <View style={styles.balanceCard}>
          <View style={styles.balanceHeader}>
            <View>
              <Text style={styles.balanceLabel}>
                TOTAL SALDO USAHA
              </Text>
              <Text style={styles.balanceAmount}>
                Rp 2.450.000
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
              <Text style={styles.balanceSmallLabel}>Pemasukan</Text>
              <Text style={styles.balanceIncome}>+ Rp300.000</Text>
            </View>

            <View>
              <Text style={styles.balanceSmallLabel}>Pengeluaran</Text>
              <Text style={styles.balanceExpense}>- Rp120.000</Text>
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
            <Text style={styles.profitAmount}>Rp180.000</Text>
          </View>

          <View style={styles.profitBadge}>
            <Text style={styles.profitBadgeText}>+12%</Text>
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
              onPress={() => setActiveTab(menu.title)}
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

              <Text style={styles.menuTitle}>{menu.title}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* AI ASSISTANT */}
        <TouchableOpacity
          style={styles.aiCard}
          onPress={() => setActiveTab("AI")}
        >
          <View style={styles.aiIcon}>
            <Ionicons name="sparkles" size={24} color={COLORS.gold} />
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

        {/* TRANSACTIONS */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Transaksi Terakhir</Text>

          <TouchableOpacity>
            <Text style={styles.seeAll}>Lihat Semua</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.transactionCard}>
          {transactions.map((item, index) => (
            <View key={index}>
              <View style={styles.transactionRow}>
                <View style={styles.transactionIcon}>
                  <Ionicons
                    name={item.icon}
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
                    {item.title}
                  </Text>
                  <Text style={styles.transactionDate}>
                    {item.date}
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
                  {item.amount}
                </Text>
              </View>

              {index !== transactions.length - 1 && (
                <View style={styles.transactionDivider} />
              )}
            </View>
          ))}
        </View>

        <Text style={styles.footerText}>
          PentolCash • Kelola Usaha Lebih Cerdas
        </Text>
      </ScrollView>

      {/* BOTTOM NAVIGATION */}
      <View style={styles.bottomNav}>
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
              onPress={() => setActiveTab(item.name)}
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
  notificationDot: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.red,
    top: 9,
    right: 10,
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
  profitBadge: {
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  profitBadgeText: {
    color: COLORS.green,
    fontWeight: "700",
    fontSize: 11,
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
    justifyContent: "space-between",
    backgroundColor: COLORS.white,
    borderRadius: 20,
    paddingVertical: 20,
    paddingHorizontal: 10,
  },
  menuItem: {
    alignItems: "center",
    flex: 1,
    gap: 9,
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
