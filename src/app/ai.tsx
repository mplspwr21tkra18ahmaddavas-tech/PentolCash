import React, { useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  View,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Modal,
} from 'react-native';
import { Text, TextInput, Alert } from '../components/besar';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { supabase } from '../lib/supabase';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
};

type Conversation = {
  id: string;
  title: string;
  updated_at: string;
};

const welcomeMessage: Message = {
  id: 'welcome',
  role: 'assistant',
  text: 'Halo! Saya PentolCash AI 👋\n\nSaya siap membantu menganalisis keuangan usaha pentolmu. Kamu bisa bertanya tentang pemasukan, pengeluaran, modal, dan strategi mengembangkan usaha.',
};

const quickQuestions = [
  'Bagaimana kondisi keuangan usaha saya?',
  'Bagaimana cara menghemat modal?',
  'Apa pengeluaran terbesar saya?',
  'Berikan saran meningkatkan keuntungan.',
  'Prediksi kebutuhan stok bahan baku saya untuk 7 hari ke depan.',
  'Berapa perkiraan modal operasional yang saya butuhkan untuk 7 hari ke depan?',
  'Bahan baku apa yang harus saya beli terlebih dahulu?',
  'Saya ingin memproduksi 100 pentol. Hitung kebutuhan bahan dan biayanya.',
  'Apakah stok bahan saya cukup untuk produksi 50 porsi?',
  'Berapa biaya bahan baku untuk satu produk berdasarkan resep saya?',
  'Berapa perkiraan keuntungan kotor dari setiap produk saya?',
];

