import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { VideoView, useVideoPlayer, type VideoSource } from "expo-video";
import React, { useLayoutEffect, useMemo, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { posterSource, videoSource } from "../assets";
import { AppButton, Chip, Field } from "../components/ui";
import { useApp } from "../lib/store";
import { colors, fonts } from "../theme";

const DEMO_CLIP_IDS = ["v4", "v6", "v12", "v1", "v19", "v8", "v21", "v16"];
const HASHTAG_SUGGESTIONS = ["fyp", "foryou", "travel", "kuliner", "ootd", "jakarta", "senja", "slowliving"];

function ClipPreview({ source }: { source: VideoSource | null }) {
  const player = useVideoPlayer(source, (instance) => {
    instance.loop = true;
    instance.muted = true;
    if (source) instance.play();
  });
  useLayoutEffect(
    () => () => {
      try {
        player.pause();
      } catch {
        /* player already released */
      }
    },
    [player],
  );
  return (
    <View style={styles.previewBox}>
      {source ? (
        <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
      ) : (
        <View style={styles.previewEmpty}>
          <Ionicons name="videocam-outline" size={34} color={colors.textDim} />
          <Text style={styles.previewEmptyText}>Pratinjau video</Text>
        </View>
      )}
    </View>
  );
}

export function CreateScreen() {
  const { videos, categories, addVideo, switchTab, showToast } = useApp();
  const insets = useSafeAreaInsets();
  const [demoId, setDemoId] = useState<string | null>(null);
  const [uploadUri, setUploadUri] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const demoVideos = useMemo(
    () => DEMO_CLIP_IDS.map((id) => videos.find((video) => video.id === id)).filter((video): video is NonNullable<typeof video> => Boolean(video)),
    [videos],
  );
  const selectedDemo = demoId ? videos.find((video) => video.id === demoId) ?? null : null;

  const previewSource = useMemo<VideoSource | null>(() => {
    if (uploadUri) return { uri: uploadUri };
    if (selectedDemo) return videoSource(selectedDemo);
    return null;
  }, [selectedDemo, uploadUri]);

  const previewKey = uploadUri ? `up-${uploadUri}` : selectedDemo ? `demo-${selectedDemo.id}` : "none";

  const pickFromGallery = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        showToast("Izin galeri ditolak. Aktifkan akses video di pengaturan.");
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["videos"], quality: 1 });
      if (result.canceled || !result.assets?.length) return;
      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > 50 * 1024 * 1024) {
        showToast("Video terlalu besar untuk demo ini (maks 50 MB).");
        return;
      }
      setUploadUri(asset.uri);
      setDemoId(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Tidak dapat membuka galeri video.");
    }
  };

  const chooseDemo = (id: string) => {
    setDemoId(id);
    setUploadUri(null);
  };

  const toggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((entry) => entry !== tag) : [...prev, tag]));
  };

  const canPublish = Boolean(demoId || uploadUri) && !busy;

  const publish = () => {
    if (!canPublish) {
      showToast("Pilih video dari galeri atau klip demo dulu.");
      return;
    }
    setBusy(true);
    try {
      if (selectedDemo) {
        // reuse the selected clip's hashtags only when the creator did not add any (handled in store)
      }
      addVideo({
        demoVideoId: selectedDemo?.id,
        uri: uploadUri,
        caption,
        extraTags: tags,
        location,
        category,
      });
      showToast("Video berhasil diunggah 🎉");
      switchTab("home");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Gagal mengunggah video.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Pressable onPress={() => switchTab("home")} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel="Tutup" hitSlop={8}>
          <Ionicons name="close" size={26} color={colors.white} />
        </Pressable>
        <Text style={styles.headerTitle}>Unggah video</Text>
        <Pressable onPress={publish} disabled={!canPublish} style={styles.headerPost} accessibilityRole="button" accessibilityLabel="Posting cepat">
          <Text style={[styles.headerPostText, !canPublish && { opacity: 0.4 }, busy && { opacity: 0.6 }]}>{busy ? "Mengunggah…" : "Posting"}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 36 }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <View style={styles.previewRow}>
          <ClipPreview key={previewKey} source={previewSource} />
          <View style={styles.previewInfo}>
            <Text style={styles.previewTitle}>{uploadUri ? "Video dari galeri" : selectedDemo ? "Klip demo dipilih" : "Belum ada video"}</Text>
            <Text style={styles.previewText}>
              {uploadUri
                ? "Video dari perangkatmu akan diunggah sebagai postingan baru. Video ini tersimpan selama sesi demo."
                : selectedDemo
                  ? selectedDemo.caption
                  : "Pilih video dari galeri atau pakai salah satu klip demo di bawah."}
            </Text>
            <Pressable onPress={() => void pickFromGallery()} style={styles.galleryBtn} accessibilityRole="button" accessibilityLabel="Pilih video dari galeri">
              <Ionicons name="cloud-upload-outline" size={16} color={colors.white} />
              <Text style={styles.galleryBtnText}>Pilih dari galeri</Text>
            </Pressable>
            <Text style={styles.previewHint}>MP4 / MOV · maks 50 MB untuk demo</Text>
          </View>
        </View>

        <View style={styles.block}>
          <Text style={styles.label}>KLIP DEMO</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.clipRow}>
            {demoVideos.map((video) => {
              const selected = demoId === video.id;
              return (
                <Pressable
                  key={video.id}
                  onPress={() => chooseDemo(video.id)}
                  style={[styles.clip, selected && styles.clipSelected]}
                  accessibilityRole="button"
                  accessibilityLabel={`Pakai klip ${video.id}`}
                  accessibilityState={{ selected }}
                >
                  <Image source={posterSource(video.poster)} style={styles.clipImg} contentFit="cover" />
                  <View style={styles.clipTag}>
                    <Ionicons name="play" size={9} color={colors.white} />
                    <Text style={styles.clipTagText}>{(video.category || "Klip").toUpperCase()}</Text>
                  </View>
                  {selected ? (
                    <View style={styles.clipCheck}>
                      <Ionicons name="checkmark" size={14} color={colors.white} />
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.block}>
          <Text style={styles.label}>CAPTION</Text>
          <TextInput
            testID="create-caption"
            value={caption}
            onChangeText={setCaption}
            placeholder="Tulis caption seru di sini…"
            placeholderTextColor={colors.textFaint}
            style={styles.captionInput}
            multiline
            maxLength={300}
            selectionColor={colors.red}
          />
          <View style={styles.counterRow}>
            <Text style={styles.counter}>{caption.length}/300</Text>
            <Text style={styles.counterHint}>Tambahkan #hashtag langsung di caption atau pilih di bawah.</Text>
          </View>
          <View style={styles.tagRow}>
            {HASHTAG_SUGGESTIONS.map((tag) => (
              <Chip key={tag} label={`#${tag}`} active={tags.includes(tag)} onPress={() => toggleTag(tag)} />
            ))}
          </View>
        </View>

        <View style={styles.block}>
          <Text style={styles.label}>LOKASI (OPSIONAL)</Text>
          <Field placeholder="Tambahkan lokasi…" value={location} onChangeText={setLocation} maxLength={60} autoCapitalize="words" />
        </View>

        <View style={styles.block}>
          <Text style={styles.label}>KATEGORI (OPSIONAL)</Text>
          <View style={styles.tagRow}>
            {categories.filter((entry) => entry !== "Semua").map((entry) => (
              <Chip key={entry} label={entry} active={category === entry} onPress={() => setCategory((prev) => (prev === entry ? "" : entry))} />
            ))}
          </View>
        </View>

        <AppButton label={busy ? "Mengunggah…" : "Posting video"} icon="cloud-upload-outline" onPress={publish} disabled={!canPublish} style={{ marginTop: 6 }} />
        <Text style={styles.footNote}>Demo edukasi: video baru muncul di Beranda, Jelajah, dan profilmu selama sesi ini. Tidak ada unggahan ke layanan pihak ketiga.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 10, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  closeBtn: { width: 42, height: 42, alignItems: "center", justifyContent: "center" },
  headerTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.white },
  headerPost: { paddingHorizontal: 10, height: 40, alignItems: "center", justifyContent: "center" },
  headerPostText: { fontFamily: fonts.bold, fontSize: 15, color: colors.red },
  scroll: { paddingHorizontal: 16, paddingTop: 16, gap: 18 },
  previewRow: { flexDirection: "row", gap: 14, alignItems: "center" },
  previewBox: { width: 132, height: 234, borderRadius: 12, overflow: "hidden", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  previewEmpty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  previewEmptyText: { fontFamily: fonts.medium, fontSize: 11.5, color: colors.textFaint },
  previewInfo: { flex: 1, gap: 7 },
  previewTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.white },
  previewText: { fontFamily: fonts.body, fontSize: 12.5, lineHeight: 18, color: colors.textDim },
  galleryBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, height: 40, borderRadius: 6, backgroundColor: "rgba(255,255,255,0.1)", borderWidth: 1, borderColor: colors.line, marginTop: 4 },
  galleryBtnText: { fontFamily: fonts.bold, fontSize: 13, color: colors.white },
  previewHint: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint },
  block: { gap: 9 },
  label: { fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 1.4, color: colors.textFaint },
  clipRow: { gap: 9, paddingRight: 4 },
  clip: { width: 86, height: 140, borderRadius: 10, overflow: "hidden", backgroundColor: colors.surface, borderWidth: 1.5, borderColor: "transparent" },
  clipSelected: { borderColor: colors.cyan },
  clipImg: { width: "100%", height: "100%" },
  clipTag: { position: "absolute", left: 5, bottom: 5, flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 5, height: 18, borderRadius: 4, backgroundColor: "rgba(0,0,0,0.55)" },
  clipTagText: { fontFamily: fonts.bold, fontSize: 7.5, letterSpacing: 0.5, color: colors.white },
  clipCheck: { position: "absolute", top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.red, alignItems: "center", justifyContent: "center" },
  captionInput: { minHeight: 92, borderRadius: 8, paddingHorizontal: 13, paddingVertical: 11, backgroundColor: "rgba(255,255,255,0.07)", fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.white, textAlignVertical: "top", borderWidth: 1, borderColor: colors.line },
  counterRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  counter: { fontFamily: fonts.medium, fontSize: 11, color: colors.textFaint },
  counterHint: { flex: 1, fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint, textAlign: "right" },
  tagRow: { flexDirection: "row", flexWrap: "wrap", gap: 7 },
  footNote: { fontFamily: fonts.body, fontSize: 11, lineHeight: 16, color: colors.textFaint, textAlign: "center" },
});
