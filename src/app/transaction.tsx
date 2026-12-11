
import { angkaSaja, ribuan } from '../lib/format';
import React, { useState } from "react";
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from "react-native";
import { Text, TextInput, Alert } from '../components/besar';
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { supabase } from "../lib/supabase";

const COLORS = {
  navy: "#101D2C",
  green: "#16A078",
  lightGreen: "#E8F5EF",
  red: "#E46B6B",
  background: "#F5F7F8",
  white: "#FFFFFF",
  text: "#1D2939",
  muted: "#84909E",
  gold: "#D9AE62",
};

const incomeCategories = [
  "Penjualan Pentol",
  "Penjualan Minuman",
  "Penjualan Lainnya",
];

const expenseCategories = [
  "Pembelian Bahan Baku",
  "Pembelian Kemasan",
  "Transportasi",
  "Biaya Operasional",
  "Lainnya",
];

export default function TransactionScreen() {
  const params = useLocalSearchParams<{ type?: string }>();
  const initialType = params.type === "expense" ? "expense" : "income";
  const [type, setType] = useState<"income" | "expense">(initialType);
  const [category, setCategory] = useState(
    initialType === "income" ? incomeCategories[0] : expenseCategories[0]
  );
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);

  const categories =
    type === "income" ? incomeCategories : expenseCategories;

  const changeType = (newType: "income" | "expense") => {
    setType(newType);
    setCategory(
      newType === "income"
        ? incomeCategories[0]
        : expenseCategories[0]
    );
  };

  const saveTransaction = async () => {
    const numericAmount = Number(amount.replace(/\D/g, ""));

    if (!amount.trim() || numericAmount <= 0) {
      Alert.alert("Perhatian", "Masukkan nominal transaksi yang valid.");
      return;
    }

    if (!category) {
      Alert.alert("Perhatian", "Pilih kategori transaksi.");
      return;
    }

    try {
      setLoading(true);

      const { data: authData, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!authData.user) {
        Alert.alert("Sesi berakhir", "Silakan login kembali.");
        router.replace("/(auth)/login");
        return;
      }

      const { error } = await supabase
        .from("transactions")
        .insert({
          user_id: authData.user.id,
          type,
          category,
          description: description.trim() || category,
          amount: numericAmount,
          transaction_date: [
            new Date().getFullYear(),
            String(new Date().getMonth() + 1).padStart(2, "0"),
            String(new Date().getDate()).padStart(2, "0"),
          ].join("-"),
        });

      if (error) throw error;

      Alert.alert(
        "Berhasil",
        type === "income"
          ? "Pemasukan berhasil disimpan."
          : "Pengeluaran berhasil disimpan.",
        [
          {
            text: "OK",
            onPress: () => router.replace("/(tabs)"),
          },
        ]
      );
    } catch (error) {
      Alert.alert(
        "Gagal menyimpan",
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={COLORS.navy} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Tambah Transaksi</Text>

        <View style={{ width: 42 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <Text style={styles.pageTitle}>Catat Keuangan Usaha</Text>
        <Text style={styles.pageSubtitle}>
          Masukkan transaksi agar keuangan usahamu tetap terpantau.
        </Text>

        {/* PILIH JENIS TRANSAKSI */}
        <Text style={styles.label}>Jenis Transaksi</Text>

        <View style={styles.typeContainer}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              type === "income" && styles.incomeActive,
            ]}
            onPress={() => changeType("income")}
          >
            <Ionicons
              name="add-circle-outline"
              size={21}
              color={type === "income" ? COLORS.white : COLORS.green}
            />
            <Text
              style={[
                styles.typeText,
                type === "income" && styles.activeTypeText,
              ]}
            >
              Pemasukan
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.typeButton,
              type === "expense" && styles.expenseActive,
            ]}
            onPress={() => changeType("expense")}
          >
            <Ionicons
              name="remove-circle-outline"
              size={21}
              color={type === "expense" ? COLORS.white : COLORS.red}
            />
            <Text
              style={[
                styles.typeText,
                type === "expense" && styles.activeTypeText,
              ]}
            >
              Pengeluaran
            </Text>
          </TouchableOpacity>
        </View>

        {/* NOMINAL */}
        <Text style={styles.label}>Nominal Transaksi</Text>

        <View style={styles.amountContainer}>
          <Text style={styles.currency}>Rp</Text>

          <TextInput
            style={styles.amountInput}
            placeholder="0"
            placeholderTextColor="#B5BDC5"
            keyboardType="numeric"
            value={ribuan(amount)}
            onChangeText={(v) => setAmount(angkaSaja(v))}
          />
        </View>

        {/* KATEGORI */}
        <Text style={styles.label}>Kategori</Text>

        <View style={styles.categoryContainer}>
          {categories.map((item) => {
            const selected = category === item;

            return (
              <TouchableOpacity
                key={item}
                style={[
                  styles.categoryButton,
                  selected && styles.categorySelected,
                ]}
                onPress={() => setCategory(item)}
              >
                <Text
                  style={[
                    styles.categoryText,
                    selected && styles.categoryTextSelected,
                  ]}
                >
                  {item}
                </Text>

                {selected && (
                  <Ionicons
                    name="checkmark-circle"
                    size={17}
                    color={COLORS.green}
                  />
                )}
              </TouchableOpacity>
            );
          })}
        </View>

        {/* KETERANGAN */}
        <Text style={styles.label}>Keterangan (Opsional)</Text>

        <TextInput
          style={styles.descriptionInput}
          placeholder={type === "income" ? "Contoh: Penjualan pentol hari ini" : "Contoh: Beli gas elpiji"}
          placeholderTextColor="#AAB2BB"
          value={description}
          onChangeText={setDescription}
          multiline
        />

        {/* TOMBOL SIMPAN */}
        <TouchableOpacity
          style={[
            styles.saveButton,
            {
              backgroundColor:
                type === "income" ? COLORS.green : COLORS.red,
            },
          ]}
          onPress={saveTransaction}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Ionicons
                name="save-outline"
                size={20}
                color={COLORS.white}
              />
              <Text style={styles.saveButtonText}>
                Simpan Transaksi
              </Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.note}>
          Transaksi akan tersimpan di akun PentolCash milikmu.
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    paddingTop: 55,
    paddingHorizontal: 20,
    paddingBottom: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: COLORS.white,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.background,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: "800",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  pageTitle: {
    fontSize: 23,
    fontWeight: "800",
    color: COLORS.navy,
  },
  pageSubtitle: {
    color: COLORS.muted,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7,
    marginBottom: 25,
  },
  label: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 10,
    marginTop: 18,
  },
  typeContainer: {
    flexDirection: "row",
    gap: 12,
  },
  typeButton: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 15,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
    borderColor: "#E8EBEE",
  },
  incomeActive: {
    backgroundColor: COLORS.green,
    borderColor: COLORS.green,
  },
  expenseActive: {
    backgroundColor: COLORS.red,
    borderColor: COLORS.red,
  },
  typeText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "700",
  },
  activeTypeText: {
    color: COLORS.white,
  },
  amountContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    paddingHorizontal: 18,
    height: 70,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E8EBEE",
  },
  currency: {
    color: COLORS.green,
    fontSize: 22,
    fontWeight: "800",
    marginRight: 12,
  },
  amountInput: {
    flex: 1,
    color: COLORS.navy,
    fontSize: 25,
    fontWeight: "800",
  },
  categoryContainer: {
    gap: 9,
  },
  categoryButton: {
    backgroundColor: COLORS.white,
    borderRadius: 13,
    padding: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E8EBEE",
  },
  categorySelected: {
    backgroundColor: COLORS.lightGreen,
    borderColor: COLORS.green,
  },
  categoryText: {
    color: COLORS.text,
    fontSize: 12,
    fontWeight: "600",
  },
  categoryTextSelected: {
    color: COLORS.green,
    fontWeight: "800",
  },
  descriptionInput: {
    backgroundColor: COLORS.white,
    borderRadius: 15,
    minHeight: 90,
    padding: 15,
    color: COLORS.text,
    textAlignVertical: "top",
    fontSize: 13,
    borderWidth: 1,
    borderColor: "#E8EBEE",
  },
  saveButton: {
    marginTop: 28,
    borderRadius: 16,
    height: 55,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  saveButtonText: {
    color: COLORS.white,
    fontWeight: "800",
    fontSize: 14,
  },
  note: {
    textAlign: "center",
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 15,
  },
});
