
import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;

const fetchDenganBatas: typeof fetch = async (input, init) => {
  const controller = new AbortController();
  // AI butuh waktu lebih lama daripada simpan data
  const batas = String(input).includes('/functions/') ? 90000 : 20000;
  const timer = setTimeout(() => controller.abort(), batas);
  init?.signal?.addEventListener('abort', () => controller.abort());
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

export const supabase = createClient(
  supabaseUrl,
  supabaseKey,
  {
    auth: { 
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
    global: { fetch: fetchDenganBatas },
  }
);
