import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import React, { useMemo, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { posterSource } from "../assets";
import { AppButton, Avatar, EmptyState, IconButton, Logo, Verified } from "../components/ui";
import { formatCount } from "../lib/format";
import { useApp } from "../lib/store";
import { colors, fonts } from "../theme";
import type { Video, VideoTab } from "../types";

export function ProfileScreen({ username }: { username: string }) {
  const {
    currentUser,
    users,
    videos,
    likedIds,
    savedIds,
    stack,
    pop,
    push,
    switchTab,
    showToast,
    isFollowing,
    toggleFollow,
    likeCount,
    followerCount,
    followingCount,
    deleteVideo,
  } = useApp();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const profile = users.find((user) => user.username === username);
  const [tab, setTab] = useState<VideoTab>("videos");
  const inStack = stack.length > 0;

  const sorted = useMemo(() => [...videos].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [videos]);
  const profileVideos = useMemo(() => (profile ? sorted.filter((video) => video.userId === profile.id) : []), [profile, sorted]);
  const likedVideos = useMemo(() => sorted.filter((video) => likedIds.includes(video.id)), [sorted, likedIds]);
  const savedVideos = useMemo(() => sorted.filter((video) => savedIds.includes(video.id)), [sorted, savedIds]);
  const tileWidth = Math.floor((width - 4) / 3);

  if (!profile) {
    return (
      <View style={styles.root}>
        <EmptyState icon="person-remove-outline" title="Pengguna tidak ditemukan" actionLabel="Kembali" onAction={() => (inStack ? pop() : switchTab("home"))} />
      </View>
    );
  }

  const isOwn = profile.id === currentUser.id;
  const following = isFollowing(profile.id);
  const activeTab: VideoTab = isOwn ? tab : "videos";
  const shown = activeTab === "liked" ? likedVideos : activeTab === "saved" ? savedVideos : profileVideos;

  const confirmDelete = (video: Video) => {
    const run = () => deleteVideo(video.id);
    if (Platform.OS === "web") {
      const confirmFn = (globalThis as { confirm?: (message: string) => boolean }).confirm;
      if (!confirmFn || confirmFn("Hapus video ini? Tindakan ini tidak bisa dibatalkan.")) run();
      return;
    }
    Alert.alert("Hapus video ini?", "Tindakan ini tidak bisa dibatalkan.", [
      { text: "Batal", style: "cancel" },
      { text: "Hapus", style: "destructive", onPress: run },
    ]);
  };

  const openVideo = (video: Video, index: number) => {
    push({
      name: "player",
      params: {
        videoIds: shown.map((entry) => entry.id),
        startIndex: index,
        title: activeTab === "liked" ? "Disukai" : activeTab === "saved" ? "Tersimpan" : isOwn ? "Video Saya" : `@${profile.username}`,
      },
    });
  };

  const shareProfile = async () => {
    showToast(`Tautan profil @${profile.username} disalin (demo)`);
  };

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        {inStack ? <IconButton name="chevron-back" label="Kembali" onPress={pop} /> : <View style={{ width: 70, alignItems: "flex-start", paddingLeft: 8 }}><Logo size={19} badge={false} /></View>}
        <Text style={styles.topTitle} numberOfLines={1}>
          @{profile.username}
        </Text>
        <IconButton name="share-social-outline" label="Bagikan profil" onPress={() => void shareProfile()} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 108 + insets.bottom }}>
        <View style={styles.identity}>
          <Avatar uri={profile.avatar} name={profile.name} size={96} />
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={styles.name}>{profile.name}</Text>
            {profile.verified ? <Verified size={15} /> : null}
          </View>
          <Text style={styles.handle}>@{profile.username}</Text>
        </View>

        <View style={styles.statsRow}>
          <Pressable style={styles.stat} onPress={() => push({ name: "followList", params: { username: profile.username, kind: "following" } })} accessibilityRole="button" accessibilityLabel="Lihat daftar mengikuti">
            <Text style={styles.statValue}>{formatCount(followingCount(profile))}</Text>
            <Text style={styles.statLabel}>Mengikuti</Text>
          </Pressable>
          <View style={styles.statDivider} />
          <Pressable style={styles.stat} onPress={() => push({ name: "followList", params: { username: profile.username, kind: "followers" } })} accessibilityRole="button" accessibilityLabel="Lihat daftar pengikut">
            <Text style={styles.statValue}>{formatCount(followerCount(profile))}</Text>
            <Text style={styles.statLabel}>Pengikut</Text>
          </Pressable>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={styles.statValue}>{formatCount(profile.likes)}</Text>
            <Text style={styles.statLabel}>Suka</Text>
          </View>
        </View>

        <View style={styles.actions}>
          {isOwn ? (
            <>
              <AppButton label="Edit profil" variant="outline" small onPress={() => push({ name: "editProfile" })} style={{ flex: 1 }} />
              <AppButton label="Bagikan profil" variant="dark" icon="share-social-outline" small onPress={() => void shareProfile()} style={{ flex: 1 }} />
            </>
          ) : (
            <>
              <AppButton
                label={following ? "Mengikuti" : "Ikuti"}
                variant={following ? "dark" : "primary"}
                icon={following ? "checkmark" : "add"}
                small
                onPress={() => toggleFollow(profile.id)}
                style={{ flex: 1 }}
              />
              <AppButton label="Pesan" variant="outline" icon="chatbubble-outline" small onPress={() => push({ name: "chat", params: { userId: profile.id } })} style={{ flex: 1 }} />
            </>
          )}
        </View>

        {profile.bio ? <Text style={styles.bio}>{profile.bio}</Text> : null}

        <View style={[styles.tabs, !isOwn && { justifyContent: "center" }]}>
          <Pressable onPress={() => setTab("videos")} style={[styles.tabBtn, !isOwn && { flex: 0, width: 160 }]} accessibilityRole="tab" accessibilityLabel="Tab Video" accessibilityState={{ selected: activeTab === "videos" }}>
            <Ionicons name="grid-outline" size={16} color={activeTab === "videos" ? colors.white : colors.textFaint} />
            <Text style={[styles.tabText, activeTab === "videos" && styles.tabTextActive]}>Video</Text>
            {activeTab === "videos" ? <View style={styles.tabLine} /> : null}
          </Pressable>
          {isOwn ? (
            <>
              <Pressable onPress={() => setTab("liked")} style={styles.tabBtn} accessibilityRole="tab" accessibilityLabel="Tab Disukai" accessibilityState={{ selected: activeTab === "liked" }}>
                <Ionicons name="heart-outline" size={16} color={activeTab === "liked" ? colors.white : colors.textFaint} />
                <Text style={[styles.tabText, activeTab === "liked" && styles.tabTextActive]}>Disukai</Text>
                {activeTab === "liked" ? <View style={styles.tabLine} /> : null}
              </Pressable>
              <Pressable onPress={() => setTab("saved")} style={styles.tabBtn} accessibilityRole="tab" accessibilityLabel="Tab Tersimpan" accessibilityState={{ selected: activeTab === "saved" }}>
                <Ionicons name="bookmark-outline" size={16} color={activeTab === "saved" ? colors.white : colors.textFaint} />
                <Text style={[styles.tabText, activeTab === "saved" && styles.tabTextActive]}>Tersimpan</Text>
                {activeTab === "saved" ? <View style={styles.tabLine} /> : null}
              </Pressable>
            </>
          ) : null}
        </View>

        {shown.length === 0 ? (
          activeTab === "liked" ? (
            <EmptyState icon="heart-outline" title="Belum ada video yang disukai" text="Ketuk dua kali atau tekan ikon hati di video untuk menyimpannya di sini." actionLabel="Cari video" onAction={() => switchTab("discover")} />
          ) : activeTab === "saved" ? (
            <EmptyState icon="bookmark-outline" title="Belum ada video tersimpan" text="Tekan ikon bookmark di video untuk menyimpannya ke Favorit." actionLabel="Cari video" onAction={() => switchTab("discover")} />
          ) : (
            <EmptyState
              icon="videocam-outline"
              title={isOwn ? "Belum ada video" : `${profile.username} belum mengunggah video`}
              text={isOwn ? "Unggah video pertamamu dan mulai tampil di Beranda serta Jelajah." : "Ikuti akun ini atau cari kreator lain di Jelajah."}
              actionLabel={isOwn ? "Buat video" : "Cari kreator"}
              onAction={isOwn ? () => push({ name: "create" }) : () => switchTab("discover")}
            />
          )
        ) : (
          <View style={styles.grid}>
            {shown.map((video, index) => {
              const poster = posterSource(video.poster);
              return (
                <Pressable
                  key={video.id}
                  testID={`profile-tile-${video.id}`}
                  onPress={() => openVideo(video, index)}
                  style={[styles.tile, { width: tileWidth, height: Math.round(tileWidth * 1.38) }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Buka video ${video.caption.slice(0, 50)}`}
                >
                  {poster ? (
                    <Image source={poster} style={StyleSheet.absoluteFill} contentFit="cover" transition={120} />
                  ) : (
                    <LinearGradient colors={[colors.surface3, colors.surface]} style={StyleSheet.absoluteFill}>
                      <View style={styles.tilePlaceholder}>
                        <Ionicons name="videocam-outline" size={24} color={colors.textDim} />
                        <Text style={styles.tilePlaceholderText} numberOfLines={2}>
                          {video.caption || "Video kamu"}
                        </Text>
                      </View>
                    </LinearGradient>
                  )}
                  <LinearGradient colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.62)"]} style={styles.tileShade} pointerEvents="none" />
                  <View style={styles.tileMeta}>
                    <Ionicons name="play" size={12} color={colors.white} />
                    <Text style={styles.tileMetaText}>{formatCount(likeCount(video))}</Text>
                  </View>
                  {isOwn && inStack === false ? (
                    <Pressable
                      onPress={(event) => {
                        event.stopPropagation();
                        confirmDelete(video);
                      }}
                      style={styles.deleteBtn}
                      accessibilityRole="button"
                      accessibilityLabel={`Hapus video ${video.id}`}
                      hitSlop={8}
                    >
                      <Ionicons name="trash-outline" size={13} color={colors.white} />
                    </Pressable>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        )}

        {isOwn ? <Text style={styles.disclaimer}>TikTok Clone — demo edukasi. Tidak berafiliasi dengan TikTok atau ByteDance. Semua interaksi tersimpan lokal di sesi ini.</Text> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 8, paddingBottom: 6 },
  topTitle: { flex: 1, textAlign: "center", fontFamily: fonts.bold, fontSize: 16, color: colors.white },
  identity: { alignItems: "center", paddingTop: 10, gap: 4 },
  name: { fontFamily: fonts.bold, fontSize: 17, color: colors.white, marginTop: 8 },
  handle: { fontFamily: fonts.body, fontSize: 12.5, color: colors.textFaint },
  statsRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 16, marginHorizontal: 24, paddingVertical: 12, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineSoft },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  statValue: { fontFamily: fonts.bold, fontSize: 17, color: colors.white },
  statLabel: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textFaint },
  statDivider: { width: 1, height: 26, backgroundColor: colors.line },
  actions: { flexDirection: "row", gap: 8, paddingHorizontal: 20, marginTop: 14 },
  bio: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 20, color: colors.textDim, textAlign: "center", paddingHorizontal: 34, marginTop: 14 },
  tabs: { flexDirection: "row", marginTop: 18, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  tabBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, height: 42 },
  tabText: { fontFamily: fonts.semi, fontSize: 13, color: colors.textFaint },
  tabTextActive: { fontFamily: fonts.bold, color: colors.white },
  tabLine: { position: "absolute", left: "28%", right: "28%", bottom: -1, height: 2.5, borderRadius: 2, backgroundColor: colors.white },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 2, paddingTop: 3, paddingHorizontal: 1 },
  tile: { overflow: "hidden", backgroundColor: colors.surface },
  tilePlaceholder: { flex: 1, alignItems: "center", justifyContent: "center", gap: 6, paddingHorizontal: 10 },
  tilePlaceholderText: { fontFamily: fonts.medium, fontSize: 11, lineHeight: 15, color: colors.textDim, textAlign: "center" },
  tileShade: { position: "absolute", left: 0, right: 0, bottom: 0, height: "42%" },
  tileMeta: { position: "absolute", left: 7, bottom: 7, flexDirection: "row", alignItems: "center", gap: 4 },
  tileMetaText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.white },
  deleteBtn: { position: "absolute", top: 6, right: 6, width: 24, height: 24, borderRadius: 12, backgroundColor: "rgba(0,0,0,0.55)", alignItems: "center", justifyContent: "center" },
  disclaimer: { fontFamily: fonts.body, fontSize: 11, lineHeight: 16, color: colors.textFaint, textAlign: "center", paddingHorizontal: 30, marginTop: 26 },
});
