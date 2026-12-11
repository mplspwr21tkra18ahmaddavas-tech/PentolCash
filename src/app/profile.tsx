import { Ionicons } from '@expo/vector-icons';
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

const MENUS = [
  { label: 'Produk', icon: 'pricetag-outline', path: '/products' },
  { label: 'Supplier', icon: 'people-outline', path: '/suppliers' },
  { label: 'Riwayat Transaksi', icon: 'receipt-outline', path: '/history' },
  { label: 'Riwayat Pembelian', icon: 'cart-outline', path: '/purchase-history' },
] as const;

export default function ProfileScreen() {
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      setEmail(data.user.email ?? '');
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('full_name, phone')
        .eq('id', data.user.id)
        .single();
      if (error) return Alert.alert('Gagal memuat profil', error.message);
      setName(profile.full_name ?? '');
      setPhone(profile.phone ?? '');
      setUserId(data.user.id);
    })();
  }, []);

  const save = async () => {
    if (!name.trim()) return Alert.alert('Nama masih kosong', 'Isi nama terlebih dahulu.');
    setSaving(true);
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: name.trim(), phone: phone.trim() || null, updated_at: new Date().toISOString() })
      .eq('id', userId);
    setSaving(false);
    Alert.alert(error ? 'Gagal menyimpan' : 'Profil tersimpan', error?.message);
  };

  const logout = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) return Alert.alert('Gagal keluar', error.message);
    if (router.canDismiss()) router.dismissAll();
    router.replace('/(auth)/login');
  };

  const confirmLogout = () =>
    Alert.alert('Keluar dari akun?', undefined, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Keluar', style: 'destructive', onPress: logout },
    ]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <TouchableOpacity style={styles.back} onPress={() => router.replace('/(tabs)')}>
        <Ionicons name="arrow-back" size={22} color="#111C2E" />
        <Text style={styles.heading}>Profil</Text>
      </TouchableOpacity>

      <View style={styles.hero}>
        <View style={styles.avatar}>
          <Text style={styles.initial}>{(name.trim()[0] ?? 'P').toUpperCase()}</Text>
        </View>
        <Text style={styles.heroName}>{name || 'Pengguna PentolCash'}</Text>
        <Text style={styles.heroEmail}>{email}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Nama</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} />
        <Text style={styles.label}>Nomor HP</Text>
        <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="08xxxxxxxxxx" />
        <TouchableOpacity style={[styles.save, (!userId || saving) && { opacity: 0.5 }]} disabled={!userId || saving} onPress={save}>
          <Text style={styles.saveText}>{saving ? 'Menyimpan...' : 'Simpan perubahan'}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        {MENUS.map((m) => (
          <TouchableOpacity key={m.path} style={styles.row} onPress={() => router.push(m.path as never)}>
            <Ionicons name={m.icon} size={22} color="#13966A" />
            <Text style={styles.rowText}>{m.label}</Text>
            <Ionicons name="chevron-forward" size={18} color="#8A94A3" />
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity style={styles.logout} onPress={confirmLogout}>
        <Text style={styles.logoutText}>Keluar</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F7F9' },
  content: { paddingHorizontal: 20, paddingTop: 55, paddingBottom: 60, gap: 16 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  heading: { fontSize: 22, fontWeight: '700', color: '#111C2E' },
  hero: { backgroundColor: '#111C2E', borderRadius: 24, padding: 24, alignItems: 'center' },
  avatar: { width: 76, height: 76, borderRadius: 38, backgroundColor: '#D9AE5F', alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 32, fontWeight: '800', color: '#111C2E' },
  heroName: { fontSize: 20, fontWeight: '700', color: '#FFFFFF', marginTop: 12 },
  heroEmail: { color: '#AEB7C6', marginTop: 4 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 18 },
  label: { color: '#5F6B7A', marginBottom: 6 },
  input: { borderWidth: 1, borderColor: '#DDE1E6', borderRadius: 12, padding: 12, marginBottom: 14, color: '#111C2E' },
  save: { backgroundColor: '#13966A', borderRadius: 12, padding: 14, alignItems: 'center' },
  saveText: { color: '#FFFFFF', fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14 },
  rowText: { flex: 1, fontSize: 16, color: '#111C2E' },
  logout: { borderWidth: 1, borderColor: '#C0392B', borderRadius: 12, padding: 14, alignItems: 'center' },
  logoutText: { color: '#C0392B', fontWeight: '700', fontSize: 16 },
});
