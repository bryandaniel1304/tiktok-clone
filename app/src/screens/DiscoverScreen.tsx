import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { posterSource } from "../assets";
import { Avatar, EmptyState, Logo, Verified } from "../components/ui";
import { formatCount, searchVideos } from "../lib/format";
import { useApp } from "../lib/store";
import { colors, fonts } from "../theme";
import type { Video } from "../types";

export function DiscoverScreen() {
  const { videos, users, currentUser, categories, trendingSearches, isFollowing, toggleFollow, push } = useApp();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("Semua");
  const tileWidth = Math.floor((width - 16 * 2 - 10) / 2);

  const trimmed = query.trim();
  const searching = trimmed.length > 0;

  const byCategory = useMemo(() => {
    const sorted = [...videos].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return category === "Semua" ? sorted : sorted.filter((video) => video.category === category);
  }, [videos, category]);

  const results = useMemo(() => {
    if (!searching) return { videos: [] as Video[], users: [] as typeof users, tags: [] as { tag: string; count: number }[] };
    const lower = trimmed.toLowerCase().replace(/^#/, "");
    const matchedVideos = searchVideos(videos, trimmed);
    const matchedUsers = users.filter((user) => `${user.username} ${user.name} ${user.bio}`.toLowerCase().includes(lower));
    const tagCounts = new Map<string, number>();
    for (const video of videos) {
      for (const tag of video.hashtags) {
        if (tag.toLowerCase().replace(/^#/, "").includes(lower)) tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
      }
    }
    const tags = [...tagCounts.entries()].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count);
    return { videos: matchedVideos, users: matchedUsers, tags };
  }, [searching, trimmed, videos, users]);

  const popularCreators = useMemo(
    () => [...users].filter((user) => user.id !== currentUser.id).sort((a, b) => b.followers - a.followers).slice(0, 8),
    [users, currentUser.id],
  );

  const openPlayer = (list: Video[], index: number, title: string) => {
    if (!list.length) return;
    push({ name: "player", params: { videoIds: list.map((video) => video.id), startIndex: Math.max(0, Math.min(index, list.length - 1)), title } });
  };

  const renderTile = (video: Video, list: Video[], index: number, title: string) => {
    const creator = users.find((user) => user.id === video.userId);
    const poster = posterSource(video.poster);
    return (
      <Pressable
        key={video.id}
        testID={`discover-tile-${video.id}`}
        onPress={() => openPlayer(list, index, title)}
        style={[styles.tile, { width: tileWidth }]}
        accessibilityRole="button"
        accessibilityLabel={`Buka video oleh ${creator?.username ?? "kreator"}: ${video.caption.slice(0, 48)}`}
      >
        {poster ? (
          <Image source={poster} style={StyleSheet.absoluteFill} contentFit="cover" transition={120} />
        ) : (
          <LinearGradient colors={[colors.surface3, colors.surface]} style={StyleSheet.absoluteFill}>
            <View style={styles.noPoster}>
              <Ionicons name="videocam-outline" size={26} color={colors.textDim} />
            </View>
          </LinearGradient>
        )}
        <LinearGradient colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.82)"]} style={styles.tileShade} pointerEvents="none" />
        <View style={styles.tileViews}>
          <Ionicons name="play" size={11} color={colors.white} />
          <Text style={styles.tileViewsText}>{formatCount(video.likes)}</Text>
        </View>
        <View style={styles.tileInfo}>
          <Text style={styles.tileCaption} numberOfLines={2}>
            {video.caption || "Tanpa caption"}
          </Text>
          <Text style={styles.tileUser} numberOfLines={1}>
            @{creator?.username ?? "kreator"}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        {searching ? null : <Logo size={22} />}
        <View style={[styles.searchWrap, searching && { flex: 1 }]}>
          <Ionicons name="search" size={18} color={colors.textFaint} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Cari video, kreator…"
            placeholderTextColor={colors.textFaint}
            style={styles.searchInput}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={60}
            returnKeyType="search"
            selectionColor={colors.red}
          />
          {query ? (
            <Pressable onPress={() => setQuery("")} accessibilityRole="button" accessibilityLabel="Hapus pencarian" hitSlop={10}>
              <Ionicons name="close-circle" size={18} color={colors.textFaint} />
            </Pressable>
          ) : null}
        </View>
        {searching ? (
          <Pressable onPress={() => setQuery("")} accessibilityRole="button" accessibilityLabel="Batal cari" hitSlop={8} style={styles.cancelBtn}>
            <Text style={styles.cancelText}>Batal</Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => push({ name: "followList", params: { username: currentUser.username, kind: "following" } })} style={styles.peopleBtn} accessibilityRole="button" accessibilityLabel="Teman yang diikuti">
            <Ionicons name="people-outline" size={22} color={colors.white} />
          </Pressable>
        )}
      </View>

      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: 100 + insets.bottom }]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {searching ? (
          results.videos.length + results.users.length + results.tags.length === 0 ? (
            <EmptyState icon="search-outline" title={`Tidak ada hasil untuk “${trimmed}”`} text="Coba kata lain seperti “senja”, “kopi”, atau nama kreator." />
          ) : (
            <>
              {results.users.length > 0 ? (
                <>
                  <Text style={styles.sectionLabel}>KREATOR</Text>
                  {results.users.slice(0, 5).map((user) => {
                    const following = isFollowing(user.id);
                    return (
                      <Pressable key={user.id} onPress={() => (user.id === currentUser.id ? null : push({ name: "user", params: { username: user.username } }))} style={styles.userRow} accessibilityRole="button" accessibilityLabel={`Profil ${user.username}`}>
                        <Avatar uri={user.avatar} name={user.name} size={46} />
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: "row", alignItems: "center" }}>
                            <Text style={styles.userName}>{user.name}</Text>
                            {user.verified ? <Verified size={13} /> : null}
                          </View>
                          <Text style={styles.userMeta} numberOfLines={1}>
                            @{user.username} · {formatCount(user.followers)} pengikut
                          </Text>
                        </View>
                        {user.id !== currentUser.id ? (
                          <Pressable
                            onPress={(event) => {
                              event.stopPropagation();
                              toggleFollow(user.id);
                            }}
                            style={[styles.followBtn, following && styles.followBtnActive]}
                            accessibilityRole="button"
                            accessibilityLabel={following ? `Berhenti mengikuti ${user.username}` : `Ikuti ${user.username}`}
                          >
                            <Text style={[styles.followBtnText, following && { color: colors.white }]}>{following ? "Mengikuti" : "Ikuti"}</Text>
                          </Pressable>
                        ) : null}
                      </Pressable>
                    );
                  })}
                </>
              ) : null}

              {results.tags.length > 0 ? (
                <>
                  <Text style={styles.sectionLabel}>HASHTAG</Text>
                  {results.tags.slice(0, 5).map((entry) => (
                    <Pressable key={entry.tag} onPress={() => setQuery(entry.tag)} style={styles.tagRow} accessibilityRole="button" accessibilityLabel={`Cari hashtag ${entry.tag}`}>
                      <View style={styles.tagIcon}>
                        <Text style={styles.tagHash}>#</Text>
                      </View>
                      <Text style={styles.tagText}>{entry.tag.replace(/^#/, "")}</Text>
                      <Text style={styles.tagCount}>{entry.count} video</Text>
                    </Pressable>
                  ))}
                </>
              ) : null}

              {results.videos.length > 0 ? (
                <>
                  <Text style={styles.sectionLabel}>VIDEO</Text>
                  <View style={styles.grid}>{results.videos.slice(0, 12).map((video, index) => renderTile(video, results.videos, index, `Hasil: ${trimmed}`))}</View>
                </>
              ) : null}
            </>
          )
        ) : (
          <>
            <Text style={styles.heroTitle}>
              Jelajahi <Text style={styles.heroTitleAccent}>yang lagi rame.</Text>
            </Text>

            <Text style={styles.sectionLabel}>PENCARIAN POPULER</Text>
            <View style={styles.trendList}>
              {trendingSearches.map((trend) => (
                <Pressable key={trend.term} onPress={() => setQuery(trend.term)} style={styles.trendRow} accessibilityRole="button" accessibilityLabel={`Cari ${trend.term}`}>
                  <Ionicons name="trending-up" size={17} color={colors.cyan} />
                  <Text style={styles.trendTerm}>{trend.term}</Text>
                  <Text style={styles.trendViews}>{trend.views} tayangan</Text>
                  <Ionicons name="chevron-forward" size={15} color={colors.textFaint} />
                </Pressable>
              ))}
            </View>

            <Text style={styles.sectionLabel}>KREATOR POPULER</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.creatorRow}>
              {popularCreators.map((user) => {
                const following = isFollowing(user.id);
                return (
                  <View key={user.id} style={styles.creatorCard}>
                    <Pressable onPress={() => push({ name: "user", params: { username: user.username } })} style={{ alignItems: "center", gap: 5 }} accessibilityRole="button" accessibilityLabel={`Profil ${user.username}`}>
                      <Avatar uri={user.avatar} name={user.name} size={64} ring />
                      <View style={{ flexDirection: "row", alignItems: "center" }}>
                        <Text style={styles.creatorName} numberOfLines={1}>
                          {user.username}
                        </Text>
                        {user.verified ? <Verified size={11} /> : null}
                      </View>
                      <Text style={styles.creatorFollowers}>{formatCount(user.followers)} pengikut</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => toggleFollow(user.id)}
                      style={[styles.creatorFollow, following && styles.followBtnActive]}
                      accessibilityRole="button"
                      accessibilityLabel={following ? `Berhenti mengikuti ${user.username}` : `Ikuti ${user.username}`}
                    >
                      <Text style={[styles.followBtnText, following && { color: colors.white }]}>{following ? "Mengikuti" : "Ikuti"}</Text>
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
              {categories.map((entry) => {
                const active = category === entry;
                return (
                  <Pressable key={entry} onPress={() => setCategory(entry)} style={[styles.categoryChip, active && styles.categoryChipActive]} accessibilityRole="button" accessibilityLabel={`Kategori ${entry}`} accessibilityState={{ selected: active }}>
                    <Text style={[styles.categoryText, active && { color: colors.white, fontFamily: fonts.bold }]}>{entry}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.gridHead}>
              <Text style={styles.sectionLabel}>VIDEO TREN</Text>
              <Text style={styles.gridCount}>{byCategory.length} video</Text>
            </View>
            {byCategory.length === 0 ? (
              <EmptyState icon="film-outline" title="Belum ada video di kategori ini" text="Coba kategori lain atau unggah video pertamamu." onAction={() => setCategory("Semua")} actionLabel="Lihat semua" />
            ) : (
              <View style={styles.grid}>{byCategory.map((video, index) => renderTile(video, byCategory, index, category === "Semua" ? "Jelajahi" : `Jelajahi · ${category}`))}</View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 16, paddingBottom: 10 },
  searchWrap: { flex: 1, height: 40, borderRadius: 8, paddingHorizontal: 11, backgroundColor: colors.surface, flexDirection: "row", alignItems: "center", gap: 8 },
  searchInput: { flex: 1, fontFamily: fonts.body, fontSize: 13.5, color: colors.white, paddingVertical: 0 },
  cancelBtn: { paddingLeft: 2 },
  cancelText: { fontFamily: fonts.semi, fontSize: 13.5, color: colors.white },
  peopleBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  scroll: { paddingHorizontal: 16, paddingTop: 6 },
  heroTitle: { fontFamily: fonts.display, fontSize: 25, lineHeight: 30, letterSpacing: -0.5, color: colors.white, marginBottom: 6 },
  heroTitleAccent: { fontFamily: fonts.displayHeavy, color: colors.cyan },
  sectionLabel: { fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 1.4, color: colors.textFaint, marginTop: 16, marginBottom: 9 },
  trendList: { backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 4, borderWidth: 1, borderColor: colors.lineSoft },
  trendRow: { flexDirection: "row", alignItems: "center", gap: 10, height: 40 },
  trendTerm: { flex: 1, fontFamily: fonts.semi, fontSize: 13.5, color: colors.white },
  trendViews: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textFaint },
  creatorRow: { gap: 4, paddingRight: 6 },
  creatorCard: { width: 118, alignItems: "center", paddingVertical: 8, borderRadius: 12, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineSoft, marginRight: 6, gap: 7 },
  creatorName: { fontFamily: fonts.semi, fontSize: 12, color: colors.white, maxWidth: 86 },
  creatorFollowers: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textFaint },
  creatorFollow: { height: 28, paddingHorizontal: 14, borderRadius: 4, backgroundColor: colors.red, alignItems: "center", justifyContent: "center", minWidth: 84, marginTop: 2 },
  followBtn: { height: 32, paddingHorizontal: 14, borderRadius: 4, backgroundColor: colors.red, alignItems: "center", justifyContent: "center" },
  followBtnActive: { backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.line },
  followBtnText: { fontFamily: fonts.bold, fontSize: 12, color: colors.white },
  categoryRow: { gap: 8, paddingTop: 18, paddingBottom: 2 },
  categoryChip: { height: 34, paddingHorizontal: 14, borderRadius: 6, backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center" },
  categoryChipActive: { backgroundColor: colors.surface3 },
  categoryText: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.textDim },
  gridHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 12 },
  gridCount: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textFaint, marginTop: 16, marginBottom: 9 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  tile: { height: 232, borderRadius: 8, overflow: "hidden", backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.lineSoft },
  noPoster: { flex: 1, alignItems: "center", justifyContent: "center" },
  tileShade: { position: "absolute", left: 0, right: 0, bottom: 0, height: "58%" },
  tileViews: { position: "absolute", left: 8, bottom: 8, flexDirection: "row", alignItems: "center", gap: 4 },
  tileViewsText: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.white },
  tileInfo: { position: "absolute", left: 8, right: 8, bottom: 28, gap: 3 },
  tileCaption: { fontFamily: fonts.semi, fontSize: 12.5, lineHeight: 16, color: colors.white },
  tileUser: { fontFamily: fonts.body, fontSize: 10.5, color: colors.textDim },
  userRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  userName: { fontFamily: fonts.semi, fontSize: 14, color: colors.white },
  userMeta: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textFaint, marginTop: 2 },
  tagRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  tagIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" },
  tagHash: { fontFamily: fonts.bold, fontSize: 18, color: colors.cyan },
  tagText: { flex: 1, fontFamily: fonts.semi, fontSize: 14, color: colors.white },
  tagCount: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textFaint },
});
