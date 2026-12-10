
import { angkaSaja, ribuan } from '../lib/format';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase } from '../lib/supabase';

type Ingredient = {
  id: string;
  name: string;
  unit: string;
  stock: number | string;
  purchase_price: number | string | null;
};

type Supplier = {
  id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
};

const COLORS = {
  navy: '#101D2C',
  dark: '#0B1220',
  green: '#16A078',
  lightGreen: '#E8F5EF',
  gold: '#D6B56D',
  white: '#FFFFFF',
  muted: '#718096',
  border: '#E5EAF0',
  background: '#F5F7F8',
  red: '#DC5B5B',
};

function localDateString() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatRupiah(value: number) {
  return `Rp${Math.round(value).toLocaleString('id-ID')}`;
}

export default function PurchaseScreen() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [selectedIngredient, setSelectedIngredient] =
    useState<Ingredient | null>(null);

  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [selectedSupplier, setSelectedSupplier] =
    useState<Supplier | null>(null);

  const [quantity, setQuantity] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [notes, setNotes] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(localDateString());

  const [pickerVisible, setPickerVisible] = useState(false);
  const [supplierPickerVisible, setSupplierPickerVisible] = useState(false);

  const [loadingIngredients, setLoadingIngredients] = useState(true);
  const [loadingSuppliers, setLoadingSuppliers] = useState(true);
  const [saving, setSaving] = useState(false);

  const total = useMemo(() => {
    const qty = Number(quantity.replace(',', '.'));
    const price = Number(unitPrice.replace(/\./g, '').replace(',', '.'));

    if (!Number.isFinite(qty) || !Number.isFinite(price)) return 0;

    return Math.max(0, qty * price);
  }, [quantity, unitPrice]);

  // Memuat bahan baku.
  const loadIngredients = async () => {
    setLoadingIngredients(true);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;

      if (!userData.user) {
        throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');
      }

      const { data, error } = await supabase
        .from('ingredients')
        .select('id, name, unit, stock, purchase_price')
        .eq('user_id', userData.user.id)
        .order('name', { ascending: true });

      if (error) throw error;

      setIngredients((data || []) as Ingredient[]);
    } catch (error: any) {
      Alert.alert(
        'Gagal Memuat Bahan',
        error?.message || 'Data bahan baku tidak dapat dimuat.',
      );
    } finally {
      setLoadingIngredients(false);
    }
  };

  // Memuat daftar supplier.
  const loadSuppliers = async () => {
    setLoadingSuppliers(true);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;

      if (!userData.user) {
        throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');
      }

      const { data, error } = await supabase
        .from('suppliers')
        .select('id, name, contact_person, phone')
        .eq('user_id', userData.user.id)
        .order('name', { ascending: true });

      if (error) throw error;

      setSuppliers((data || []) as Supplier[]);
    } catch (error: any) {
      Alert.alert(
        'Gagal Memuat Supplier',
        error?.message || 'Data supplier tidak dapat dimuat.',
      );
    } finally {
      setLoadingSuppliers(false);
    }
  };

  useEffect(() => {
    loadIngredients();
    loadSuppliers();
  }, []);

  // Memilih bahan baku.
  const chooseIngredient = (ingredient: Ingredient) => {
    setSelectedIngredient(ingredient);

    const oldPrice = Number(ingredient.purchase_price || 0);

    setUnitPrice(oldPrice > 0 ? String(Math.round(oldPrice)) : '');

    setPickerVisible(false);
  };

  // Memilih supplier.
  const chooseSupplier = (supplier: Supplier | null) => {
    setSelectedSupplier(supplier);
    setSupplierPickerVisible(false);
  };

  // Menyimpan pembelian.
  const savePurchase = async () => {
    if (!selectedIngredient) {
      Alert.alert(
        'Bahan Belum Dipilih',
        'Pilih bahan baku yang dibeli terlebih dahulu.',
      );
      return;
    }

    const parsedQuantity = Number(quantity.replace(',', '.'));
    const parsedPrice = Number(
      unitPrice.replace(/\./g, '').replace(',', '.'),
    );

    if (!Number.isFinite(parsedQuantity) || parsedQuantity <= 0) {
      Alert.alert(
        'Jumlah Tidak Valid',
        'Masukkan jumlah pembelian lebih dari 0.',
      );
      return;
    }

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      Alert.alert(
        'Harga Tidak Valid',
        'Masukkan harga beli per satuan lebih dari 0.',
      );
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(purchaseDate)) {
      Alert.alert(
        'Tanggal Tidak Valid',
        'Gunakan format tanggal YYYY-MM-DD.',
      );
      return;
    }

    setSaving(true);

    try {
      const { data, error } = await supabase.rpc(
        'record_ingredient_purchase',
        {
          p_ingredient_id: selectedIngredient.id,
          p_quantity: parsedQuantity,
          p_unit_price: parsedPrice,
          p_notes: notes.trim() || null,
          p_purchase_date: purchaseDate,
          p_supplier_id: selectedSupplier?.id || null,
        },
      );

      if (error) throw error;

      const newStock = Number(data?.new_stock);
      const totalCost = Number(data?.total_cost);

      const supplierMessage = selectedSupplier
        ? `\nSupplier: ${selectedSupplier.name}.`
        : '\nSupplier: Tidak dipilih.';

      Alert.alert(
        'Pembelian Berhasil Dicatat',
        `Stok ${selectedIngredient.name} berhasil diperbarui.${
          Number.isFinite(newStock)
            ? `\nStok sekarang: ${newStock} ${selectedIngredient.unit}.`
            : ''
        }${
          Number.isFinite(totalCost)
            ? `\nTotal pengeluaran: ${formatRupiah(totalCost)}.`
            : ''
        }${supplierMessage}\n\nTransaksi pengeluaran dan riwayat stok juga sudah disimpan.`,
        [
          {
            text: 'Selesai',
            onPress: () => router.back(),
          },
        ],
      );
    } catch (error: any) {
      console.log('[PentolCash] Record purchase error:', error);

      Alert.alert(
        'Pembelian Gagal',
        error?.message ||
          'Pembelian belum berhasil dicatat. Periksa koneksi dan fungsi database.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <StatusBar barStyle="light-content" />

      {/* HEADER */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={COLORS.white} />
        </TouchableOpacity>

        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>Pembelian Bahan</Text>
          <Text style={styles.headerSubtitle}>
            Catat pengeluaran sekaligus tambah stok
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <Ionicons name="cart-outline" size={23} color={COLORS.gold} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* INFORMASI */}
        <View style={styles.infoCard}>
          <View style={styles.infoIcon}>
            <Ionicons
              name="information-circle-outline"
              size={22}
              color={COLORS.green}
            />
          </View>

          <Text style={styles.infoText}>
            Simpan satu pembelian bahan di sini. PentolCash akan menambah stok,
            mencatat riwayat stok masuk, dan membuat transaksi pengeluaran
            secara bersamaan.
          </Text>
        </View>

        {/* RIWAYAT PEMBELIAN */}
        <TouchableOpacity
          style={styles.historyButton}
          onPress={() => router.push('/purchase-history' as never)}
          activeOpacity={0.85}
        >
          <View style={styles.historyIcon}>
            <Ionicons
              name="receipt-outline"
              size={21}
              color={COLORS.green}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.historyTitle}>
              Lihat Riwayat Pembelian
            </Text>
            <Text style={styles.historySubtitle}>
              Periksa daftar dan total pengeluaran bahan
            </Text>
          </View>

          <Ionicons
            name="chevron-forward"
            size={19}
            color={COLORS.green}
          />
        </TouchableOpacity>

        <Text style={styles.sectionTitle}>Detail Pembelian</Text>

        {/* PILIH SUPPLIER */}
        <Text style={styles.label}>Supplier / Pemasok</Text>

        <TouchableOpacity
          style={styles.selectButton}
          onPress={() => setSupplierPickerVisible(true)}
          disabled={loadingSuppliers || saving}
        >
          <View style={styles.selectionIcon}>
            <Ionicons
              name="business-outline"
              size={20}
              color={COLORS.green}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.selectText,
                !selectedSupplier && styles.placeholder,
              ]}
            >
              {selectedSupplier?.name ||
                (loadingSuppliers
                  ? 'Memuat supplier...'
                  : 'Pilih supplier (opsional)')}
            </Text>

            {selectedSupplier?.contact_person ? (
              <Text style={styles.selectSubtext}>
                Kontak: {selectedSupplier.contact_person}
              </Text>
            ) : null}
          </View>

          {loadingSuppliers ? (
            <ActivityIndicator color={COLORS.green} />
          ) : (
            <Ionicons
              name="chevron-down"
              size={20}
              color={COLORS.muted}
            />
          )}
        </TouchableOpacity>

        {selectedSupplier ? (
          <TouchableOpacity
            onPress={() => setSelectedSupplier(null)}
            style={styles.clearSupplierButton}
            disabled={saving}
          >
            <Ionicons
              name="close-circle-outline"
              size={15}
              color={COLORS.red}
            />
            <Text style={styles.clearSupplierText}>
              Hapus pilihan supplier
            </Text>
          </TouchableOpacity>
        ) : null}

        {!loadingSuppliers && suppliers.length === 0 ? (
          <Text style={styles.helperText}>
            Belum ada supplier. Tambahkan supplier melalui halaman Manajemen
            Supplier.
          </Text>
        ) : null}

        {/* PILIH BAHAN */}
        <Text style={styles.label}>Bahan baku</Text>

        <TouchableOpacity
          style={styles.selectButton}
          onPress={() => setPickerVisible(true)}
          disabled={loadingIngredients || saving}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.selectText,
                !selectedIngredient && styles.placeholder,
              ]}
            >
              {selectedIngredient?.name ||
                (loadingIngredients
                  ? 'Memuat bahan...'
                  : 'Pilih bahan baku')}
            </Text>

            {selectedIngredient ? (
              <Text style={styles.selectSubtext}>
                Stok saat ini: {Number(selectedIngredient.stock || 0)}{' '}
                {selectedIngredient.unit}
              </Text>
            ) : null}
          </View>

          {loadingIngredients ? (
            <ActivityIndicator color={COLORS.green} />
          ) : (
            <Ionicons
              name="chevron-down"
              size={20}
              color={COLORS.muted}
            />
          )}
        </TouchableOpacity>

        {ingredients.length === 0 && !loadingIngredients ? (
          <Text style={styles.helperText}>
            Belum ada bahan baku. Tambahkan bahan terlebih dahulu melalui
            halaman Manajemen Stok.
          </Text>
        ) : null}

        {/* JUMLAH DAN HARGA */}
        <View style={styles.twoColumns}>
          <View style={styles.column}>
            <Text style={styles.label}>Jumlah dibeli</Text>

            <TextInput
              style={styles.input}
              value={quantity}
              onChangeText={setQuantity}
              placeholder="Contoh: 5"
              placeholderTextColor="#9AA5B1"
              keyboardType="decimal-pad"
              editable={!saving}
            />

            {selectedIngredient ? (
              <Text style={styles.helperText}>
                Satuan: {selectedIngredient.unit}
              </Text>
            ) : null}
          </View>

          <View style={styles.column}>
            <Text style={styles.label}>Harga per satuan (Rp)</Text>

            <TextInput
              style={styles.input}
              value={ribuan(unitPrice)}
              onChangeText={(v) => setUnitPrice(angkaSaja(v))}
              placeholder="Contoh: 15000"
              placeholderTextColor="#9AA5B1"
              keyboardType="numeric"
              editable={!saving}
            />
          </View>
        </View>

        {/* TANGGAL */}
        <Text style={styles.label}>Tanggal pembelian</Text>

        <TextInput
          style={styles.input}
          value={purchaseDate}
          onChangeText={setPurchaseDate}
          placeholder="YYYY-MM-DD"
          placeholderTextColor="#9AA5B1"
          editable={!saving}
        />

        {/* CATATAN */}
        <Text style={styles.label}>Catatan (opsional)</Text>

        <TextInput
          style={[styles.input, styles.notesInput]}
          value={notes}
          onChangeText={setNotes}
          placeholder="Contoh: Pembelian dari pasar"
          placeholderTextColor="#9AA5B1"
          multiline
          maxLength={300}
          editable={!saving}
        />

        {/* TOTAL */}
        <View style={styles.totalCard}>
          <Text style={styles.totalLabel}>
            Total pengeluaran pembelian
          </Text>

          <Text style={styles.totalValue}>
            {formatRupiah(total)}
          </Text>

          <Text style={styles.totalFormula}>
            Jumlah dibeli × harga per satuan
          </Text>
        </View>

        {/* SIMPAN */}
        <TouchableOpacity
          style={[
            styles.saveButton,
            (saving || !selectedIngredient || ingredients.length === 0) &&
              styles.disabledButton,
          ]}
          onPress={savePurchase}
          disabled={
            saving ||
            !selectedIngredient ||
            ingredients.length === 0
          }
        >
          {saving ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <>
              <Ionicons
                name="checkmark-circle-outline"
                size={20}
                color={COLORS.white}
              />
              <Text style={styles.saveButtonText}>
                Simpan Pembelian
              </Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={styles.footerNote}>
          Pembelian akan tercatat sebagai pengeluaran kategori
          “Pembelian Bahan Baku”.
        </Text>
      </ScrollView>

      {/* MODAL PILIH BAHAN */}
      <Modal
        visible={pickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPickerVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pilih Bahan Baku</Text>

              <TouchableOpacity
                onPress={() => setPickerVisible(false)}
              >
                <Ionicons
                  name="close"
                  size={24}
                  color={COLORS.navy}
                />
              </TouchableOpacity>
            </View>

            <ScrollView>
              {ingredients.map((ingredient) => (
                <TouchableOpacity
                  key={ingredient.id}
                  style={styles.ingredientOption}
                  onPress={() => chooseIngredient(ingredient)}
                >
                  <View style={styles.ingredientOptionIcon}>
                    <Ionicons
                      name="cube-outline"
                      size={19}
                      color={COLORS.green}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.ingredientName}>
                      {ingredient.name}
                    </Text>

                    <Text style={styles.ingredientMeta}>
                      Stok: {Number(ingredient.stock || 0)}{' '}
                      {ingredient.unit}
                    </Text>
                  </View>

                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={COLORS.muted}
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL PILIH SUPPLIER */}
      <Modal
        visible={supplierPickerVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSupplierPickerVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pilih Supplier</Text>

              <TouchableOpacity
                onPress={() => setSupplierPickerVisible(false)}
              >
                <Ionicons
                  name="close"
                  size={24}
                  color={COLORS.navy}
                />
              </TouchableOpacity>
            </View>

            <ScrollView>
              <TouchableOpacity
                style={styles.ingredientOption}
                onPress={() => chooseSupplier(null)}
              >
                <View style={styles.ingredientOptionIcon}>
                  <Ionicons
                    name="close-circle-outline"
                    size={20}
                    color={COLORS.muted}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.ingredientName}>
                    Tanpa Supplier
                  </Text>

                  <Text style={styles.ingredientMeta}>
                    Tidak menghubungkan pembelian dengan pemasok
                  </Text>
                </View>
              </TouchableOpacity>

              {suppliers.map((supplier) => (
                <TouchableOpacity
                  key={supplier.id}
                  style={styles.ingredientOption}
                  onPress={() => chooseSupplier(supplier)}
                >
                  <View style={styles.ingredientOptionIcon}>
                    <Ionicons
                      name="business-outline"
                      size={20}
                      color={COLORS.green}
                    />
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.ingredientName}>
                      {supplier.name}
                    </Text>

                    <Text style={styles.ingredientMeta}>
                      {supplier.contact_person || 'Kontak belum diisi'}
                    </Text>

                    {supplier.phone ? (
                      <Text style={styles.ingredientMeta}>
                        {supplier.phone}
                      </Text>
                    ) : null}
                  </View>

                  {selectedSupplier?.id === supplier.id ? (
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={COLORS.green}
                    />
                  ) : (
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={COLORS.muted}
                    />
                  )}
                </TouchableOpacity>
              ))}

              {!loadingSuppliers && suppliers.length === 0 ? (
                <Text style={styles.emptySupplierText}>
                  Belum ada supplier yang terdaftar.
                </Text>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    backgroundColor: COLORS.dark,
    paddingTop: 54,
    paddingBottom: 18,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: '#26364B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '800',
  },
  headerSubtitle: {
    color: '#AAB7C7',
    fontSize: 11,
    marginTop: 4,
  },
  headerIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: '#26364B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 18,
    paddingBottom: 35,
  },
  infoCard: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: COLORS.lightGreen,
    borderRadius: 15,
    padding: 14,
    marginBottom: 23,
    alignItems: 'flex-start',
  },
  infoIcon: {
    marginTop: 1,
  },
  infoText: {
    flex: 1,
    color: '#315B4B',
    fontSize: 12,
    lineHeight: 19,
  },
  historyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 15,
    padding: 13,
    marginBottom: 22,
  },
  historyIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyTitle: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '800',
  },
  historySubtitle: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },
  sectionTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: '800',
    marginBottom: 16,
  },
  label: {
    color: COLORS.navy,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
    marginTop: 13,
  },
  selectButton: {
    minHeight: 57,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  selectionIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectText: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '700',
  },
  placeholder: {
    color: '#9AA5B1',
    fontWeight: '400',
  },
  selectSubtext: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },
  clearSupplierButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 5,
    marginTop: 8,
  },
  clearSupplierText: {
    color: COLORS.red,
    fontSize: 11,
    fontWeight: '700',
  },
  twoColumns: {
    flexDirection: 'row',
    gap: 11,
  },
  column: {
    flex: 1,
  },
  input: {
    minHeight: 48,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 13,
    paddingHorizontal: 13,
    color: COLORS.navy,
    fontSize: 13,
  },
  notesInput: {
    minHeight: 78,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  helperText: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 6,
    lineHeight: 15,
  },
  totalCard: {
    backgroundColor: COLORS.navy,
    borderRadius: 17,
    padding: 17,
    marginTop: 22,
  },
  totalLabel: {
    color: '#C1CCDA',
    fontSize: 11,
  },
  totalValue: {
    color: COLORS.gold,
    fontSize: 25,
    fontWeight: '900',
    marginTop: 7,
  },
  totalFormula: {
    color: '#91A0B2',
    fontSize: 10,
    marginTop: 5,
  },
  saveButton: {
    backgroundColor: COLORS.green,
    borderRadius: 14,
    minHeight: 52,
    marginTop: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  disabledButton: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '800',
  },
  footerNote: {
    color: COLORS.muted,
    fontSize: 10,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 12,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.white,
    height: '70%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 19,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  modalTitle: {
    color: COLORS.navy,
    fontSize: 17,
    fontWeight: '800',
  },
  ingredientOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF1F4',
  },
  ingredientOptionIcon: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: COLORS.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ingredientName: {
    color: COLORS.navy,
    fontSize: 13,
    fontWeight: '700',
  },
  ingredientMeta: {
    color: COLORS.muted,
    fontSize: 10,
    marginTop: 4,
  },
  emptySupplierText: {
    color: COLORS.muted,
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 25,
  },
});
