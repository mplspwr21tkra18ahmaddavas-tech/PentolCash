import { createContext, forwardRef, useContext, useEffect, useState } from 'react';
import * as RN from 'react-native';

const SKALA = 1.18; // ubah angka ini untuk membesarkan atau mengecilkan huruf
const Nested = createContext(false);

const besar = (style: RN.StyleProp<RN.TextStyle>, nested: boolean) => {
  const s = RN.StyleSheet.flatten(style) ?? {};
  const size = s.fontSize ?? (nested ? undefined : 14);
  return [
    s,
    size ? { fontSize: Math.round(size * SKALA) } : null,
    s.lineHeight ? { lineHeight: Math.round(s.lineHeight * SKALA) } : null,
  ];
};

export function Text({ style, ...props }: RN.TextProps) {
  const nested = useContext(Nested);
  return (
    <Nested.Provider value>
      <RN.Text maxFontSizeMultiplier={1.2} {...props} style={besar(style, nested)} />
    </Nested.Provider>
  );
}

export const TextInput = forwardRef<RN.TextInput, RN.TextInputProps>(({ style, ...props }, ref) => (
  <RN.TextInput
    ref={ref}
    placeholderTextColor="#7A8494"
    selectionColor="#13966A"
    maxFontSizeMultiplier={1.2}
    {...props}
    style={[besar(style, false), { color: '#111C2E', minHeight: 52 }]}
  />
));

type Pesan = { title: string; message?: string; buttons?: RN.AlertButton[] };
let tampil: (p: Pesan) => void = () => {};

// Pemakaiannya sama dengan Alert bawaan
export const Alert = {
  alert: (title: string, message?: string, buttons?: RN.AlertButton[]) =>
    tampil({ title, message, buttons }),
};

export function AlertHost() {
  const [pesan, setPesan] = useState<Pesan | null>(null);
  useEffect(() => {
    tampil = setPesan;
  }, []);
  if (!pesan) return null;

  const buttons = pesan.buttons?.length ? pesan.buttons : [{ text: 'OK' }];
  const gagal = /gagal|belum|tidak|kosong|error|salah|kurang/i.test(pesan.title);
  const tanya = buttons.length > 1;
  const warna = tanya ? '#B7791F' : gagal ? '#C0392B' : '#13966A';
  const tekan = (b: RN.AlertButton) => {
    setPesan(null);
    b.onPress?.();
  };

  return (
    <RN.Modal transparent animationType="slide" onRequestClose={() => tekan(buttons[0])}>
      <RN.View style={styles.latar}>
        <RN.View style={styles.lembar}>
          <RN.View style={[styles.ikon, { backgroundColor: warna }]}>
            <RN.Text style={styles.simbol}>{tanya ? '?' : gagal ? '!' : '✓'}</RN.Text>
          </RN.View>
          <Text style={styles.judul}>{pesan.title}</Text>
          {!!pesan.message && <Text style={styles.isi}>{pesan.message}</Text>}
          {buttons.map((b, i) => (
            <RN.TouchableOpacity
              key={i}
              style={[styles.tombol, { backgroundColor: b.style === 'cancel' ? '#E8EBF0' : b.style === 'destructive' ? '#C0392B' : warna }]}
              onPress={() => tekan(b)}
            >
              <Text style={[styles.teks, b.style === 'cancel' && { color: '#111C2E' }]}>{b.text ?? 'OK'}</Text>
            </RN.TouchableOpacity>
          ))}
        </RN.View>
      </RN.View>
    </RN.Modal>
  );
}

const styles = RN.StyleSheet.create({
  latar: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  lembar: { minHeight: '50%', backgroundColor: '#FFFFFF', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 48, alignItems: 'center', justifyContent: 'center', gap: 12 },
  ikon: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  simbol: { color: '#FFFFFF', fontSize: 44, fontWeight: '800' },
  judul: { fontSize: 21, fontWeight: '800', color: '#111C2E', textAlign: 'center' },
  isi: { fontSize: 15, color: '#4A5568', textAlign: 'center' },
  tombol: { alignSelf: 'stretch', borderRadius: 14, padding: 15, alignItems: 'center' },
  teks: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
});
