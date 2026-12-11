import { angkaSaja, ribuan } from '../lib/format';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { Alert, Text, TextInput } from '../components/besar';
import { supabase } from '../lib/supabase';

type Item = {
  id: string;
  type: 'income' | 'expense';
  category: string;
  description: string | null;
  amount: number;
  transaction_date: string;
};

// Transaksi dari menu Penjualan dan Pembelian terhubung ke stok, jadi dikunci.
const isAutomatic = (t: Item) =>
  t.description === 'Penjualan produk' ||
  (t.category === 'Pembelian Bahan Baku' && /^Pembelian .+\(.+\)/.test(t.description ?? ''));

export default function HistoryScreen() {
  const [items, setItems] = useState<Item[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');

  const load = async () => {
    const { data, error } = await supabase
      .from('transactions')
      .select('id, type, category, description, amount, transaction_date')
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false });
    if (error) Alert.alert('Gagal memuat transaksi', error.message);
    else setItems(data as Item[]);
  };

  useEffect(() => {
    load();
  }, []);

  const startEdit = (t: Item) => {
    setEditing(t.id);
    setAmount(String(Math.round(Number(t.amount))));
    setDescription(t.description ?? '');
  };

  const save = async (id: string) => {
    const value = Number(amount.replace(/\D/g, ''));
    if (value <= 0) return Alert.alert('Nominal belum valid', 'Isi angka lebih dari 0.');
    const { error } = await supabase
      .from('transactions')
      .update({ amount: value, description: description.trim() })
      .eq('id', id);
    if (error) return Alert.alert('Gagal menyimpan', error.message);
    setEditing(null);
    load();
  };

  const remove = (id: string) =>
    Alert.alert('Hapus transaksi?', 'Data yang dihapus tidak bisa dikembalikan.', [
      { text: 'Batal', style: 'cancel' },
      {
        text: 'Hapus',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('transactions').delete().eq('id', id);
          if (error) Alert.alert('Gagal menghapus', error.message);
          else load();
        },
      },
    ]);

  return (
    <View style={styles.container}>
      <TouchableOpacity onPress={() => router.replace('/(tabs)')}>
        <Text style={styles.link}>Kembali</Text>
      </TouchableOpacity>
      <Text style={styles.title}>Riwayat Transaksi</Text>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 60 }}>
        {items.length === 0 && <Text style={styles.muted}>Belum ada transaksi.</Text>}
        {items.map((t) => (
          <View key={t.id} style={styles.row}>
            <Text style={styles.name}>
              {t.type === 'income' ? '+' : '-'} Rp {Number(t.amount).toLocaleString('id-ID')}
            </Text>
            <Text style={styles.muted}>{t.transaction_date}, {t.description || t.category}</Text>
            {editing === t.id ? (
              <>
                <TextInput style={styles.input} value={ribuan(amount)} onChangeText={(v) => setAmount(angkaSaja(v))} keyboardType="number-pad" placeholder="Nominal" />
                <TextInput style={styles.input} value={description} onChangeText={setDescription} placeholder="Keterangan" />
                <View style={styles.actions}>
                  <TouchableOpacity onPress={() => save(t.id)}><Text style={styles.link}>Simpan</Text></TouchableOpacity>
                  <TouchableOpacity onPress={() => setEditing(null)}><Text style={styles.link}>Batal</Text></TouchableOpacity>
                </View>
              </>
            ) : isAutomatic(t) ? (
              <Text style={styles.muted}>Otomatis, terhubung ke stok</Text>
            ) : (
              <View style={styles.actions}>
                <TouchableOpacity onPress={() => startEdit(t)}><Text style={styles.link}>Ubah</Text></TouchableOpacity>
                <TouchableOpacity onPress={() => remove(t.id)}><Text style={[styles.link, { color: '#C0392B' }]}>Hapus</Text></TouchableOpacity>
              </View>
            )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF', paddingHorizontal: 20, paddingTop: 55 },
  title: { fontSize: 26, fontWeight: '700', color: '#17233C', marginVertical: 16 },
  row: { paddingVertical: 14, borderBottomWidth: 1, borderColor: '#EEEEEE' },
  name: { fontSize: 17, fontWeight: '600', color: '#17233C' },
  muted: { color: '#666666', marginTop: 4 },
  actions: { flexDirection: 'row', gap: 24 },
  link: { fontSize: 16, color: '#1E6FB8', paddingVertical: 10 },
  input: { borderWidth: 1, borderColor: '#CCCCCC', borderRadius: 8, padding: 10, marginTop: 8, color: '#17233C' },
});
