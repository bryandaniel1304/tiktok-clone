import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { posterSource } from "../assets";
import { Avatar, EmptyState, Logo, Verified } from "../components/ui";
import { useApp } from "../lib/store";
import { colors, fonts } from "../theme";
import type { NotificationItem } from "../types";

type Segment = "activity" | "messages";

const TYPE_META: Record<NotificationItem["type"], { icon: keyof typeof Ionicons.glyphMap; color: string }> = {
  like: { icon: "heart", color: colors.red },
  comment: { icon: "chatbubble", color: colors.cyan },
  follow: { icon: "person-add", color: colors.green },
  mention: { icon: "at", color: colors.gold },
};

export function InboxScreen() {
  const {
    users,
    videos,
    conversations,
    notifications,
    unreadNotifications,
    unreadMessages,
    currentUser,
    getUser,
    isFollowing,
    toggleFollow,
    markNotificationsRead,
    push,
    switchTab,
  } = useApp();
  const insets = useSafeAreaInsets();
  const [segment, setSegment] = useState<Segment>("activity");
  const markRef = useRef(markNotificationsRead);
  markRef.current = markNotificationsRead;

  // Opening Aktivitas marks the visible notifications as read shortly after.
  useEffect(() => {
    if (segment !== "activity" || unreadNotifications === 0) return;
    const timer = setTimeout(() => markRef.current(), 1100);
    return () => clearTimeout(timer);
  }, [segment, unreadNotifications]);

  const latestTitles = useMemo(() => {
    const map = new Map<string, string>();
    for (const conversation of conversations) {
      const last = conversation.messages[conversation.messages.length - 1];
      map.set(conversation.userId, last ? (last.videoId ? "📹 Video" : last.text) : "");
    }
    return map;
  }, [conversations]);

  const openVideo = (videoId: string) => {
    const sorted = [...videos].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const index = sorted.findIndex((video) => video.id === videoId);
    if (index < 0) return;
    push({ name: "player", params: { videoIds: sorted.map((video) => video.id), startIndex: index, title: "Aktivitas" } });
  };

  const renderNotification = ({ item }: { item: NotificationItem }) => {
    const actor = getUser(item.userId);
    if (!actor) return null;
    const meta = TYPE_META[item.type] ?? TYPE_META.like;
    const video = item.videoId ? videos.find((entry) => entry.id === item.videoId) : undefined;
    const poster = posterSource(video?.poster ?? null);
    const following = isFollowing(actor.id);
    const handlePress = () => {
      if (item.type === "follow") push({ name: "user", params: { username: actor.username } });
      else if (item.videoId) openVideo(item.videoId);
      else push({ name: "user", params: { username: actor.username } });
    };
    return (
      <Pressable
        onPress={handlePress}
        style={({ pressed }) => [styles.notifRow, !item.read && styles.notifUnread, pressed && { opacity: 0.75 }]}
        accessibilityRole="button"
        accessibilityLabel={`${actor.username} ${item.text}`}
      >
        <View>
          <Pressable onPress={() => push({ name: "user", params: { username: actor.username } })} accessibilityRole="button" accessibilityLabel={`Profil ${actor.username}`}>
            <Avatar uri={actor.avatar} name={actor.name} size={46} />
          </Pressable>
          <View style={[styles.typeBadge, { backgroundColor: meta.color }]}>
            <Ionicons name={meta.icon} size={10} color={colors.white} />
          </View>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.notifText}>
            <Text style={styles.notifActor}>{actor.username}</Text> {item.text}
          </Text>
          <Text style={styles.notifTime}>{item.time}</Text>
        </View>
        {item.type === "follow" && actor.id !== currentUser.id ? (
          <Pressable
            onPress={(event) => {
              event.stopPropagation();
              toggleFollow(actor.id);
            }}
            style={[styles.followBtn, following && styles.followBtnDone]}
            accessibilityRole="button"
            accessibilityLabel={following ? `Berhenti mengikuti ${actor.username}` : `Ikuti ${actor.username}`}
          >
            <Text style={[styles.followBtnText, following && { color: colors.white }]}>{following ? "Mengikuti" : "Ikuti"}</Text>
          </Pressable>
        ) : poster ? (
          <Image source={poster} style={styles.notifThumb} contentFit="cover" />
        ) : (
          <View style={styles.notifThumbPlaceholder}>
            <Ionicons name="play" size={14} color={colors.textDim} />
          </View>
        )}
      </Pressable>
    );
  };

  const renderConversation = ({ item }: { item: (typeof conversations)[number] }) => {
    const peer = users.find((user) => user.id === item.userId);
    if (!peer) return null;
    const preview = latestTitles.get(item.userId) ?? "";
    const last = item.messages[item.messages.length - 1];
    return (
      <Pressable
        onPress={() => push({ name: "chat", params: { userId: peer.id } })}
        style={({ pressed }) => [styles.convRow, pressed && { backgroundColor: "rgba(255,255,255,0.04)" }]}
        accessibilityRole="button"
        accessibilityLabel={`Buka chat ${peer.username}`}
      >
        <View>
          <Avatar uri={peer.avatar} name={peer.name} size={52} />
          {item.unread > 0 ? <View style={styles.onlineDot} /> : null}
        </View>
        <View style={{ flex: 1 }}>
          <View style={styles.convTop}>
            <View style={{ flexDirection: "row", alignItems: "center", flex: 1 }}>
              <Text style={styles.convName} numberOfLines={1}>
                {peer.name}
              </Text>
              {peer.verified ? <Verified size={12} /> : null}
            </View>
            <Text style={styles.convTime}>{last?.time ?? ""}</Text>
          </View>
          <View style={styles.convBottom}>
            <Text style={[styles.convPreview, item.unread > 0 && { color: colors.white, fontFamily: fonts.medium }]} numberOfLines={1}>
              {last?.from === "me" ? "Kamu: " : ""}
              {preview}
            </Text>
            {item.unread > 0 ? (
              <View style={styles.unreadBadge}>
                <Text style={styles.unreadBadgeText}>{item.unread}</Text>
              </View>
            ) : null}
          </View>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.root}>
      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
        <Logo size={22} />
        <Text style={styles.pageTitle}>Kotak Masuk</Text>
        <View style={{ width: 96, alignItems: "flex-end" }}>
          {segment === "activity" && unreadNotifications > 0 ? (
            <Pressable onPress={markNotificationsRead} accessibilityRole="button" accessibilityLabel="Tandai semua dibaca" hitSlop={8}>
              <Text style={styles.markRead}>Tandai dibaca</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.segmentWrap}>
        <Pressable onPress={() => setSegment("activity")} style={styles.segmentBtn} accessibilityRole="button" accessibilityLabel="Aktivitas" accessibilityState={{ selected: segment === "activity" }}>
          <Text style={[styles.segmentText, segment === "activity" && styles.segmentTextActive]}>Aktivitas</Text>
          {unreadNotifications > 0 ? <View style={styles.segmentBadge}><Text style={styles.segmentBadgeText}>{unreadNotifications}</Text></View> : null}
          {segment === "activity" ? <View style={styles.segmentLine} /> : null}
        </Pressable>
        <Pressable onPress={() => setSegment("messages")} style={styles.segmentBtn} accessibilityRole="button" accessibilityLabel="Pesan" accessibilityState={{ selected: segment === "messages" }}>
          <Text style={[styles.segmentText, segment === "messages" && styles.segmentTextActive]}>Pesan</Text>
          {unreadMessages > 0 ? <View style={styles.segmentBadge}><Text style={styles.segmentBadgeText}>{unreadMessages}</Text></View> : null}
          {segment === "messages" ? <View style={styles.segmentLine} /> : null}
        </Pressable>
      </View>

      {segment === "activity" ? (
        <FlatList
          key="activity"
          data={notifications}
          keyExtractor={(item) => item.id}
          renderItem={renderNotification}
          contentContainerStyle={[styles.list, { paddingBottom: 104 + insets.bottom }]}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={<EmptyState icon="notifications-outline" title="Belum ada aktivitas" text="Suka, komentar, dan pengikut baru akan muncul di sini." />}
        />
      ) : (
        <FlatList
          key="messages"
          data={conversations}
          keyExtractor={(item) => item.id}
          renderItem={renderConversation}
          contentContainerStyle={[styles.list, { paddingBottom: 104 + insets.bottom }]}
          showsVerticalScrollIndicator={false}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={<EmptyState icon="chatbubble-ellipses-outline" title="Belum ada percakapan" text="Buka profil kreator dan tekan Pesan untuk mulai mengobrol." actionLabel="Temukan kreator" onAction={() => switchTab("discover")} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  topBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16, paddingBottom: 8 },
  pageTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.white },
  markRead: { fontFamily: fonts.semi, fontSize: 11.5, color: colors.red },
  segmentWrap: { flexDirection: "row", justifyContent: "center", gap: 26, paddingTop: 4, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  segmentBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingVertical: 10, paddingHorizontal: 6 },
  segmentText: { fontFamily: fonts.semi, fontSize: 15, color: colors.textFaint },
  segmentTextActive: { fontFamily: fonts.bold, color: colors.white },
  segmentBadge: { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, backgroundColor: colors.red, alignItems: "center", justifyContent: "center" },
  segmentBadgeText: { fontFamily: fonts.bold, fontSize: 10, color: colors.white, lineHeight: 12 },
  segmentLine: { position: "absolute", left: 6, right: 6, bottom: -1, height: 2.5, borderRadius: 2, backgroundColor: colors.white },
  list: { paddingHorizontal: 14, paddingTop: 6 },
  separator: { height: 1, backgroundColor: colors.lineSoft, marginLeft: 62 },
  notifRow: { flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 10, paddingHorizontal: 6, borderRadius: 10 },
  notifUnread: { backgroundColor: "rgba(254,44,85,0.07)" },
  typeBadge: { position: "absolute", right: -3, bottom: -3, width: 19, height: 19, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: colors.black },
  notifText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 18.5, color: colors.textDim },
  notifActor: { fontFamily: fonts.bold, color: colors.white },
  notifTime: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textFaint, marginTop: 3 },
  followBtn: { height: 32, paddingHorizontal: 14, borderRadius: 4, backgroundColor: colors.red, alignItems: "center", justifyContent: "center" },
  followBtnDone: { backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.line },
  followBtnText: { fontFamily: fonts.bold, fontSize: 12, color: colors.white },
  notifThumb: { width: 44, height: 58, borderRadius: 6, backgroundColor: colors.surface2 },
  notifThumbPlaceholder: { width: 44, height: 58, borderRadius: 6, backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" },
  convRow: { flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 10 },
  onlineDot: { position: "absolute", right: 1, bottom: 1, width: 12, height: 12, borderRadius: 6, backgroundColor: colors.green, borderWidth: 2, borderColor: colors.black },
  convTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 },
  convName: { fontFamily: fonts.semi, fontSize: 14, color: colors.white, flexShrink: 1 },
  convTime: { fontFamily: fonts.body, fontSize: 11, color: colors.textFaint },
  convBottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 3 },
  convPreview: { flex: 1, fontFamily: fonts.body, fontSize: 12.5, color: colors.textFaint },
  unreadBadge: { minWidth: 20, height: 20, paddingHorizontal: 6, borderRadius: 10, backgroundColor: colors.red, alignItems: "center", justifyContent: "center" },
  unreadBadgeText: { fontFamily: fonts.bold, fontSize: 10.5, color: colors.white },
});