function withTimeout<T>(
  promise: PromiseLike<T>,
  label: string,
  milliseconds = 15000
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(
        new Error(
          `${label} tidak merespons dalam ${milliseconds / 1000} detik.`
        )
      );
    }, milliseconds);

    Promise.resolve(promise).then(
      (result) => {
        clearTimeout(timer);
        resolve(result);
      },
      (error) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

export default function AIScreen() {
  const insets = useSafeAreaInsets();
  const [messages, setMessages] = useState<Message[]>([welcomeMessage]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [historyVisible, setHistoryVisible] = useState(false);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadConversations = async () => {
    setHistoryLoading(true);

    try {
      const { data: userData, error: userError } =
        await supabase.auth.getUser();

      if (userError) throw userError;
      if (!userData.user) throw new Error('Silakan login kembali.');

      console.log('ID USER YANG LOGIN:', userData.user.id);

      const { data, error } = await supabase
        .from('ai_conversations')
        .select('id, title, updated_at')
        .eq('user_id', userData.user.id)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      setConversations(data || []);
    } catch (error: any) {
      console.log('Load AI history error:', error);
      Alert.alert(
        'Gagal Memuat Riwayat',
        error?.message || 'Terjadi kesalahan saat memuat riwayat.',
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  const openHistory = async () => {
    setHistoryVisible(true);
    await loadConversations();
  };

  const startNewConversation = () => {
    if (loading) return;
    setConversationId(null);
    setMessages([welcomeMessage]);
    setInput('');
    setHistoryVisible(false);
  };

  const openConversation = async (id: string) => {
    if (loading) return;

    try {
      const { data, error } = await supabase
        .from('ai_messages')
        .select('id, role, content')
        .eq('conversation_id', id)
        .order('created_at', { ascending: true });

      if (error) throw error;

      const loadedMessages: Message[] = (data || []).map((item) => ({
        id: item.id,
        role: item.role as 'user' | 'assistant',
        text: item.content,
      }));

      setConversationId(id);
      setMessages(loadedMessages.length > 0 ? loadedMessages : [welcomeMessage]);
      setInput('');
      setHistoryVisible(false);
    } catch (error: any) {
      console.log('Open AI conversation error:', error);
      Alert.alert(
        'Gagal Membuka Percakapan',
        error?.message || 'Terjadi kesalahan saat membuka percakapan.',
      );
    }
  };

  const deleteConversation = (id: string) => {
    Alert.alert(
      'Hapus Percakapan',
      'Apakah kamu yakin ingin menghapus riwayat percakapan ini?',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              const { error } = await supabase
                .from('ai_conversations')
                .delete()
                .eq('id', id);

              if (error) throw error;

              setConversations((previous) =>
                previous.filter((item) => item.id !== id),
              );

              if (conversationId === id) {
                setConversationId(null);
                setMessages([welcomeMessage]);
                setInput('');
              }
            } catch (error: any) {
              console.log('Delete AI conversation error:', error);
              Alert.alert(
                'Gagal Menghapus',
                error?.message || 'Riwayat tidak dapat dihapus.',
              );
            }
          },
        },
      ],
    );
  };

  
const sendMessage = async (question?: string) => {
  const messageText = (question ?? input).trim();

  if (!messageText || loading) return;

  const userMessage: Message = {
    id: `user-${Date.now()}`,
    role: 'user',
    text: messageText,
  };

  setMessages((previous) => [...previous, userMessage]);
  setInput('');
  setLoading(true);

  let currentStep = 'Mengambil sesi login';

  try {
    console.log('[PentolCash AI] Mulai:', currentStep);

    const { data: sessionData, error: sessionError } =
      await withTimeout(
        supabase.auth.getSession(),
        currentStep
      );

    if (sessionError) throw sessionError;

    const session = sessionData.session;

    if (!session) {
      throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');
    }

    let activeConversationId = conversationId;

    if (!activeConversationId) {
      currentStep = 'Membuat percakapan baru';

      console.log('[PentolCash AI]', currentStep);

      const { data: newConversation, error: createError } =
        await withTimeout(
          supabase
            .from('ai_conversations')
            .insert({
              user_id: session.user.id,
              title: messageText.replace(/\s+/g, ' ').slice(0, 60),
            })
            .select('id')
            .single(),
          currentStep
        );

      if (createError) throw createError;

      if (!newConversation?.id) {
        throw new Error('Percakapan baru gagal dibuat.');
      }

      activeConversationId = newConversation.id;
      setConversationId(newConversation.id);
    }

    currentStep = 'Menyimpan pertanyaan';

    console.log('[PentolCash AI]', currentStep);

    const { error: userSaveError } = await withTimeout(
      supabase.from('ai_messages').insert({
        conversation_id: activeConversationId,
        role: 'user',
        content: messageText,
      }),
      currentStep
    );

    if (userSaveError) throw userSaveError;

    currentStep = 'Menghubungi AI';

    console.log('[PentolCash AI]', currentStep);

    const { data, error } = await withTimeout(
      supabase.functions.invoke('pentol-ai', {
        body: {
          message: messageText,
          conversationId: activeConversationId,
        },
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      }),
      currentStep,
      35000
    );

    if (error) throw error;

    if (!data?.success || !data?.answer) {
      throw new Error(data?.error || 'AI belum memberikan jawaban.');
    }

    const aiMessage: Message = {
      id: `assistant-${Date.now()}`,
      role: 'assistant',
      text: data.answer,
    };

    setMessages((previous) => [...previous, aiMessage]);

    currentStep = 'Menyimpan jawaban AI';

    const { error: aiSaveError } = await withTimeout(
      supabase.from('ai_messages').insert({
        conversation_id: activeConversationId,
        role: 'assistant',
        content: data.answer,
      }),
      currentStep
    );

    if (aiSaveError) {
      console.log('Gagal menyimpan jawaban AI:', aiSaveError);
      Alert.alert(
        'Riwayat Belum Lengkap',
        'AI berhasil menjawab, tetapi jawaban gagal disimpan.'
      );
    }

    await supabase
      .from('ai_conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', activeConversationId);

    console.log('[PentolCash AI] Berhasil.');
  } catch (error: any) {
    console.log('[PentolCash AI] Error pada:', currentStep, error);

    setMessages((previous) => [
      ...previous,
      {
        id: `error-${Date.now()}`,
        role: 'assistant',
        text: `Maaf, terjadi kendala pada tahap: ${currentStep}.\n\nDetail: ${
          error?.message || 'Tidak dapat menghubungi AI.'
        }\n\nSilakan coba kembali.`,
      },
    ]);
  } finally {
    setLoading(false);
  }
};

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 10 : 0}
    >
      <StatusBar barStyle="dark-content" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color="#111C2E" />
        </TouchableOpacity>

        <View style={styles.avatar}>
          <Ionicons name="sparkles" size={23} color="#0F7A55" />
        </View>

        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>PentolCash AI</Text>
          <Text style={styles.headerSubtitle}>Asisten keuangan pintar</Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerActionButton}
            onPress={startNewConversation}
            disabled={loading}
            accessibilityLabel="Percakapan baru"
          >
            <Ionicons name="add" size={23} color="#0F7A55" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.headerActionButton}
            onPress={openHistory}
            disabled={loading}
            accessibilityLabel="Riwayat percakapan"
          >
            <Ionicons name="time-outline" size={22} color="#0F7A55" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView
        style={styles.chatArea}
        contentContainerStyle={styles.chatContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.introCard}>
          <View style={styles.introIcon}>
            <Ionicons name="analytics" size={25} color="#0F7A55" />
          </View>
          <Text style={styles.introTitle}>Partner Keuangan Usahamu</Text>
          <Text style={styles.introDescription}>
            Analisis keuangan, resep, biaya produksi, kebutuhan bahan baku,
            stok, dan perkiraan keuntungan usaha pentolmu berdasarkan
            data yang tersimpan di akunmu.
          </Text>
        </View>

        {messages.map((item) => {
          const isUser = item.role === 'user';

          return (
            <View
              key={item.id}
              style={[styles.messageRow, isUser && styles.userMessageRow]}
            >
              {!isUser && (
                <View style={styles.messageAvatar}>
                  <Ionicons name="sparkles" size={16} color="#0F7A55" />
                </View>
              )}

              <View
                style={[
                  styles.messageBubble,
                  isUser ? styles.userBubble : styles.aiBubble,
                ]}
              >
                {!isUser && <Text style={styles.aiName}>PentolCash AI</Text>}

                <Text
                  style={[
                    styles.messageText,
                    isUser && styles.userMessageText,
                  ]}
                >
                  {item.text}
                </Text>
              </View>
            </View>
          );
        })}

        {loading && (
          <View style={styles.messageRow}>
            <View style={styles.messageAvatar}>
              <Ionicons name="sparkles" size={16} color="#0F7A55" />
            </View>
            <View style={styles.aiBubble}>
              <View style={styles.typing}>
                <ActivityIndicator size="small" color="#0F7A55" />
                <Text style={styles.typingText}>AI sedang menganalisis...</Text>
              </View>
            </View>
          </View>
        )}

        {messages.length === 1 && (
          <View style={styles.quickSection}>
            <Text style={styles.quickTitle}>Coba tanyakan</Text>
            {quickQuestions.map((question, index) => (
              <TouchableOpacity
                key={index}
                style={styles.quickButton}
                onPress={() => sendMessage(question)}
                disabled={loading}
              >
                <Text style={styles.quickText}>{question}</Text>
                <Ionicons name="arrow-forward" size={17} color="#0F7A55" />
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={[styles.inputArea, { paddingBottom: insets.bottom + 10 }]}>
        <TextInput
          style={styles.input}
          placeholder="Tanyakan tentang keuanganmu..."
          placeholderTextColor="#64748B"
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={2000}
          editable={!loading}
        />

        <TouchableOpacity
          style={[
            styles.sendButton,
            (!input.trim() || loading) && styles.sendButtonDisabled,
          ]}
          onPress={() => sendMessage()}
          disabled={!input.trim() || loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <Ionicons name="send" size={19} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.disclaimer}>
        Saran AI hanya sebagai panduan pengelolaan usaha.
      </Text>

      <Modal
        visible={historyVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setHistoryVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.historyModal}>
            <View style={styles.historyHeader}>
              <View>
                <Text style={styles.historyTitle}>Riwayat Percakapan</Text>
                <Text style={styles.historySubtitle}>
                  Percakapan AI yang tersimpan
                </Text>
              </View>

              <TouchableOpacity
                onPress={() => setHistoryVisible(false)}
                style={styles.closeHistoryButton}
              >
                <Ionicons name="close" size={23} color="#111C2E" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.newConversationButton}
              onPress={startNewConversation}
            >
              <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
              <Text style={styles.newConversationText}>Percakapan Baru</Text>
            </TouchableOpacity>

            {historyLoading ? (
              <View style={styles.historyLoading}>
                <ActivityIndicator color="#0F7A55" size="large" />
                <Text style={styles.historyEmptyText}>Memuat riwayat...</Text>
              </View>
            ) : conversations.length === 0 ? (
              <View style={styles.historyLoading}>
                <Ionicons
                  name="chatbubbles-outline"
                  size={42}
                  color="#64748B"
                />
                <Text style={styles.historyEmptyText}>
                  Belum ada riwayat percakapan.
                </Text>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {conversations.map((item) => (
                  <View key={item.id} style={styles.historyItem}>
                    <TouchableOpacity
                      style={styles.historyItemContent}
                      onPress={() => openConversation(item.id)}
                    >
                      <Ionicons
                        name="chatbubble-ellipses-outline"
                        size={21}
                        color="#0F7A55"
                      />
                      <View style={styles.historyItemText}>
                        <Text
                          style={styles.historyItemTitle}
                          numberOfLines={1}
                        >
                          {item.title}
                        </Text>
                        <Text style={styles.historyItemDate}>
                          {new Date(item.updated_at).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.deleteHistoryButton}
                      onPress={() => deleteConversation(item.id)}
                      accessibilityLabel="Hapus percakapan"
                    >
                      <Ionicons
                        name="trash-outline"
                        size={19}
                        color="#C0392B"
                      />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F6F7F9',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 55,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    gap: 12,
  },
  backButton: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: '#E8EBF0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#E8EBF0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#111C2E',
    fontSize: 16,
    fontWeight: 'bold',
  },
  headerSubtitle: {
    color: '#5F6B7A',
    fontSize: 11,
    marginTop: 3,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  headerActionButton: {
    width: 39,
    height: 39,
    borderRadius: 12,
    backgroundColor: '#E8EBF0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatArea: {
    flex: 1,
  },
  chatContent: {
    padding: 17,
    paddingBottom: 25,
  },
  introCard: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    borderRadius: 18,
    marginBottom: 22,
    borderWidth: 1,
    borderColor: '#E2E6EB',
  },
  introIcon: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: '#E8EBF0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  introTitle: {
    color: '#111C2E',
    fontSize: 16,
    fontWeight: 'bold',
  },
  introDescription: {
    color: '#5F6B7A',
    fontSize: 12,
    lineHeight: 19,
    marginTop: 7,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 16,
    gap: 8,
  },
  userMessageRow: {
    justifyContent: 'flex-end',
  },
  messageAvatar: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: '#E8EBF0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageBubble: {
    maxWidth: '84%',
    padding: 13,
    borderRadius: 16,
  },
  aiBubble: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 4,
    maxWidth: '84%',
    padding: 13,
  },
  userBubble: {
    backgroundColor: '#13966A',
    borderTopRightRadius: 4,
  },
  aiName: {
    color: '#0F7A55',
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 7,
  },
  messageText: {
    color: '#334155',
    fontSize: 13,
    lineHeight: 20,
  },
  userMessageText: {
    color: '#FFFFFF',
  },
  typing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  typingText: {
    color: '#5F6B7A',
    fontSize: 12,
  },
  quickSection: {
    marginTop: 6,
    marginBottom: 15,
  },
  quickTitle: {
    color: '#5F6B7A',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 10,
  },
  quickButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E6EB',
  },
  quickText: {
    color: '#334155',
    fontSize: 12,
    flex: 1,
    marginRight: 8,
  },
  inputArea: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 8,
    backgroundColor: '#FFFFFF',
    gap: 9,
  },
  input: {
    flex: 1,
    minHeight: 46,
    maxHeight: 100,
    backgroundColor: '#E8EBF0',
    borderRadius: 14,
    paddingHorizontal: 15,
    paddingVertical: 12,
    color: '#111C2E',
    fontSize: 13,
  },
  sendButton: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: '#13966A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.45,
  },
  disclaimer: {
    backgroundColor: '#FFFFFF',
    color: '#64748B',
    fontSize: 10,
    textAlign: 'center',
    paddingBottom: 9,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  historyModal: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    padding: 20,
    height: '75%',
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  historyTitle: {
    color: '#111C2E',
    fontSize: 19,
    fontWeight: 'bold',
  },
  historySubtitle: {
    color: '#5F6B7A',
    fontSize: 12,
    marginTop: 5,
  },
  closeHistoryButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#E8EBF0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  newConversationButton: {
    flexDirection: 'row',
    backgroundColor: '#13966A',
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginBottom: 18,
  },
  newConversationText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },
  historyLoading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  historyEmptyText: {
    color: '#5F6B7A',
    fontSize: 12,
    textAlign: 'center',
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 13,
    padding: 13,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E6EB',
  },
  historyItemContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  historyItemText: {
    flex: 1,
  },
  historyItemTitle: {
    color: '#111C2E',
    fontSize: 13,
    fontWeight: '600',
  },
  historyItemDate: {
    color: '#5F6B7A',
    fontSize: 10,
    marginTop: 5,
  },
  deleteHistoryButton: {
    padding: 9,
  },
});
