import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AVATARS } from "../assets";
import { AppButton, Avatar, Field } from "../components/ui";
import { useApp } from "../lib/store";
import { colors, fonts } from "../theme";

const AVATAR_PATHS = Object.keys(AVATARS);

export function EditProfileScreen() {
  const { currentUser, updateProfile, pop } = useApp();
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(currentUser.name);
  const [bio, setBio] = useState(currentUser.bio);
  const [avatar, setAvatar] = useState(currentUser.avatar);

  const save = () => {
    if (!name.trim()) return;
    updateProfile({ name, bio, avatar });
    pop();
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <Pressable onPress={pop} style={styles.backBtn} accessibilityRole="button" accessibilityLabel="Kembali" hitSlop={8}>
          <Ionicons name="chevron-back" size={26} color={colors.white} />
        </Pressable>
        <Text style={styles.headerTitle}>Edit profil</Text>
        <Pressable onPress={save} disabled={!name.trim()} style={styles.saveBtn} accessibilityRole="button" accessibilityLabel="Simpan profil">
          <Text style={[styles.saveText, !name.trim() && { opacity: 0.4 }]}>Simpan</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 36 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.avatarBlock}>
          <Avatar uri={avatar} name={name} size={96} />
          <Text style={styles.handle}>@{currentUser.username}</Text>
        </View>

        <View style={styles.block}>
          <Text style={styles.label}>PILIH FOTO PROFIL</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.avatarRow}>
            {AVATAR_PATHS.map((path) => {
              const active = avatar === path;
              return (
                <Pressable
                  key={path}
                  onPress={() => setAvatar(path)}
                  style={[styles.avatarOption, active && styles.avatarOptionActive]}
                  accessibilityRole="button"
                  accessibilityLabel={`Pilih avatar ${path.split("/").pop()?.replace(".jpg", "")}`}
                  accessibilityState={{ selected: active }}
                >
                  <Avatar uri={path} name={name} size={52} />
                  {active ? (
                    <View style={styles.avatarCheck}>
                      <Ionicons name="checkmark" size={11} color={colors.white} />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.block}>
          <Text style={styles.label}>NAMA</Text>
          <Field placeholder="Nama tampilan" value={name} onChangeText={setName} maxLength={40} autoCapitalize="words" />
        </View>

        <View style={styles.block}>
          <Text style={styles.label}>BIO</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            placeholder="Ceritakan sedikit tentang dirimu…"
            placeholderTextColor={colors.textFaint}
            style={styles.bioInput}
            multiline
            maxLength={120}
            selectionColor={colors.red}
          />
          <Text style={styles.counter}>{bio.length}/120</Text>
        </View>

        <AppButton label="Simpan perubahan" icon="checkmark" onPress={save} disabled={!name.trim()} />
        <Text style={styles.note}>Username @{currentUser.username} tidak dapat diubah pada demo ini. Perubahan langsung tersimpan di sesi berjalan.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 8, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  backBtn: { width: 42, height: 42, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.white },
  saveBtn: { height: 40, paddingHorizontal: 10, alignItems: "center", justifyContent: "center" },
  saveText: { fontFamily: fonts.bold, fontSize: 14.5, color: colors.red },
  scroll: { paddingHorizontal: 18, paddingTop: 16, gap: 18 },
  avatarBlock: { alignItems: "center", gap: 7 },
  handle: { fontFamily: fonts.body, fontSize: 12.5, color: colors.textFaint },
  block: { gap: 8 },
  label: { fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 1.4, color: colors.textFaint },
  avatarRow: { gap: 10, paddingVertical: 4, paddingRight: 4 },
  avatarOption: { width: 62, height: 62, borderRadius: 31, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "transparent" },
  avatarOptionActive: { borderColor: colors.cyan },
  avatarCheck: { position: "absolute", right: -1, bottom: -1, width: 20, height: 20, borderRadius: 10, backgroundColor: colors.cyan, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.black },
  bioInput: { minHeight: 92, borderRadius: 8, paddingHorizontal: 13, paddingVertical: 11, backgroundColor: "rgba(255,255,255,0.07)", fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.white, textAlignVertical: "top", borderWidth: 1, borderColor: colors.line },
  counter: { fontFamily: fonts.body, fontSize: 11, color: colors.textFaint, textAlign: "right" },
  note: { fontFamily: fonts.body, fontSize: 11.5, lineHeight: 17, color: colors.textFaint, textAlign: "center" },
});
