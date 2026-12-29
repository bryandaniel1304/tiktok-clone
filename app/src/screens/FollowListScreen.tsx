import { Ionicons } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Avatar, EmptyState, IconButton, Verified } from "../components/ui";
import { formatCount, hashCode } from "../lib/format";
import { useApp } from "../lib/store";
import { colors, fonts } from "../theme";
import type { User } from "../types";

export function FollowListScreen({ username, kind }: { username: string; kind: "followers" | "following" }) {
  const { users, currentUser, following, isFollowing, toggleFollow, followerCount, followingCount, push, pop, switchTab } = useApp();
  const insets = useSafeAreaInsets();
  const profile = users.find((user) => user.username === username);

  const list = useMemo<User[]>(() => {
    if (!profile) return [];
    const isOwn = profile.id === currentUser.id;
    const total = kind === "following" ? followingCount(profile) : followerCount(profile);
    if (kind === "following" && isOwn) return users.filter((user) => following.includes(user.id));
    const candidates = users.filter((user) => user.id !== profile.id);
    if (kind === "followers" && isOwn) {
      // Deterministic sample of the current user's followers for the mock graph.
      return [...candidates].sort((a, b) => hashCode(profile.id + a.id) - hashCode(profile.id + b.id)).slice(0, 8);
    }
    const sorted = [...candidates].sort((a, b) => hashCode(profile.id + kind + a.id) - hashCode(profile.id + kind + b.id));
    const picked = sorted.slice(0, Math.min(10, total));
    if (kind === "followers" && isFollowing(profile.id) && !picked.some((user) => user.id === currentUser.id)) picked.unshift(currentUser);
    return picked;
  }, [profile, users, kind, following, currentUser, isFollowing, followerCount, followingCount]);

  const total = profile ? (kind === "following" ? followingCount(profile) : followerCount(profile)) : 0;

  if (!profile) {
    return (
      <View style={styles.root}>
        <EmptyState icon="people-outline" title="Pengguna tidak ditemukan" actionLabel="Kembali" onAction={pop} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <IconButton name="chevron-back" label="Kembali" onPress={pop} />
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={styles.title}>{kind === "followers" ? "Pengikut" : "Mengikuti"}</Text>
          <Text style={styles.sub}>@{profile.username} · {formatCount(total)}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>
      <FlatList
        data={list}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 30 }, list.length === 0 && { flexGrow: 1 }]}
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            title={kind === "followers" ? "Belum ada pengikut" : "Belum mengikuti siapa pun"}
            text={kind === "followers" ? "Bagikan profilmu agar teman-teman menemukanmu." : "Cari kreator di Jelajah dan mulai ikuti mereka."}
            actionLabel={kind === "following" ? "Temukan kreator" : undefined}
            onAction={kind === "following" ? () => switchTab("discover") : undefined}
          />
        }
        ListFooterComponent={total > list.length && list.length > 0 ? <Text style={styles.foot}>Menampilkan {list.length} dari {formatCount(total)} akun (data demo)</Text> : undefined}
        renderItem={({ item }) => {
          const followingUser = isFollowing(item.id);
          const self = item.id === currentUser.id;
          return (
            <Pressable
              onPress={() => {
                if (self) {
                  pop();
                  switchTab("profile");
                } else {
                  pop();
                  push({ name: "user", params: { username: item.username } });
                }
              }}
              style={styles.row}
              accessibilityRole="button"
              accessibilityLabel={`Profil ${item.username}`}
            >
              <Avatar uri={item.avatar} name={item.name} size={46} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center" }}>
                  <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
                  {item.verified ? <Verified size={12} /> : null}
                </View>
                <Text style={styles.meta} numberOfLines={1}>@{item.username} · {formatCount(item.followers)} pengikut</Text>
              </View>
              {!self ? (
                <Pressable
                  onPress={(event) => {
                    event.stopPropagation();
                    toggleFollow(item.id);
                  }}
                  style={[styles.followBtn, followingUser && styles.followBtnDone]}
                  accessibilityRole="button"
                  accessibilityLabel={followingUser ? `Berhenti mengikuti ${item.username}` : `Ikuti ${item.username}`}
                >
                  <Text style={[styles.followText, followingUser && { color: colors.white }]}>{followingUser ? "Mengikuti" : "Ikuti"}</Text>
                </Pressable>
              ) : null}
            </Pressable>
          );
        }}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 8, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  title: { fontFamily: fonts.bold, fontSize: 16, color: colors.white },
  sub: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textFaint, marginTop: 1 },
  list: { paddingHorizontal: 16, paddingTop: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 9 },
  name: { fontFamily: fonts.semi, fontSize: 14, color: colors.white, flexShrink: 1 },
  meta: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textFaint, marginTop: 2 },
  followBtn: { height: 34, paddingHorizontal: 15, borderRadius: 4, backgroundColor: colors.red, alignItems: "center", justifyContent: "center" },
  followBtnDone: { backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.line },
  followText: { fontFamily: fonts.bold, fontSize: 12, color: colors.white },
  separator: { height: 1, backgroundColor: colors.lineSoft, marginLeft: 57 },
  foot: { textAlign: "center", fontFamily: fonts.body, fontSize: 11.5, color: colors.textFaint, paddingTop: 18 },
});
