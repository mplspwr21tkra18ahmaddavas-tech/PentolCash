import { angkaSaja, ribuan } from '../lib/format';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Text, TextInput } from '../components/besar';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase } from '../lib/supabase';

type Product = {
  id: string;
  name: string;
  price: number | string;
  stock: number | string;
  description: string | null;
};

const COLORS = {
  navy: '#101D2C',
  green: '#16A078',
  gold: '#D9AE62',
  background: '#F5F7F8',
  white: '#FFFFFF',
  muted: '#64748B',
  border: '#E2E8F0',
  red: '#DC6464',
};

const REQUEST_TIMEOUT = 15000;

const formatRupiah = (value: number) =>
  `Rp${Math.round(value || 0).toLocaleString('id-ID')}`;

/**
 * Membatasi waktu tunggu UI. Jika batas waktu terlewati, fungsi akan
 * menampilkan error agar layar tidak terus loading.
 * Catatan: request jaringan aslinya tidak otomatis dibatalkan.
 */
async function withTimeout<T>(
  request: PromiseLike<T>,
  label: string,
  timeoutMs = REQUEST_TIMEOUT,
): Promise<T> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  try {
    return await Promise.race([
      Promise.resolve(request),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          reject(new Error(`${label} melebihi ${timeoutMs / 1000} detik. Periksa koneksi internet lalu coba lagi.`));
        }, timeoutMs);
      }),
    ]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) return error.message;
  if (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    return error.message;
  }
  return fallback;
}

