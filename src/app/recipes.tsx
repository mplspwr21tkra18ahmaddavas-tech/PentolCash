import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Alert, Text, TextInput } from '../components/besar';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase } from '../lib/supabase';

type Product = {
  id: string;
  name: string;
  price: number | string;
};

type Ingredient = {
  id: string;
  name: string;
  unit: string;
  stock: number | string | null;
  purchase_price: number | string | null;
};

type RecipeItem = {
  ingredient_id: string;
  quantity: string;
};

type SavedRecipe = {
  id: string;
  product_id: string;
  yield_quantity: number | string;
  notes: string | null;
};

const REQUEST_TIMEOUT = 15000;

function withTimeout<T>(request: PromiseLike<T>, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${label} tidak merespons dalam 15 detik. Periksa koneksi internet lalu coba lagi.`));
    }, REQUEST_TIMEOUT);

    Promise.resolve(request).then(
      (result) => {
        clearTimeout(timer);
        resolve(result);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message.trim()) return message;
  }
  return fallback;
}

const formatRupiah = (value: number) =>
  `Rp${Math.round(value || 0).toLocaleString('id-ID')}`;

export default function RecipesScreen() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [openingRecipeId, setOpeningRecipeId] = useState<string | null>(null);
  const [loadError, setLoadError] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [savedRecipes, setSavedRecipes] = useState<SavedRecipe[]>([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [yieldQuantity, setYieldQuantity] = useState('1');
  const [notes, setNotes] = useState('');
  const [recipeItems, setRecipeItems] = useState<RecipeItem[]>([]);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [showIngredientPicker, setShowIngredientPicker] = useState(false);

  const loadingRequest = useRef(false);
  const mounted = useRef(true);
  const savingRequest = useRef(false);
  const deletingRequest = useRef(false);

  const selectedProduct = products.find((item) => item.id === selectedProductId);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const loadData = useCallback(async (showSpinner = true) => {
    if (loadingRequest.current) return;
    loadingRequest.current = true;

    if (showSpinner && mounted.current) setLoading(true);
    if (mounted.current) setLoadError('');

    try {
      const authResult = await withTimeout(
        supabase.auth.getUser(),
        'Memeriksa sesi login',
      );
      if (authResult.error) throw authResult.error;

      const userId = authResult.data.user?.id;
      if (!userId) throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');

      const [productResult, ingredientResult, recipeResult] = await withTimeout(
        Promise.all([
          supabase
            .from('products')
            .select('id, name, price')
            .eq('user_id', userId)
            .order('name', { ascending: true }),
          supabase
            .from('ingredients')
            .select('id, name, unit, stock, purchase_price')
            .eq('user_id', userId)
            .order('name', { ascending: true }),
          supabase
            .from('product_recipes')
            .select('id, product_id, yield_quantity, notes')
            .eq('user_id', userId)
            .order('updated_at', { ascending: false }),
        ]),
        'Memuat data produk, bahan, dan resep',
      );

      if (productResult.error) throw productResult.error;
      if (ingredientResult.error) throw ingredientResult.error;
      if (recipeResult.error) throw recipeResult.error;

      if (mounted.current) {
        setProducts((productResult.data || []) as Product[]);
        setIngredients((ingredientResult.data || []) as Ingredient[]);
        setSavedRecipes((recipeResult.data || []) as SavedRecipe[]);
        setLoadError('');
      }
    } catch (error) {
      const message = getErrorMessage(error, 'Gagal memuat data resep.');
      if (mounted.current) setLoadError(message);
    } finally {
      loadingRequest.current = false;
      if (mounted.current && showSpinner) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const estimatedBatchCost = useMemo(() => {
    return recipeItems.reduce((total, row) => {
      const ingredient = ingredients.find((item) => item.id === row.ingredient_id);
      const quantity = Number(row.quantity);
      const price = Number(ingredient?.purchase_price || 0);
      if (!Number.isFinite(quantity) || quantity <= 0) return total;
      return total + quantity * price;
    }, 0);
  }, [recipeItems, ingredients]);

  const portions = Math.max(Number(yieldQuantity) || 1, 1);
  const costPerPortion = estimatedBatchCost / portions;
  const grossProfitPerPortion = selectedProduct
    ? Number(selectedProduct.price) - costPerPortion
    : 0;

  const addIngredient = (ingredientId: string) => {
    setRecipeItems((current) => {
      if (current.some((item) => item.ingredient_id === ingredientId)) return current;
      return [...current, { ingredient_id: ingredientId, quantity: '' }];
    });
    setShowIngredientPicker(false);
  };

  const updateQuantity = (ingredientId: string, quantity: string) => {
    setRecipeItems((current) =>
      current.map((item) =>
        item.ingredient_id === ingredientId ? { ...item, quantity } : item,
      ),
    );
  };

  const removeIngredient = (ingredientId: string) => {
    setRecipeItems((current) =>
      current.filter((item) => item.ingredient_id !== ingredientId),
    );
  };

  const openRecipe = async (recipe: SavedRecipe) => {
    if (openingRecipeId) return;
    setOpeningRecipeId(recipe.id);

    try {
      const result = await withTimeout(
        supabase
          .from('product_recipe_items')
          .select('ingredient_id, quantity')
          .eq('recipe_id', recipe.id),
        'Membuka detail resep',
      );

      if (result.error) throw result.error;

      setSelectedProductId(recipe.product_id);
      setYieldQuantity(String(recipe.yield_quantity));
      setNotes(recipe.notes || '');
      setRecipeItems(
        (result.data || []).map((item: { ingredient_id: string; quantity: number | string }) => ({
          ingredient_id: item.ingredient_id,
          quantity: String(item.quantity),
        })),
      );
      setShowProductPicker(false);
      setShowIngredientPicker(false);
    } catch (error) {
      Alert.alert('Gagal membuka resep', getErrorMessage(error, 'Terjadi kesalahan.'));
    } finally {
      setOpeningRecipeId(null);
    }
  };

  const saveRecipe = async () => {
    if (savingRequest.current) return;

    if (!selectedProductId) {
      Alert.alert('Produk belum dipilih', 'Pilih produk yang akan dibuatkan resep.');
      return;
    }
    if (!recipeItems.length) {
      Alert.alert('Bahan belum ditambahkan', 'Tambahkan minimal satu bahan baku.');
      return;
    }

    const yieldValue = Number(yieldQuantity);
    if (!Number.isFinite(yieldValue) || yieldValue <= 0) {
      Alert.alert('Jumlah porsi tidak valid', 'Jumlah hasil resep harus lebih dari 0.');
      return;
    }

    const invalidItem = recipeItems.find(
      (item) => !Number.isFinite(Number(item.quantity)) || Number(item.quantity) <= 0,
    );
    if (invalidItem) {
      Alert.alert('Takaran belum valid', 'Isi takaran setiap bahan dengan angka lebih dari 0.');
      return;
    }

    savingRequest.current = true;
    setSaving(true);

    try {
      const authResult = await withTimeout(
        supabase.auth.getUser(),
        'Memeriksa sesi login',
      );
      if (authResult.error) throw authResult.error;

      const userId = authResult.data.user?.id;
      if (!userId) throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');

      const recipeResult = await withTimeout(
        supabase
          .from('product_recipes')
          .upsert(
            {
              user_id: userId,
              product_id: selectedProductId,
              yield_quantity: yieldValue,
              notes: notes.trim() || null,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'product_id' },
          )
          .select('id')
          .single(),
        'Menyimpan data utama resep',
      );

      if (recipeResult.error) throw recipeResult.error;

      const recipeId = recipeResult.data.id;

      const deleteResult = await withTimeout(
        supabase
          .from('product_recipe_items')
          .delete()
          .eq('recipe_id', recipeId),
        'Memperbarui bahan resep lama',
      );
      if (deleteResult.error) throw deleteResult.error;

      const rows = recipeItems.map((item) => ({
        recipe_id: recipeId,
        ingredient_id: item.ingredient_id,
        quantity: Number(item.quantity),
      }));

      const insertResult = await withTimeout(
        supabase.from('product_recipe_items').insert(rows),
        'Menyimpan daftar bahan resep',
      );
      if (insertResult.error) throw insertResult.error;

      Alert.alert('Berhasil', 'Resep produk berhasil disimpan.');
      await loadData(false);
    } catch (error) {
      Alert.alert('Gagal menyimpan resep', getErrorMessage(error, 'Terjadi kesalahan.'));
    } finally {
      savingRequest.current = false;
      setSaving(false);
    }
  };

  const deleteRecipe = (recipe: SavedRecipe) => {
    if (deletingRequest.current) return;

    Alert.alert('Hapus resep?', 'Resep produk ini akan dihapus.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          if (deletingRequest.current) return;
          deletingRequest.current = true;
          setDeleting(true);

          try {
            const result = await withTimeout(
              supabase
                .from('product_recipes')
                .delete()
                .eq('id', recipe.id),
              'Menghapus resep',
            );
            if (result.error) throw result.error;

            if (selectedProductId === recipe.product_id) {
              setSelectedProductId('');
              setRecipeItems([]);
              setYieldQuantity('1');
              setNotes('');
            }
            await loadData(false);
          } catch (error) {
            Alert.alert('Gagal menghapus', getErrorMessage(error, 'Terjadi kesalahan.'));
          } finally {
            deletingRequest.current = false;
            setDeleting(false);
          }
        },
      },
    ]);
  };

  const resetForm = () => {
    setSelectedProductId('');
    setYieldQuantity('1');
    setNotes('');
    setRecipeItems([]);
    setShowProductPicker(false);
    setShowIngredientPicker(false);
  };

  const getProductName = (productId: string) =>
    products.find((item) => item.id === productId)?.name || 'Produk';

  if (loading && !products.length && !ingredients.length && !loadError) {
    return (
      <View style={styles.loadingScreen}>
        <ActivityIndicator size="large" color="#16A078" />
        <Text style={styles.loadingText}>Memuat data resep...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={undefined}
    >
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#101D2C" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.eyebrow}>PENGELOLAAN USAHA</Text>
            <Text style={styles.title}>Resep & Produksi</Text>
            <Text style={styles.subtitle}>Atur takaran bahan dan hitung biaya per porsi.</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.manageProductsButton} onPress={() => router.push('/products')}>
          <Ionicons name="cube-outline" size={19} color="#16A078" />
          <Text style={styles.manageProductsText}>Kelola Produk</Text>
        </TouchableOpacity>

        {loadError ? (
          <View style={styles.errorCard}>
            <Ionicons name="cloud-offline-outline" size={23} color="#DC6464" />
            <Text style={styles.errorText}>{loadError}</Text>
            <TouchableOpacity
              style={styles.retryButton}
              onPress={() => void loadData()}
              disabled={loading}
            >
              {loading ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Ionicons name="refresh" size={17} color="#FFFFFF" />}
              <Text style={styles.retryText}>Coba Lagi</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Pilih Produk</Text>
          <TouchableOpacity
            style={styles.selector}
            onPress={() => setShowProductPicker(!showProductPicker)}
          >
            <Text style={selectedProduct ? styles.selectorText : styles.placeholder}>
              {selectedProduct?.name || 'Pilih produk...'}
            </Text>
            <Ionicons name="chevron-down" size={20} color="#64748B" />
          </TouchableOpacity>

          {showProductPicker && (
            <View style={styles.pickerList}>
              {products.length ? products.map((product) => (
                <TouchableOpacity
                  key={product.id}
                  style={styles.pickerItem}
                  onPress={() => {
                    setSelectedProductId(product.id);
                    setShowProductPicker(false);
                  }}
                >
                  <Text style={styles.pickerText}>{product.name}</Text>
                  <Text style={styles.muted}>{formatRupiah(Number(product.price))}</Text>
                </TouchableOpacity>
              )) : <Text style={styles.emptyText}>Belum ada produk. Tambahkan produk terlebih dahulu.</Text>}
            </View>
          )}

          <View style={styles.fieldBlock}>
            <Text style={styles.label}>Hasil resep (jumlah porsi)</Text>
            <TextInput
              style={styles.input}
              value={yieldQuantity}
              onChangeText={setYieldQuantity}
              keyboardType="decimal-pad"
              placeholder="Contoh: 1"
              placeholderTextColor="#94A3B8"
            />
            <Text style={styles.helper}>Takaran bahan di bawah adalah total untuk jumlah porsi ini.</Text>
          </View>

          <View style={styles.fieldBlock}>
            <Text style={styles.label}>Catatan resep (opsional)</Text>
            <TextInput
              style={[styles.input, styles.notesInput]}
              value={notes}
              onChangeText={setNotes}
              placeholder="Contoh: adonan untuk pentol ukuran sedang"
              placeholderTextColor="#94A3B8"
              multiline
            />
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Bahan Baku</Text>
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => setShowIngredientPicker(!showIngredientPicker)}
            >
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text style={styles.addButtonText}>Tambah</Text>
            </TouchableOpacity>
          </View>

          {showIngredientPicker && (
            <View style={styles.pickerList}>
              {ingredients.filter((ingredient) =>
                !recipeItems.some((item) => item.ingredient_id === ingredient.id),
              ).map((ingredient) => (
                <TouchableOpacity
                  key={ingredient.id}
                  style={styles.pickerItem}
                  onPress={() => addIngredient(ingredient.id)}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={styles.pickerText}>{ingredient.name}</Text>
                    <Text style={styles.muted}>
                      Stok: {Number(ingredient.stock || 0)} {ingredient.unit}
                    </Text>
                  </View>
                  <Ionicons name="add-circle-outline" size={22} color="#16A078" />
                </TouchableOpacity>
              ))}
              {!ingredients.length && (
                <Text style={styles.emptyText}>Belum ada bahan baku. Tambahkan bahan di menu Stok.</Text>
              )}
            </View>
          )}

          {recipeItems.length ? recipeItems.map((row) => {
            const ingredient = ingredients.find((item) => item.id === row.ingredient_id);
            if (!ingredient) return null;
            const quantity = Number(row.quantity) || 0;
            const cost = quantity * Number(ingredient.purchase_price || 0);
            return (
              <View key={row.ingredient_id} style={styles.ingredientRow}>
                <View style={styles.ingredientTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.ingredientName}>{ingredient.name}</Text>
                    <Text style={styles.muted}>
                      Harga beli: {formatRupiah(Number(ingredient.purchase_price || 0))}/{ingredient.unit}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => removeIngredient(row.ingredient_id)}>
                    <Ionicons name="trash-outline" size={19} color="#DC6464" />
                  </TouchableOpacity>
                </View>
                <View style={styles.quantityLine}>
                  <TextInput
                    style={[styles.input, styles.quantityInput]}
                    value={row.quantity}
                    onChangeText={(value) => updateQuantity(row.ingredient_id, value)}
                    keyboardType="decimal-pad"
                    placeholder="Takaran"
                    placeholderTextColor="#94A3B8"
                  />
                  <Text style={styles.unitText}>{ingredient.unit}</Text>
                  <Text style={styles.costText}>{formatRupiah(cost)}</Text>
                </View>
              </View>
            );
          }) : (
            <View style={styles.emptyState}>
              <Ionicons name="basket-outline" size={30} color="#94A3B8" />
              <Text style={styles.emptyText}>Belum ada bahan dalam resep.</Text>
              <Text style={styles.muted}>Tekan Tambah untuk memilih bahan baku.</Text>
            </View>
          )}
        </View>

        <View style={styles.costCard}>
          <Text style={styles.costHeading}>Ringkasan Biaya Produksi</Text>
          <View style={styles.summaryLine}>
            <Text style={styles.summaryLabel}>Total biaya bahan untuk {portions} porsi</Text>
            <Text style={styles.summaryValue}>{formatRupiah(estimatedBatchCost)}</Text>
          </View>
          <View style={styles.summaryLine}>
            <Text style={styles.summaryLabel}>Biaya bahan per porsi</Text>
            <Text style={styles.summaryValue}>{formatRupiah(costPerPortion)}</Text>
          </View>
          {selectedProduct && (
            <>
              <View style={styles.summaryLine}>
                <Text style={styles.summaryLabel}>Harga jual produk</Text>
                <Text style={styles.summaryValue}>{formatRupiah(Number(selectedProduct.price))}</Text>
              </View>
              <View style={styles.profitLine}>
                <Text style={styles.profitLabel}>Estimasi selisih harga dan biaya bahan</Text>
                <Text style={styles.profitValue}>{formatRupiah(grossProfitPerPortion)}</Text>
              </View>
            </>
          )}
          <Text style={styles.disclaimer}>
            Perhitungan ini hanya biaya bahan berdasarkan harga beli yang tersimpan. Belum termasuk tenaga kerja,
            gas, kemasan, transportasi, dan biaya operasional lainnya.
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.saveButton, (saving || deleting) && styles.disabledButton]}
          onPress={saveRecipe}
          disabled={saving || deleting}
        >
          {saving ? <ActivityIndicator color="#FFFFFF" /> : <Ionicons name="save-outline" size={20} color="#FFFFFF" />}
          <Text style={styles.saveButtonText}>{saving ? 'Menyimpan...' : 'Simpan Resep'}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.resetButton} onPress={resetForm} disabled={saving}>
          <Text style={styles.resetText}>Kosongkan Formulir</Text>
        </TouchableOpacity>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Resep Tersimpan</Text>
          {loading && !savedRecipes.length ? (
            <ActivityIndicator color="#16A078" />
          ) : savedRecipes.length ? savedRecipes.map((recipe) => (
            <View key={recipe.id} style={styles.savedRecipeRow}>
              <TouchableOpacity style={{ flex: 1 }} onPress={() => void openRecipe(recipe)} disabled={!!openingRecipeId}>
                <Text style={styles.ingredientName}>{getProductName(recipe.product_id)}</Text>
                <Text style={styles.muted}>Hasil resep: {recipe.yield_quantity} porsi</Text>
                {openingRecipeId === recipe.id ? <Text style={styles.muted}>Membuka resep...</Text> : null}
              </TouchableOpacity>
              <TouchableOpacity style={styles.openButton} onPress={() => void openRecipe(recipe)} disabled={!!openingRecipeId}>
                <Text style={styles.openText}>Buka</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteRecipe(recipe)} style={styles.deleteButton} disabled={deleting || saving}>
                {deleting ? <ActivityIndicator size="small" color="#DC6464" /> : <Ionicons name="trash-outline" size={19} color="#DC6464" />}
              </TouchableOpacity>
            </View>
          )) : (
            <Text style={styles.emptyText}>Belum ada resep yang disimpan.</Text>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7F8' },
  loadingScreen: { flex: 1, backgroundColor: '#F5F7F8', alignItems: 'center', justifyContent: 'center' },
  loadingText: { marginTop: 12, color: '#64748B', fontSize: 14 },
  content: { padding: 18, paddingTop: 52, paddingBottom: 60 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, gap: 12 },
  backButton: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  eyebrow: { color: '#16A078', fontSize: 10, fontWeight: '800', letterSpacing: 1.2 },
  title: { color: '#101D2C', fontSize: 24, fontWeight: '800', marginTop: 3 },
  subtitle: { color: '#64748B', fontSize: 12, marginTop: 4 },
  manageProductsButton: { backgroundColor: '#E8F6F1', padding: 14, borderRadius: 13, marginBottom: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  manageProductsText: { color: '#16A078', fontWeight: '800' },
  errorCard: { backgroundColor: '#FFF1F1', borderWidth: 1, borderColor: '#FECACA', borderRadius: 14, padding: 14, marginBottom: 15, alignItems: 'center' },
  errorText: { color: '#B91C1C', fontSize: 12, textAlign: 'center', lineHeight: 18, marginTop: 7 },
  retryButton: { backgroundColor: '#DC6464', borderRadius: 10, paddingHorizontal: 15, paddingVertical: 10, marginTop: 12, flexDirection: 'row', alignItems: 'center', gap: 7 },
  retryText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 17, marginBottom: 15, borderWidth: 1, borderColor: '#E9EEF1' },
  sectionTitle: { color: '#101D2C', fontSize: 16, fontWeight: '800', marginBottom: 13 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selector: { minHeight: 48, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, paddingHorizontal: 13, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectorText: { color: '#101D2C', fontSize: 14, fontWeight: '600' },
  placeholder: { color: '#94A3B8', fontSize: 14 },
  pickerList: { borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, marginTop: 8, overflow: 'hidden' },
  pickerItem: { padding: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pickerText: { color: '#101D2C', fontSize: 14, fontWeight: '700' },
  muted: { color: '#94A3B8', fontSize: 11, marginTop: 3 },
  fieldBlock: { marginTop: 16 },
  label: { color: '#334155', fontSize: 12, fontWeight: '700', marginBottom: 7 },
  input: { minHeight: 46, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 11, paddingHorizontal: 12, color: '#101D2C', backgroundColor: '#FFFFFF', fontSize: 14 },
  notesInput: { minHeight: 70, paddingTop: 12, textAlignVertical: 'top' },
  helper: { color: '#94A3B8', fontSize: 10, marginTop: 5 },
  addButton: { backgroundColor: '#16A078', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 10 },
  addButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  emptyState: { alignItems: 'center', paddingVertical: 22 },
  emptyText: { color: '#64748B', fontSize: 12, textAlign: 'center', padding: 10 },
  ingredientRow: { paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  ingredientTop: { flexDirection: 'row', alignItems: 'center' },
  ingredientName: { color: '#101D2C', fontSize: 14, fontWeight: '700' },
  quantityLine: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 8 },
  quantityInput: { flex: 1, minHeight: 42 },
  unitText: { color: '#64748B', fontSize: 12, minWidth: 38 },
  costText: { color: '#16A078', fontSize: 12, fontWeight: '800', minWidth: 85, textAlign: 'right' },
  costCard: { backgroundColor: '#101D2C', borderRadius: 20, padding: 18, marginBottom: 15 },
  costHeading: { color: '#FFFFFF', fontSize: 16, fontWeight: '800', marginBottom: 15 },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10 },
  summaryLabel: { color: '#C7D2DA', fontSize: 11, flex: 1 },
  summaryValue: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  profitLine: { borderTopWidth: 1, borderTopColor: '#344454', paddingTop: 13, marginTop: 2, flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  profitLabel: { color: '#D9AE62', fontSize: 11, fontWeight: '700', flex: 1 },
  profitValue: { color: '#D9AE62', fontSize: 16, fontWeight: '900' },
  disclaimer: { color: '#94A3B8', fontSize: 10, lineHeight: 15, marginTop: 14 },
  saveButton: { backgroundColor: '#16A078', minHeight: 52, borderRadius: 15, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9 },
  saveButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  disabledButton: { opacity: 0.65 },
  resetButton: { alignItems: 'center', padding: 13, marginBottom: 12 },
  resetText: { color: '#64748B', fontSize: 12, fontWeight: '700' },
  savedRecipeRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#F1F5F9', gap: 12 },
  openButton: { paddingHorizontal: 12, paddingVertical: 7, backgroundColor: '#E8F6F1', borderRadius: 9 },
  openText: { color: '#16A078', fontSize: 11, fontWeight: '800' },
  deleteButton: { padding: 7 },
});
