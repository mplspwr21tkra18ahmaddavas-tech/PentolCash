import { angkaSaja, ribuan } from '../lib/format';
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Text, TextInput, Alert } from '../components/besar';
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { supabase } from "../lib/supabase";

const C = {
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

type Ingredient = {
  id: string;
  name: string;
  unit: string;
  stock: number;
  minimum_stock: number;
  purchase_price: number;
};

// Membatasi waktu tunggu permintaan agar halaman tidak loading tanpa akhir.
async function withTimeout<T>(
  request: PromiseLike<T>,
  timeoutMs = 15000
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      Promise.resolve(request),
      new Promise<T>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(
            new Error(
              "Koneksi Supabase terlalu lama (lebih dari 15 detik). Periksa internet lalu coba lagi."
            )
          );
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export default function StockScreen() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("kg");
  const [initialStock, setInitialStock] = useState("");
  const [minimumStock, setMinimumStock] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [movementAmount, setMovementAmount] = useState("");
  const [movementNotes, setMovementNotes] = useState("");
  const [selectedIngredient, setSelectedIngredient] =
    useState<Ingredient | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");

  // Mencegah beberapa proses pemuatan daftar berjalan bersamaan.
  const loadingRequest = useRef(false);

  useEffect(() => {
    void loadIngredients();
  }, []);

  const loadIngredients = async () => {
    if (loadingRequest.current) return;

    loadingRequest.current = true;

    try {
      setLoading(true);
      setLoadError("");

      const { data: authData, error: authError } = await withTimeout(
        supabase.auth.getUser()
      );

      if (authError) throw authError;

      if (!authData.user) {
        router.replace("/(auth)/login");
        return;
      }

      const { data, error } = await withTimeout(
        supabase
          .from("ingredients")
          .select(
            "id, name, unit, stock, minimum_stock, purchase_price"
          )
          .eq("user_id", authData.user.id)
          .order("name", { ascending: true })
      );

      if (error) throw error;

      setIngredients((data || []) as Ingredient[]);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Gagal mengambil data stok.";

      setLoadError(message);
      console.error("[PentolCash Stock] Load error:", error);
    } finally {
      loadingRequest.current = false;
      setLoading(false);
    }
  };

  const addIngredient = async () => {
    if (!name.trim()) {
      Alert.alert("Perhatian", "Nama bahan baku harus diisi.");
      return;
    }

    if (!unit.trim()) {
      Alert.alert("Perhatian", "Satuan bahan baku harus diisi.");
      return;
    }

    const stockValue = Number(initialStock || 0);
    const minimumValue = Number(minimumStock || 0);
    const priceValue = Number(purchasePrice || 0);

    if (
      !Number.isFinite(stockValue) ||
      !Number.isFinite(minimumValue) ||
      !Number.isFinite(priceValue) ||
      stockValue < 0 ||
      minimumValue < 0 ||
      priceValue < 0
    ) {
      Alert.alert("Perhatian", "Masukkan angka yang valid dan tidak negatif.");
      return;
    }

    try {
      setSaving(true);

      const { data: authData, error: authError } = await withTimeout(
        supabase.auth.getUser()
      );

      if (authError) throw authError;

      if (!authData.user) {
        throw new Error("Pengguna belum login.");
      }

      const { data, error } = await withTimeout(
        supabase
          .from("ingredients")
          .insert({
            user_id: authData.user.id,
            name: name.trim(),
            unit: unit.trim(),
            stock: 0,
            minimum_stock: minimumValue,
            purchase_price: priceValue,
          })
          .select()
          .single()
      );

      if (error) throw error;

      const newIngredient = data as Ingredient;

      // Stok awal dicatat sebagai stok masuk.
      if (stockValue > 0) {
        const { error: movementError } = await withTimeout(
          supabase.rpc("adjust_ingredient_stock", {
            p_ingredient_id: newIngredient.id,
            p_movement_type: "in",
            p_quantity: stockValue,
            p_notes: "Stok awal bahan baku",
          })
        );

        if (movementError) {
          // Jika pencatatan stok awal gagal, hapus bahan yang baru dibuat.
          await supabase
            .from("ingredients")
            .delete()
            .eq("id", newIngredient.id);

          throw movementError;
        }
      }

      setName("");
      setUnit("kg");
      setInitialStock("");
      setMinimumStock("");
      setPurchasePrice("");

      await loadIngredients();

      Alert.alert("Berhasil", "Bahan baku berhasil ditambahkan.");
    } catch (error) {
      Alert.alert(
        "Gagal menambahkan",
        error instanceof Error ? error.message : "Terjadi kesalahan."
      );
    } finally {
      setSaving(false);
    }
  };

  const adjustStock = async (type: "in" | "out") => {
    if (!selectedIngredient) {
      Alert.alert("Perhatian", "Pilih bahan baku terlebih dahulu.");
      return;
    }

    const amount = Number(movementAmount);

    if (
      !movementAmount.trim() ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      Alert.alert("Perhatian", "Masukkan jumlah stok yang valid.");
      return;
    }

    try {
      setSaving(true);

      const { error } = await withTimeout(
        supabase.rpc("adjust_ingredient_stock", {
          p_ingredient_id: selectedIngredient.id,
          p_movement_type: type,
          p_quantity: amount,
          p_notes: movementNotes.trim() || null,
        })
      );

      if (error) throw error;

      setMovementAmount("");
      setMovementNotes("");
      setSelectedIngredient(null);

      await loadIngredients();

      Alert.alert(
        "Berhasil",
        type === "in"
          ? "Stok berhasil ditambahkan."
          : "Stok berhasil dikurangi."
      );
    } catch (error) {
      Alert.alert(
        "Gagal mengubah stok",
        error instanceof Error ? error.message : "Terjadi kesalahan."
      );
    } finally {
      setSaving(false);
    }
  };

  const lowStockCount = ingredients.filter(
    (item) => Number(item.stock) <= Number(item.minimum_stock)
  ).length;

  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.back}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={C.navy} />
        </TouchableOpacity>

        <Text style={styles.headerTitle}>Manajemen Stok</Text>

        <TouchableOpacity
          style={styles.refresh}
          onPress={loadIngredients}
          disabled={loading}
        >
          <Ionicons name="refresh" size={21} color={C.green} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.title}>Bahan Baku Usaha</Text>
        <Text style={styles.subtitle}>
          Pantau dan kelola stok bahan baku pentolmu.
        </Text>

        {/* MANAJEMEN SUPPLIER */}
        <TouchableOpacity
          style={styles.purchaseButton}
          onPress={() => router.push("/suppliers" as any)}
          activeOpacity={0.85}
        >
          <View style={styles.purchaseIcon}>
            <Ionicons name="business-outline" size={22} color={C.green} />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.purchaseTitle}>Manajemen Supplier</Text>
            <Text style={styles.purchaseDescription}>
              Kelola data pemasok bahan baku usaha
            </Text>
          </View>

          <Ionicons name="chevron-forward" size={20} color={C.muted} />
        </TouchableOpacity>

        {/* PEMBELIAN BAHAN BAKU */}
        <TouchableOpacity
          style={styles.purchaseButton}
          onPress={() => router.push("/purchase" as any)}
          activeOpacity={0.85}
        >
          <View style={styles.purchaseIcon}>
            <Ionicons name="cart-outline" size={22} color={C.green} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.purchaseTitle}>Catat Pembelian Bahan</Text>
            <Text style={styles.purchaseDescription}>
              Tambah stok sekaligus catat pengeluaran pembelian.
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={C.green} />
        </TouchableOpacity>

        {/* RINGKASAN */}
        <View style={styles.summary}>
          <View style={styles.summaryItem}>
            <Ionicons name="cube-outline" size={23} color={C.green} />
            <Text style={styles.summaryNumber}>{ingredients.length}</Text>
            <Text style={styles.summaryLabel}>Jenis Bahan</Text>
          </View>

          <View style={styles.summaryDivider} />

          <View style={styles.summaryItem}>
            <Ionicons
              name="alert-circle-outline"
              size={23}
              color={C.red}
            />
            <Text style={[styles.summaryNumber, { color: C.red }]}>
              {lowStockCount}
            </Text>
            <Text style={styles.summaryLabel}>Stok Menipis</Text>
          </View>
        </View>

        {/* FORM TAMBAH BAHAN */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Tambah Bahan Baku</Text>

          <Text style={styles.label}>Nama Bahan</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: Tepung tapioka"
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.label}>Satuan</Text>
          <TextInput
            style={styles.input}
            placeholder="kg, gram, liter, pcs"
            value={unit}
            onChangeText={setUnit}
          />

          <Text style={styles.label}>Stok Awal</Text>
          <TextInput
            style={styles.input}
            placeholder="0"
            keyboardType="decimal-pad"
            value={initialStock}
            onChangeText={(value) =>
              setInitialStock(value.replace(",", "."))
            }
          />

          <Text style={styles.label}>Batas Stok Minimum</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: 2"
            keyboardType="decimal-pad"
            value={minimumStock}
            onChangeText={(value) =>
              setMinimumStock(value.replace(",", "."))
            }
          />

          <Text style={styles.label}>Harga Beli (Rp)</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: 15000"
            keyboardType="numeric"
            value={ribuan(purchasePrice)}
            onChangeText={(v) => setPurchasePrice(angkaSaja(v))}
          />

          <TouchableOpacity
            style={styles.addButton}
            onPress={addIngredient}
            disabled={saving}
          >
            {saving ? (
              <ActivityIndicator color={C.white} />
            ) : (
              <>
                <Ionicons
                  name="add-circle-outline"
                  size={21}
                  color={C.white}
                />
                <Text style={styles.buttonText}>Tambah Bahan Baku</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* LIST BAHAN */}
        <View style={styles.listHeader}>
          <Text style={styles.cardTitle}>Daftar Stok</Text>
          <Text style={styles.listCount}>
            {ingredients.length} bahan
          </Text>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={C.green} />
            <Text style={styles.muted}>Memuat data stok...</Text>
          </View>
        ) : loadError ? (
          <View style={styles.empty}>
            <Ionicons
              name="cloud-offline-outline"
              size={40}
              color={C.red}
            />
            <Text style={styles.emptyTitle}>Gagal Memuat Data</Text>
            <Text style={styles.muted}>{loadError}</Text>

            <TouchableOpacity
              style={styles.addButton}
              onPress={loadIngredients}
            >
              <Ionicons
                name="refresh-outline"
                size={20}
                color={C.white}
              />
              <Text style={styles.buttonText}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        ) : ingredients.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons
              name="cube-outline"
              size={40}
              color={C.muted}
            />
            <Text style={styles.emptyTitle}>Belum ada bahan baku</Text>
            <Text style={styles.muted}>
              Tambahkan bahan baku usahamu melalui form di atas.
            </Text>
          </View>
        ) : (
          ingredients.map((item) => {
            const isLow =
              Number(item.stock) <= Number(item.minimum_stock);

            const isSelected =
              selectedIngredient?.id === item.id;

            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.ingredientCard,
                  isSelected && styles.selectedCard,
                ]}
                onPress={() =>
                  setSelectedIngredient(isSelected ? null : item)
                }
              >
                <View style={styles.ingredientTop}>
                  <View style={styles.ingredientIcon}>
                    <Ionicons
                      name="leaf-outline"
                      size={22}
                      color={C.green}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.ingredientName}>
                      {item.name}
                    </Text>
                    <Text style={styles.ingredientUnit}>
                      Satuan: {item.unit}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.stockBadge,
                      isLow ? styles.stockLow : styles.stockNormal,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stockBadgeText,
                        { color: isLow ? C.red : C.green },
                      ]}
                    >
                      {isLow ? "Menipis" : "Aman"}
                    </Text>
                  </View>
                </View>

                <View style={styles.stockInfo}>
                  <View>
                    <Text style={styles.stockLabel}>Stok Tersedia</Text>
                    <Text
                      style={[
                        styles.stockValue,
                        isLow && { color: C.red },
                      ]}
                    >
                      {Number(item.stock)} {item.unit}
                    </Text>
                  </View>

                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={styles.stockLabel}>Stok Minimum</Text>
                    <Text style={styles.minimumValue}>
                      {Number(item.minimum_stock)} {item.unit}
                    </Text>
                  </View>
                </View>

                <Text style={styles.selectHint}>
                  {isSelected
                    ? "Bahan dipilih — formulir pengelolaan stok tersedia di bawah"
                    : "Ketuk untuk mengelola stok"}
                </Text>
              </TouchableOpacity>
            );
          })
        )}

        {/* FORM PERGERAKAN STOK */}
        {selectedIngredient && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Kelola Stok</Text>

            <Text style={styles.selectedName}>
              {selectedIngredient.name}
            </Text>

            <Text style={styles.muted}>
              Stok saat ini: {selectedIngredient.stock}{" "}
              {selectedIngredient.unit}
            </Text>

            <Text style={styles.label}>Jumlah Perubahan</Text>
            <TextInput
              style={styles.input}
              placeholder="Masukkan jumlah"
              keyboardType="decimal-pad"
              value={movementAmount}
              onChangeText={(value) =>
                setMovementAmount(value.replace(",", "."))
              }
            />

            <Text style={styles.label}>Catatan (Opsional)</Text>
            <TextInput
              style={styles.input}
              placeholder="Contoh: Pembelian bahan hari ini"
              value={movementNotes}
              onChangeText={setMovementNotes}
            />

            <View style={styles.movementButtons}>
              <TouchableOpacity
                style={styles.inButton}
                onPress={() => adjustStock("in")}
                disabled={saving}
              >
                <Ionicons
                  name="add-circle-outline"
                  size={20}
                  color={C.white}
                />
                <Text style={styles.buttonText}>Stok Masuk</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.outButton}
                onPress={() => adjustStock("out")}
                disabled={saving}
              >
                <Ionicons
                  name="remove-circle-outline"
                  size={20}
                  color={C.white}
                />
                <Text style={styles.buttonText}>Stok Keluar</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <Text style={styles.footer}>
          PentolCash • Manajemen Bahan Baku
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },
  header: {
    paddingTop: 55,
    paddingHorizontal: 20,
    paddingBottom: 15,
    backgroundColor: C.white,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  back: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: C.background,
    justifyContent: "center",
    alignItems: "center",
  },
  refresh: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: C.lightGreen,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    color: C.navy,
    fontSize: 17,
    fontWeight: "800",
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  title: {
    fontSize: 23,
    fontWeight: "800",
    color: C.navy,
  },
  subtitle: {
    color: C.muted,
    fontSize: 12,
    marginTop: 7,
    marginBottom: 20,
    lineHeight: 18,
  },
  purchaseButton: {
    backgroundColor: C.white,
    borderRadius: 17,
    padding: 14,
    marginBottom: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: "#DCEDE5",
  },
  purchaseIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: C.lightGreen,
    alignItems: "center",
    justifyContent: "center",
  },
  purchaseTitle: {
    color: C.navy,
    fontSize: 13,
    fontWeight: "800",
  },
  purchaseDescription: {
    color: C.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },
  summary: {
    backgroundColor: C.white,
    borderRadius: 19,
    padding: 18,
    flexDirection: "row",
    marginBottom: 20,
  },
  summaryItem: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  summaryNumber: {
    color: C.navy,
    fontSize: 22,
    fontWeight: "800",
  },
  summaryLabel: {
    color: C.muted,
    fontSize: 11,
  },
  summaryDivider: {
    width: 1,
    backgroundColor: "#EDF0F2",
    marginHorizontal: 15,
  },
  card: {
    backgroundColor: C.white,
    borderRadius: 20,
    padding: 18,
    marginBottom: 20,
  },
  cardTitle: {
    color: C.navy,
    fontSize: 16,
    fontWeight: "800",
  },
  label: {
    color: C.text,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 17,
    marginBottom: 8,
  },
  input: {
    backgroundColor: C.background,
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 13,
    color: C.text,
    borderWidth: 1,
    borderColor: "#E8EBEE",
  },
  addButton: {
    backgroundColor: C.green,
    borderRadius: 15,
    padding: 15,
    marginTop: 22,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
  },
  buttonText: {
    color: C.white,
    fontWeight: "800",
    fontSize: 12,
  },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  listCount: {
    color: C.muted,
    fontSize: 11,
  },
  loadingContainer: {
    padding: 30,
    alignItems: "center",
    gap: 10,
  },
  muted: {
    color: C.muted,
    fontSize: 11,
    marginTop: 5,
  },
  empty: {
    backgroundColor: C.white,
    borderRadius: 20,
    alignItems: "center",
    padding: 30,
    gap: 10,
  },
  emptyTitle: {
    color: C.navy,
    fontSize: 14,
    fontWeight: "800",
  },
  ingredientCard: {
    backgroundColor: C.white,
    borderRadius: 18,
    padding: 17,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#EDF0F2",
  },
  selectedCard: {
    borderColor: C.green,
    borderWidth: 1.5,
  },
  ingredientTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  ingredientIcon: {
    width: 43,
    height: 43,
    backgroundColor: C.lightGreen,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  ingredientName: {
    color: C.navy,
    fontSize: 14,
    fontWeight: "800",
  },
  ingredientUnit: {
    color: C.muted,
    fontSize: 10,
    marginTop: 5,
  },
  stockBadge: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  stockLow: {
    backgroundColor: "#FDECEC",
  },
  stockNormal: {
    backgroundColor: C.lightGreen,
  },
  stockBadgeText: {
    fontSize: 10,
    fontWeight: "800",
  },
  stockInfo: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 18,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: "#EDF0F2",
  },
  stockLabel: {
    color: C.muted,
    fontSize: 10,
  },
  stockValue: {
    color: C.green,
    fontSize: 19,
    fontWeight: "800",
    marginTop: 5,
  },
  minimumValue: {
    color: C.text,
    fontSize: 15,
    fontWeight: "700",
    marginTop: 5,
  },
  selectHint: {
    color: C.muted,
    fontSize: 10,
    marginTop: 13,
  },
  selectedName: {
    color: C.green,
    fontSize: 14,
    fontWeight: "800",
    marginTop: 12,
  },
  movementButtons: {
    flexDirection: "row",
    gap: 10,
    marginTop: 20,
  },
  inButton: {
    flex: 1,
    backgroundColor: C.green,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
  },
  outButton: {
    flex: 1,
    backgroundColor: C.red,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 6,
  },
  footer: {
    textAlign: "center",
    color: C.muted,
    fontSize: 10,
    marginTop: 15,
  },
});