export default function ProductsScreen() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [deleteVisible, setDeleteVisible] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [stock, setStock] = useState('0');
  const [description, setDescription] = useState('');
  const [message, setMessage] = useState('');
  const [loadError, setLoadError] = useState('');

  // Mencegah dua proses pemuatan produk berjalan bersamaan.
  const loadingRequest = useRef(false);
  // Mencegah tombol aksi memulai penyimpanan/penghapusan berulang.
  const savingRequest = useRef(false);

  const loadProducts = useCallback(async () => {
    if (loadingRequest.current) return;

    loadingRequest.current = true;
    setLoading(true);
    setLoadError('');

    try {
      const { data: authData, error: authError } = await withTimeout(
        supabase.auth.getUser(),
        'Memeriksa sesi login',
      );

      if (authError) throw authError;

      const userId = authData.user?.id;
      if (!userId) throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');

      const { data, error } = await withTimeout(
        supabase
          .from('products')
          .select('id, name, price, stock, description')
          .eq('user_id', userId)
          .order('created_at', { ascending: false }),
        'Memuat daftar produk',
      );

      if (error) throw error;

      setProducts((data || []) as Product[]);
    } catch (error: unknown) {
      setLoadError(getErrorMessage(error, 'Gagal memuat produk.'));
    } finally {
      loadingRequest.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setPrice('');
    setStock('0');
    setDescription('');
    setMessage('');
  };

  const openAddModal = () => {
    resetForm();
    setModalVisible(true);
  };

  const openEditModal = (product: Product) => {
    setEditingId(product.id);
    setName(product.name);
    setPrice(String(Math.round(Number(product.price))));
    setStock(String(product.stock));
    setDescription(product.description || '');
    setMessage('');
    setModalVisible(true);
  };

  const saveProduct = async () => {
    if (savingRequest.current) return;

    const cleanName = name.trim();
    const priceValue = Number(price);
    const stockValue = Number(stock);

    if (!cleanName) {
      setMessage('Nama produk wajib diisi.');
      return;
    }

    if (!Number.isFinite(priceValue) || priceValue <= 0) {
      setMessage('Harga jual harus lebih dari 0.');
      return;
    }

    if (!Number.isInteger(stockValue) || stockValue < 0) {
      setMessage('Stok harus berupa bilangan bulat minimal 0.');
      return;
    }

    savingRequest.current = true;
    setSaving(true);
    setMessage('');

    try {
      const { data: authData, error: authError } = await withTimeout(
        supabase.auth.getUser(),
        'Memeriksa sesi login',
      );

      if (authError) throw authError;

      const userId = authData.user?.id;
      if (!userId) throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');

      const productData = {
        name: cleanName,
        price: priceValue,
        stock: stockValue,
        description: description.trim() || null,
        updated_at: new Date().toISOString(),
      };

      if (editingId) {
        const { error } = await withTimeout(
          supabase
            .from('products')
            .update(productData)
            .eq('id', editingId)
            .eq('user_id', userId),
          'Memperbarui produk',
        );

        if (error) throw error;
      } else {
        const { error } = await withTimeout(
          supabase.from('products').insert({
            ...productData,
            user_id: userId,
          }),
          'Menyimpan produk',
        );

        if (error) throw error;
      }

      setModalVisible(false);
      resetForm();
      await loadProducts();
    } catch (error: unknown) {
      setMessage(getErrorMessage(error, 'Gagal menyimpan produk.'));
    } finally {
      savingRequest.current = false;
      setSaving(false);
    }
  };

  const confirmDelete = (product: Product) => {
    setDeletingProduct(product);
    setDeleteVisible(true);
  };

  const deleteProduct = async () => {
    if (!deletingProduct || savingRequest.current) return;

    savingRequest.current = true;
    setSaving(true);
    setMessage('');

    try {
      const { data: authData, error: authError } = await withTimeout(
        supabase.auth.getUser(),
        'Memeriksa sesi login',
      );

      if (authError) throw authError;

      const userId = authData.user?.id;
      if (!userId) throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');

      const { error } = await withTimeout(
        supabase
          .from('products')
          .delete()
          .eq('id', deletingProduct.id)
          .eq('user_id', userId),
        'Menghapus produk',
      );

      if (error) throw error;

      setDeleteVisible(false);
      setDeletingProduct(null);
      await loadProducts();
    } catch (error: unknown) {
      setMessage(getErrorMessage(error, 'Gagal menghapus produk.'));
      setDeleteVisible(false);
    } finally {
      savingRequest.current = false;
      setSaving(false);
    }
  };

  const totalProducts = products.length;
  const totalStock = products.reduce(
    (total, item) => total + Number(item.stock || 0),
    0,
  );

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={undefined}
    >
      <StatusBar barStyle="dark-content" />

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.navy} />
          </TouchableOpacity>

          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>PENGELOLAAN USAHA</Text>
            <Text style={styles.title}>Manajemen Produk</Text>
            <Text style={styles.subtitle}>
              Kelola produk dan harga jual usaha pentolmu.
            </Text>
          </View>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Ionicons name="cube-outline" size={23} color={COLORS.green} />
            <Text style={styles.statValue}>{totalProducts}</Text>
            <Text style={styles.statLabel}>Total Produk</Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="layers-outline" size={23} color={COLORS.gold} />
            <Text style={styles.statValue}>{totalStock}</Text>
            <Text style={styles.statLabel}>Total Stok</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Daftar Produk</Text>
            <Text style={styles.sectionSubtitle}>
              Produk yang terdaftar di usahamu
            </Text>
          </View>

          <TouchableOpacity style={styles.addButton} onPress={openAddModal}>
            <Ionicons name="add" size={19} color="#FFFFFF" />
            <Text style={styles.addButtonText}>Tambah</Text>
          </TouchableOpacity>
        </View>

        {message ? <Text style={styles.errorText}>{message}</Text> : null}

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.green} />
            <Text style={styles.emptyText}>Memuat produk...</Text>
          </View>
        ) : loadError ? (
          <View style={styles.emptyCard}>
            <Ionicons name="cloud-offline-outline" size={42} color={COLORS.red} />
            <Text style={styles.emptyTitle}>Produk gagal dimuat</Text>
            <Text style={styles.emptyText}>{loadError}</Text>
            <TouchableOpacity style={styles.emptyButton} onPress={() => void loadProducts()}>
              <Ionicons name="refresh" size={17} color="#FFFFFF" />
              <Text style={styles.emptyButtonText}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        ) : products.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="cube-outline" size={45} color="#94A3B8" />
            <Text style={styles.emptyTitle}>Belum Ada Produk</Text>
            <Text style={styles.emptyText}>
              Tambahkan produk pertama agar bisa membuat resep dan menghitung
              biaya produksi.
            </Text>
            <TouchableOpacity style={styles.emptyButton} onPress={openAddModal}>
              <Text style={styles.emptyButtonText}>Tambah Produk Pertama</Text>
            </TouchableOpacity>
          </View>
        ) : (
          products.map((product) => (
            <View key={product.id} style={styles.productCard}>
              <View style={styles.productIcon}>
                <Ionicons name="fast-food-outline" size={25} color={COLORS.green} />
              </View>

              <View style={styles.productInfo}>
                <Text style={styles.productName}>{product.name}</Text>
                <Text style={styles.productPrice}>
                  {formatRupiah(Number(product.price))}
                </Text>
                <Text style={styles.productStock}>
                  Stok: {Number(product.stock || 0)} unit
                </Text>

                {product.description ? (
                  <Text style={styles.description}>{product.description}</Text>
                ) : null}
              </View>

              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => openEditModal(product)}
                >
                  <Ionicons name="create-outline" size={19} color={COLORS.green} />
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => confirmDelete(product)}
                >
                  <Ionicons name="trash-outline" size={19} color={COLORS.red} />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        <TouchableOpacity
          style={styles.recipeButton}
          onPress={() => router.push('/recipes')}
        >
          <Ionicons name="restaurant-outline" size={20} color="#FFFFFF" />
          <Text style={styles.recipeButtonText}>Kelola Resep Produk</Text>
          <Ionicons name="chevron-forward" size={19} color="#FFFFFF" />
        </TouchableOpacity>
      </ScrollView>

      {/* FORM TAMBAH DAN EDIT PRODUK */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ScrollView keyboardShouldPersistTaps="handled">
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {editingId ? 'Edit Produk' : 'Tambah Produk'}
                </Text>
                <TouchableOpacity onPress={() => setModalVisible(false)} disabled={saving}>
                  <Ionicons name="close" size={25} color={COLORS.navy} />
                </TouchableOpacity>
              </View>

              <Text style={styles.label}>Nama Produk *</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Contoh: Pentol Original"
                placeholderTextColor="#94A3B8"
              />

              <Text style={styles.label}>Harga Jual (Rp) *</Text>
              <TextInput
                style={styles.input}
                value={ribuan(price)}
                onChangeText={(v) => setPrice(angkaSaja(v))}
                placeholder="Contoh: 10000"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
              />

              <Text style={styles.label}>Stok Produk</Text>
              <TextInput
                style={styles.input}
                value={stock}
                onChangeText={setStock}
                placeholder="0"
                placeholderTextColor="#94A3B8"
                keyboardType="numeric"
              />

              <Text style={styles.label}>Deskripsi Produk</Text>
              <TextInput
                style={[styles.input, styles.descriptionInput]}
                value={description}
                onChangeText={setDescription}
                placeholder="Deskripsi produk (opsional)"
                placeholderTextColor="#94A3B8"
                multiline
              />

              {message ? <Text style={styles.errorText}>{message}</Text> : null}

              <TouchableOpacity
                style={[styles.saveButton, saving && { opacity: 0.6 }]}
                onPress={saveProduct}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Ionicons name="save-outline" size={19} color="#FFFFFF" />
                )}
                <Text style={styles.saveButtonText}>
                  {saving ? 'Menyimpan...' : 'Simpan Produk'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* KONFIRMASI HAPUS */}
      <Modal
        visible={deleteVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!saving) setDeleteVisible(false);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.confirmCard}>
            <Ionicons name="warning-outline" size={42} color={COLORS.red} />
            <Text style={styles.modalTitle}>Hapus Produk?</Text>
            <Text style={styles.confirmText}>
              Produk "{deletingProduct?.name}" akan dihapus. Tindakan ini
              tidak dapat dibatalkan.
            </Text>

            <View style={styles.confirmActions}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setDeleteVisible(false)}
                disabled={saving}
              >
                <Text style={styles.cancelText}>Batal</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmDeleteButton}
                onPress={deleteProduct}
                disabled={saving}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmDeleteText}>Ya, Hapus</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 18, paddingTop: 52, paddingBottom: 60 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 22 },
  backButton: {
    width: 42, height: 42, borderRadius: 14,
    backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center',
  },
  eyebrow: { color: COLORS.green, fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: COLORS.navy, fontSize: 24, fontWeight: '800', marginTop: 3 },
  subtitle: { color: COLORS.muted, fontSize: 12, marginTop: 4 },
  statsContainer: { flexDirection: 'row', gap: 12, marginBottom: 25 },
  statCard: {
    flex: 1, backgroundColor: COLORS.white, borderRadius: 17,
    padding: 16, borderWidth: 1, borderColor: '#E9EEF1',
  },
  statValue: { color: COLORS.navy, fontSize: 23, fontWeight: '900', marginTop: 9 },
  statLabel: { color: COLORS.muted, fontSize: 11, marginTop: 3 },
  sectionHeader: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', marginBottom: 14,
  },
  sectionTitle: { color: COLORS.navy, fontSize: 17, fontWeight: '800' },
  sectionSubtitle: { color: COLORS.muted, fontSize: 11, marginTop: 4 },
  addButton: {
    backgroundColor: COLORS.green, borderRadius: 11,
    paddingHorizontal: 13, paddingVertical: 10,
    flexDirection: 'row', alignItems: 'center', gap: 4,
  },
  addButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  productCard: {
    backgroundColor: COLORS.white, borderRadius: 17, padding: 14,
    flexDirection: 'row', alignItems: 'flex-start', marginBottom: 11,
    borderWidth: 1, borderColor: '#E9EEF1', gap: 11,
  },
  productIcon: {
    width: 46, height: 46, borderRadius: 14,
    backgroundColor: '#E8F6F1', alignItems: 'center', justifyContent: 'center',
  },
  productInfo: { flex: 1 },
  productName: { color: COLORS.navy, fontSize: 14, fontWeight: '800' },
  productPrice: { color: COLORS.green, fontSize: 14, fontWeight: '800', marginTop: 5 },
  productStock: { color: COLORS.muted, fontSize: 11, marginTop: 4 },
  description: { color: COLORS.muted, fontSize: 11, marginTop: 6 },
  actions: { flexDirection: 'row', gap: 5 },
  editButton: { padding: 7, backgroundColor: '#E8F6F1', borderRadius: 9 },
  deleteButton: { padding: 7, backgroundColor: '#FFF0F0', borderRadius: 9 },
  emptyCard: {
    backgroundColor: COLORS.white, borderRadius: 18, padding: 25,
    alignItems: 'center', borderWidth: 1, borderColor: '#E9EEF1',
  },
  emptyTitle: { color: COLORS.navy, fontSize: 16, fontWeight: '800', marginTop: 12 },
  emptyText: { color: COLORS.muted, fontSize: 12, textAlign: 'center', marginTop: 8, lineHeight: 19 },
  emptyButton: {
    backgroundColor: COLORS.green, padding: 12, borderRadius: 11, marginTop: 17,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7,
  },
  emptyButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  loadingBox: { alignItems: 'center', padding: 35 },
  errorText: { color: COLORS.red, fontSize: 12, marginVertical: 10 },
  recipeButton: {
    backgroundColor: COLORS.navy, padding: 16, borderRadius: 14,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginTop: 18,
  },
  recipeButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', flex: 1, marginLeft: 10 },
  modalOverlay: {
    flex: 1, backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center', padding: 18,
  },
  modalCard: {
    backgroundColor: COLORS.white, borderRadius: 21,
    padding: 20, maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 18,
  },
  modalTitle: { color: COLORS.navy, fontSize: 19, fontWeight: '800' },
  label: { color: '#334155', fontSize: 12, fontWeight: '700', marginBottom: 7, marginTop: 13 },
  input: {
    minHeight: 46, borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 11, paddingHorizontal: 12,
    color: COLORS.navy, fontSize: 14,
  },
  descriptionInput: { minHeight: 75, paddingTop: 12, textAlignVertical: 'top' },
  saveButton: {
    backgroundColor: COLORS.green, minHeight: 49, borderRadius: 13,
    alignItems: 'center', justifyContent: 'center',
    flexDirection: 'row', gap: 9, marginTop: 22,
  },
  saveButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  confirmCard: {
    backgroundColor: COLORS.white, borderRadius: 20,
    padding: 23, alignItems: 'center',
  },
  confirmText: { color: COLORS.muted, fontSize: 12, textAlign: 'center', lineHeight: 19, marginTop: 12 },
  confirmActions: { flexDirection: 'row', gap: 10, marginTop: 22, width: '100%' },
  cancelButton: { flex: 1, padding: 13, borderRadius: 11, backgroundColor: '#F1F5F9', alignItems: 'center' },
  cancelText: { color: COLORS.navy, fontSize: 12, fontWeight: '800' },
  confirmDeleteButton: { flex: 1, padding: 13, borderRadius: 11, backgroundColor: COLORS.red, alignItems: 'center', justifyContent: 'center' },
  confirmDeleteText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
});
