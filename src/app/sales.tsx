import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Alert, Text } from '../components/besar';
import { supabase } from '../lib/supabase';

type Product = { id: string; name: string; price: number; stock: number };

const rupiah = (n: number) => 'Rp ' + n.toLocaleString('id-ID');

export default function SalesScreen() {
  const insets = useSafeAreaInsets();
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<Record<string, number>>({});
  const [method, setMethod] = useState('cash');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase
      .from('products')
      .select('id, name, price, stock')
      .order('name')
      .then(({ data, error }) => {
        if (error) Alert.alert('Gagal memuat produk', error.message);
        else setProducts(data as Product[]);
      });
  }, []);

  const change = (p: Product, step: number) =>
    setCart((c) => ({ ...c, [p.id]: Math.min(p.stock, Math.max(0, (c[p.id] ?? 0) + step)) }));

  const total = products.reduce((sum, p) => sum + Number(p.price) * (cart[p.id] ?? 0), 0);
  const items = Object.entries(cart)
    .filter(([, quantity]) => quantity > 0)
    .map(([product_id, quantity]) => ({ product_id, quantity }));

  const save = async () => {
    setSaving(true);
    const now = new Date();
    const date = [
      now.getFullYear(),
      String(now.getMonth() + 1).padStart(2, '0'),
      String(now.getDate()).padStart(2, '0'),
    ].join('-');
    const { error } = await supabase.rpc('record_sale', {
      p_items: items,
      p_payment_method: method,
      p_date: date,
    });
    setSaving(false);
    if (error) {
      Alert.alert('Penjualan gagal disimpan', error.message);
      return;
    }
    Alert.alert('Penjualan tersimpan', rupiah(total), [
      { text: 'OK', onPress: () => router.replace('/(tabs)') },
    ]);
  };

  return (
    <View style={[styles.container, { paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={22} color="#111C2E" />
        </TouchableOpacity>
        <Text style={styles.title}>Penjualan</Text>
      </View>

      <ScrollView>
        {products.length === 0 && <Text style={styles.muted}>Belum ada produk. Tambahkan di menu Produk.</Text>}
        {products.map((p) => (
          <View key={p.id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{p.name}</Text>
              <Text style={styles.muted}>{rupiah(Number(p.price))}, stok {p.stock}</Text>
            </View>
            <TouchableOpacity style={styles.step} onPress={() => change(p, -1)}>
              <Text style={styles.name}>-</Text>
            </TouchableOpacity>
            <Text style={styles.qty}>{cart[p.id] ?? 0}</Text>
            <TouchableOpacity style={styles.step} onPress={() => change(p, 1)}>
              <Text style={styles.name}>+</Text>
            </TouchableOpacity>
          </View>
        ))}
      </ScrollView>

      <View style={styles.methods}>
        {[['cash', 'Tunai'], ['qris', 'QRIS']].map(([value, label]) => (
          <TouchableOpacity key={value} style={[styles.method, method === value && styles.active]} onPress={() => setMethod(value)}>
            <Text style={styles.name}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity style={[styles.save, (!items.length || saving) && { opacity: 0.5 }]} disabled={!items.length || saving} onPress={save}>
        <Text style={styles.saveText}>{saving ? 'Menyimpan...' : 'Simpan ' + rupiah(total)}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F7F9', paddingHorizontal: 20, paddingTop: 52 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, marginBottom: 16 },
  back: { width: 44, height: 44, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: '#111C2E' },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16, marginBottom: 10, borderRadius: 18, backgroundColor: '#FFFFFF' },
  name: { fontSize: 17, fontWeight: '600', color: '#17233C' },
  muted: { color: '#666666', marginTop: 4 },
  step: { width: 44, height: 44, borderRadius: 10, backgroundColor: '#EEF1F6', alignItems: 'center', justifyContent: 'center' },
  qty: { width: 40, textAlign: 'center', fontSize: 17, color: '#17233C' },
  methods: { flexDirection: 'row', gap: 10, marginVertical: 12 },
  method: { flex: 1, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#DDDDDD', alignItems: 'center' },
  active: { borderColor: '#1E8E5A', backgroundColor: '#E8F6EF' },
  save: { backgroundColor: '#1E8E5A', borderRadius: 12, padding: 16, alignItems: 'center' },
  saveText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
