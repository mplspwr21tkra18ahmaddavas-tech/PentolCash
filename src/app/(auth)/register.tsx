
import React, { useState } from 'react';
import {
  View,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { Text, TextInput, Alert } from '../../components/besar';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase } from '../../lib/supabase';

export default function RegisterScreen() {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (
      !fullName.trim() ||
      !phone.trim() ||
      !email.trim() ||
      !password ||
      !confirmPassword
    ) {
      Alert.alert('Perhatian', 'Semua kolom harus diisi.');
      return;
    }

    if (password.length < 6) {
      Alert.alert(
        'Password terlalu pendek',
        'Password minimal terdiri dari 6 karakter.'
      );
      return;
    }

    if (password !== confirmPassword) {
      Alert.alert(
        'Password tidak cocok',
        'Konfirmasi password harus sama.'
      );
      return;
    }

    try {
      setLoading(true);

      const { data, error } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password: password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone.trim(),
          },
        },
      });

      if (error) {
        Alert.alert('Registrasi gagal', error.message);
        return;
      }

      if (data.session) {
        Alert.alert(
          'Registrasi berhasil',
          'Akun PentolCash berhasil dibuat.',
          [
            {
              text: 'Lanjutkan',
              onPress: () => router.replace('/(tabs)' as any),
            },
          ]
        );
      } else {
        Alert.alert(
          'Registrasi berhasil',
          'Silakan periksa email kamu untuk melakukan konfirmasi akun sebelum login.',
          [
            {
              text: 'Ke halaman login',
              onPress: () => router.replace('/(auth)/login'),
            },
          ]
        );
      }
    } catch (error) {
      Alert.alert(
        'Terjadi kesalahan',
        error instanceof Error ? error.message : String(error)
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <StatusBar barStyle="dark-content" />

      <View style={styles.logoContainer}>
        <View style={styles.logo}>
          <Ionicons name="wallet" size={34} color="#D9AE62" />
        </View>

        <Text style={styles.brand}>PentolCash</Text>
        <Text style={styles.tagline}>
          Kelola Usaha Lebih Cerdas
        </Text>
      </View>

      <View style={styles.formContainer}>
        <Text style={styles.title}>Buat Akun Baru</Text>
        <Text style={styles.subtitle}>
          Daftarkan usahamu dan mulai kelola keuangan dengan lebih mudah.
        </Text>

        <Text style={styles.label}>Nama Lengkap</Text>
        <View style={styles.inputContainer}>
          <Ionicons name="person-outline" size={20} color="#84909E" />
          <TextInput
            style={styles.input}
            placeholder="Masukkan nama lengkap"
            placeholderTextColor="#A0AAB5"
            value={fullName}
            onChangeText={setFullName}
          />
        </View>

        <Text style={styles.label}>Nomor Telepon</Text>
        <View style={styles.inputContainer}>
          <Ionicons name="call-outline" size={20} color="#84909E" />
          <TextInput
            style={styles.input}
            placeholder="Contoh: 081234567890"
            placeholderTextColor="#A0AAB5"
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />
        </View>

        <Text style={styles.label}>Email</Text>
        <View style={styles.inputContainer}>
          <Ionicons name="mail-outline" size={20} color="#84909E" />
          <TextInput
            style={styles.input}
            placeholder="Masukkan email"
            placeholderTextColor="#A0AAB5"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <Text style={styles.label}>Password</Text>
        <View style={styles.inputContainer}>
          <Ionicons name="lock-closed-outline" size={20} color="#84909E" />
          <TextInput
            style={styles.input}
            placeholder="Minimal 6 karakter"
            placeholderTextColor="#A0AAB5"
            secureTextEntry={!showPassword}
            value={password}
            onChangeText={setPassword}
          />
          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
          >
            <Ionicons
              name={showPassword ? 'eye-off-outline' : 'eye-outline'}
              size={21}
              color="#84909E"
            />
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Konfirmasi Password</Text>
        <View style={styles.inputContainer}>
          <Ionicons name="shield-checkmark-outline" size={20} color="#84909E" />
          <TextInput
            style={styles.input}
            placeholder="Ulangi password"
            placeholderTextColor="#A0AAB5"
            secureTextEntry={!showPassword}
            value={confirmPassword}
            onChangeText={setConfirmPassword}
          />
        </View>

        <TouchableOpacity
          style={[styles.registerButton, loading && styles.disabledButton]}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Text style={styles.registerButtonText}>Daftar Sekarang</Text>
              <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
            </>
          )}
        </TouchableOpacity>

        <View style={styles.loginContainer}>
          <Text style={styles.loginText}>Sudah punya akun? </Text>
          <TouchableOpacity
            onPress={() => router.replace('/(auth)/login')}
          >
            <Text style={styles.loginLink}>Masuk sekarang</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.footer}>PentolCash © 2026</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#F5F7F8',
    justifyContent: 'center',
    paddingHorizontal: 25,
    paddingVertical: 35,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  logo: {
    width: 70,
    height: 70,
    borderRadius: 22,
    backgroundColor: '#101D2C',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  brand: {
    fontSize: 28,
    fontWeight: '800',
    color: '#101D2C',
  },
  tagline: {
    fontSize: 13,
    color: '#84909E',
    marginTop: 6,
  },
  formContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 23,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#101D2C',
  },
  subtitle: {
    fontSize: 13,
    color: '#84909E',
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 22,
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1D2939',
    marginBottom: 9,
  },
  inputContainer: {
    height: 53,
    borderWidth: 1,
    borderColor: '#E5E9ED',
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
    marginBottom: 18,
  },
  input: {
    flex: 1,
    color: '#1D2939',
    fontSize: 14,
  },
  registerButton: {
    height: 54,
    backgroundColor: '#16A078',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 8,
  },
  disabledButton: {
    opacity: 0.6,
  },
  registerButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  loginContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 25,
    flexWrap: 'wrap',
  },
  loginText: {
    color: '#84909E',
    fontSize: 13,
  },
  loginLink: {
    color: '#16A078',
    fontWeight: '800',
    fontSize: 13,
  },
  footer: {
    textAlign: 'center',
    color: '#A0AAB5',
    fontSize: 11,
    marginTop: 25,
  },
});
