
import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { supabase } from '../lib/supabase';

export default function SupabaseTest() {
  const [status, setStatus] = useState('Menghubungkan ke Supabase...');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function testConnection() {
      try {
        const { error } = await supabase.auth.getSession();

        if (error) {
          setStatus('Koneksi gagal: ' + error.message);
        } else {
          setStatus('Koneksi Supabase berhasil!');
        }
      } catch (error) {
        setStatus(
          'Terjadi kesalahan: ' +
          (error instanceof Error ? error.message : String(error))
        );
      } finally {
        setLoading(false);
      }
    }

    testConnection();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>PentolCash</Text>
      <Text style={styles.subtitle}>Pengujian Supabase</Text>

      {loading && <ActivityIndicator size="large" />}

      <Text style={styles.status}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#0F172A',
  },
  title: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 16,
    color: '#A7B5C8',
    marginBottom: 30,
  },
  status: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 20,
  },
});
