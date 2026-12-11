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

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

 
const handleLogin = async () => {
  if (!email.trim() || !password.trim()) {
    Alert.alert('Perhatian', 'Email dan password harus diisi!');
    return;
  }

  try {
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password: password,
    });

    if (error) {
      Alert.alert('Login gagal', error.message);
      return;
    }

    Alert.alert('Berhasil', 'Selamat datang di PentolCash!');

    router.replace('/(tabs)');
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
          <Ionicons name="wallet" size={36} color="#D9AE62" />
        </View>

        <Text style={styles.brand}>PentolCash</Text>
        <Text style={styles.tagline}>
          Kelola Usaha Lebih Cerdas
        </Text>
      </View>

      <View style={styles.formContainer}>
        <Text style={styles.title}>Selamat Datang!</Text>
        <Text style={styles.subtitle}>
          Masuk untuk mengelola keuangan usaha pentolmu.
        </Text>

        <Text style={styles.label}>Email</Text>
        <View style={styles.inputContainer}>
          <Ionicons name="mail-outline" size={20} color="#84909E" />
          <TextInput
            style={styles.input}
            placeholder="Masukkan email"
            placeholderTextColor="#A0AAB5"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
        </View>

        <Text style={styles.label}>Password</Text>
        <View style={styles.inputContainer}>
          <Ionicons name="lock-closed-outline" size={20} color="#84909E" />
          <TextInput
            style={styles.input}
            placeholder="Masukkan password"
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

        <TouchableOpacity
  style={styles.loginButton}
  onPress={handleLogin}
  disabled={loading}
>
  {loading ? (
    <ActivityIndicator color="#FFFFFF" />
  ) : (
    <>
      <Text style={styles.loginButtonText}>Masuk</Text>
      <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
    </>
  )}
</TouchableOpacity>

        <View style={styles.registerContainer}>
          <Text style={styles.registerText}>
            Belum punya akun?{' '}
          </Text>
          <TouchableOpacity
            onPress={() => router.push('/(auth)/register')}
          >
            <Text style={styles.registerLink}>Daftar sekarang</Text>
          </TouchableOpacity>
        </View>
      </View>

      <Text style={styles.footer}>
        PentolCash © 2026
      </Text>
    </ScrollView>
  );
}


const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#F5F7F8',
    justifyContent: 'center',
    paddingHorizontal: 25,
    paddingVertical: 40,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    width: 75,
    height: 75,
    borderRadius: 24,
    backgroundColor: '#101D2C',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 15,
  },
  brand: {
    fontSize: 29,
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
    marginBottom: 25,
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
    marginBottom: 20,
  },
  input: {
    flex: 1,
    color: '#1D2939',
    fontSize: 14,
  },
  loginButton: {
    height: 54,
    backgroundColor: '#16A078',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 8,
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  registerContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 25,
    flexWrap: 'wrap',
  },
  registerText: {
    color: '#84909E',
    fontSize: 13,
  },
  registerLink: {
    color: '#16A078',
    fontWeight: '800',
    fontSize: 13,
  },
  footer: {
    textAlign: 'center',
    color: '#A0AAB5',
    fontSize: 11,
    marginTop: 30,
  },
});
