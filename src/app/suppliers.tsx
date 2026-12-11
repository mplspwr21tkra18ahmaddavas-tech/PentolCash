
import React, { useEffect, useState } from "react";
import {
  View,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Text, TextInput, Alert } from '../components/besar';
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { supabase } from "../lib/supabase";

const C = {
  navy: "#101D2C",
  green: "#16A078",
  lightGreen: "#E8F5EF",
  background: "#F5F7F8",
  white: "#FFFFFF",
  text: "#1D2939",
  muted: "#84909E",
  red: "#E46B6B",
  border: "#E8ECF0",
};

type Supplier = {
  id: string;
  name: string;
  contact_person: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
};

export default function SuppliersScreen() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    loadSuppliers();
  }, []);

  const loadSuppliers = async () => {
    setLoading(true);

    const { data, error } = await supabase
      .from("suppliers")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      Alert.alert("Gagal", "Tidak dapat mengambil data supplier: " + error.message);
    } else {
      setSuppliers((data || []) as Supplier[]);
    }

    setLoading(false);
  };

  const resetForm = () => {
    setEditingId(null);
    setName("");
    setContactPerson("");
    setPhone("");
    setAddress("");
    setNotes("");
  };

  const saveSupplier = async () => {
    if (!name.trim()) {
      Alert.alert("Perhatian", "Nama supplier wajib diisi.");
      return;
    }

    setSaving(true);

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setSaving(false);
      Alert.alert("Gagal", "Silakan login kembali.");
      return;
    }

    const supplierData = {
      name: name.trim(),
      contact_person: contactPerson.trim() || null,
      phone: phone.trim() || null,
      address: address.trim() || null,
      notes: notes.trim() || null,
    };

    let error;

    if (editingId) {
      const result = await supabase
        .from("suppliers")
        .update({
          ...supplierData,
          updated_at: new Date().toISOString(),
        })
        .eq("id", editingId)
        .eq("user_id", user.id);

      error = result.error;
    } else {
      const result = await supabase.from("suppliers").insert({
        ...supplierData,
        user_id: user.id,
      });

      error = result.error;
    }

    setSaving(false);

    if (error) {
      Alert.alert("Gagal", "Data supplier tidak berhasil disimpan: " + error.message);
      return;
    }

    Alert.alert(
      "Berhasil",
      editingId ? "Supplier berhasil diperbarui." : "Supplier berhasil ditambahkan."
    );

    resetForm();
    loadSuppliers();
  };

  const editSupplier = (supplier: Supplier) => {
    setEditingId(supplier.id);
    setName(supplier.name);
    setContactPerson(supplier.contact_person || "");
    setPhone(supplier.phone || "");
    setAddress(supplier.address || "");
    setNotes(supplier.notes || "");
  };

  const deleteSupplier = (supplier: Supplier) => {
    Alert.alert(
      "Hapus Supplier",
      `Apakah kamu yakin ingin menghapus ${supplier.name}?`,
      [
        { text: "Batal", style: "cancel" },
        {
          text: "Hapus",
          style: "destructive",
          onPress: async () => {
            const { error } = await supabase
              .from("suppliers")
              .delete()
              .eq("id", supplier.id);

            if (error) {
              Alert.alert("Gagal", error.message);
              return;
            }

            Alert.alert("Berhasil", "Supplier berhasil dihapus.");
            loadSuppliers();

            if (editingId === supplier.id) {
              resetForm();
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={C.white} />
        </TouchableOpacity>

        <View>
          <Text style={styles.headerTitle}>Manajemen Supplier</Text>
          <Text style={styles.headerSubtitle}>
            Kelola pemasok bahan baku usaha
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.formCard}>
          <View style={styles.sectionHeading}>
            <View style={styles.headingIcon}>
              <Ionicons name="business-outline" size={21} color={C.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionTitle}>
                {editingId ? "Edit Supplier" : "Tambah Supplier"}
              </Text>
              <Text style={styles.sectionSubtitle}>
                Masukkan informasi pemasok bahan baku
              </Text>
            </View>
          </View>

          <Text style={styles.label}>Nama Supplier *</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: Toko Sumber Rezeki"
            placeholderTextColor={C.muted}
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.label}>Nama Kontak</Text>
          <TextInput
            style={styles.input}
            placeholder="Nama pemilik atau penanggung jawab"
            placeholderTextColor={C.muted}
            value={contactPerson}
            onChangeText={setContactPerson}
          />

          <Text style={styles.label}>Nomor Telepon</Text>
          <TextInput
            style={styles.input}
            placeholder="Contoh: 081234567890"
            placeholderTextColor={C.muted}
            keyboardType="phone-pad"
            value={phone}
            onChangeText={setPhone}
          />

          <Text style={styles.label}>Alamat</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Alamat supplier"
            placeholderTextColor={C.muted}
            value={address}
            onChangeText={setAddress}
            multiline
          />

          <Text style={styles.label}>Catatan</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            placeholder="Informasi tambahan (opsional)"
            placeholderTextColor={C.muted}
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          <TouchableOpacity
            style={styles.saveButton}
            onPress={saveSupplier}
            disabled={saving}
            activeOpacity={0.85}
          >
            {saving ? (
              <ActivityIndicator color={C.white} />
            ) : (
              <>
                <Ionicons
                  name={editingId ? "save-outline" : "add-circle-outline"}
                  size={20}
                  color={C.white}
                />
                <Text style={styles.saveButtonText}>
                  {editingId ? "Simpan Perubahan" : "Tambah Supplier"}
                </Text>
              </>
            )}
          </TouchableOpacity>

          {editingId && (
            <TouchableOpacity
              style={styles.cancelButton}
              onPress={resetForm}
            >
              <Text style={styles.cancelText}>Batalkan Edit</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.listHeader}>
          <View>
            <Text style={styles.listTitle}>Daftar Supplier</Text>
            <Text style={styles.listSubtitle}>
              {suppliers.length} supplier terdaftar
            </Text>
          </View>
          <TouchableOpacity onPress={loadSuppliers}>
            <Ionicons name="refresh" size={23} color={C.green} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={C.green}
            style={{ marginTop: 30 }}
          />
        ) : suppliers.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="business-outline"
              size={42}
              color={C.muted}
            />
            <Text style={styles.emptyTitle}>Belum Ada Supplier</Text>
            <Text style={styles.emptyDescription}>
              Tambahkan supplier pertama untuk mulai mengelola pemasok bahan baku.
            </Text>
          </View>
        ) : (
          suppliers.map((supplier) => (
            <View key={supplier.id} style={styles.supplierCard}>
              <View style={styles.supplierTop}>
                <View style={styles.supplierIcon}>
                  <Ionicons
                    name="storefront-outline"
                    size={23}
                    color={C.green}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.supplierName}>{supplier.name}</Text>
                  <Text style={styles.supplierContact}>
                    {supplier.contact_person || "Kontak belum diisi"}
                  </Text>
                </View>
              </View>

              {supplier.phone ? (
                <View style={styles.infoRow}>
                  <Ionicons name="call-outline" size={16} color={C.muted} />
                  <Text style={styles.infoText}>{supplier.phone}</Text>
                </View>
              ) : null}

              {supplier.address ? (
                <View style={styles.infoRow}>
                  <Ionicons
                    name="location-outline"
                    size={16}
                    color={C.muted}
                  />
                  <Text style={styles.infoText}>{supplier.address}</Text>
                </View>
              ) : null}

              {supplier.notes ? (
                <View style={styles.notesBox}>
                  <Text style={styles.notesText}>{supplier.notes}</Text>
                </View>
              ) : null}

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => editSupplier(supplier)}
                >
                  <Ionicons name="create-outline" size={17} color={C.green} />
                  <Text style={styles.editText}>Edit</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => deleteSupplier(supplier)}
                >
                  <Ionicons name="trash-outline" size={17} color={C.red} />
                  <Text style={styles.deleteText}>Hapus</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: C.background,
  },
  header: {
    backgroundColor: C.navy,
    paddingHorizontal: 20,
    paddingTop: 52,
    paddingBottom: 23,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.12)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    color: C.white,
    fontSize: 19,
    fontWeight: "bold",
  },
  headerSubtitle: {
    color: "#B8C3CF",
    fontSize: 12,
    marginTop: 4,
  },
  content: {
    padding: 18,
    paddingBottom: 40,
  },
  formCard: {
    backgroundColor: C.white,
    borderRadius: 18,
    padding: 18,
    marginBottom: 25,
  },
  sectionHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  headingIcon: {
    width: 43,
    height: 43,
    borderRadius: 13,
    backgroundColor: C.lightGreen,
    justifyContent: "center",
    alignItems: "center",
  },
  sectionTitle: {
    color: C.text,
    fontSize: 16,
    fontWeight: "bold",
  },
  sectionSubtitle: {
    color: C.muted,
    fontSize: 11,
    marginTop: 4,
  },
  label: {
    color: C.text,
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 8,
    marginTop: 13,
  },
  input: {
    backgroundColor: "#F8FAFB",
    borderWidth: 1,
    borderColor: C.border,
    borderRadius: 11,
    paddingHorizontal: 13,
    paddingVertical: 12,
    fontSize: 13,
    color: C.text,
  },
  multiline: {
    minHeight: 75,
    textAlignVertical: "top",
  },
  saveButton: {
    backgroundColor: C.green,
    borderRadius: 12,
    padding: 15,
    marginTop: 22,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 9,
  },
  saveButtonText: {
    color: C.white,
    fontWeight: "bold",
    fontSize: 14,
  },
  cancelButton: {
    alignItems: "center",
    padding: 13,
  },
  cancelText: {
    color: C.muted,
    fontWeight: "600",
  },
  listHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 13,
  },
  listTitle: {
    color: C.text,
    fontSize: 17,
    fontWeight: "bold",
  },
  listSubtitle: {
    color: C.muted,
    fontSize: 12,
    marginTop: 4,
  },
  emptyCard: {
    backgroundColor: C.white,
    borderRadius: 16,
    padding: 30,
    alignItems: "center",
  },
  emptyTitle: {
    color: C.text,
    fontWeight: "bold",
    fontSize: 15,
    marginTop: 12,
  },
  emptyDescription: {
    color: C.muted,
    fontSize: 12,
    textAlign: "center",
    marginTop: 7,
    lineHeight: 19,
  },
  supplierCard: {
    backgroundColor: C.white,
    borderRadius: 16,
    padding: 16,
    marginBottom: 13,
  },
  supplierTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 13,
  },
  supplierIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: C.lightGreen,
    justifyContent: "center",
    alignItems: "center",
  },
  supplierName: {
    color: C.text,
    fontSize: 15,
    fontWeight: "bold",
  },
  supplierContact: {
    color: C.muted,
    fontSize: 12,
    marginTop: 4,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    marginTop: 8,
  },
  infoText: {
    flex: 1,
    color: C.text,
    fontSize: 12,
    lineHeight: 18,
  },
  notesBox: {
    backgroundColor: "#F8FAFB",
    padding: 10,
    borderRadius: 9,
    marginTop: 12,
  },
  notesText: {
    color: C.muted,
    fontSize: 12,
  },
  actionRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    borderTopWidth: 1,
    borderTopColor: C.border,
    marginTop: 15,
    paddingTop: 12,
  },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: C.lightGreen,
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
  },
  editText: {
    color: C.green,
    fontSize: 12,
    fontWeight: "bold",
  },
  deleteButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#FFF0F0",
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 9,
  },
  deleteText: {
    color: C.red,
    fontSize: 12,
    fontWeight: "bold",
  },
});
