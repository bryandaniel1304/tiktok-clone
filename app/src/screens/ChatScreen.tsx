import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { posterSource } from "../assets";
import { Avatar, EmptyState, IconButton, Verified } from "../components/ui";
import { useApp } from "../lib/store";
import { formatCount } from "../lib/format";
import { colors, fonts } from "../theme";
import type { Message } from "../types";

export function ChatScreen({ userId }: { userId: string }) {
  const { users, videos, conversations, typingUserId, sendMessage, markConversationRead, push, pop } = useApp();
  const insets = useSafeAreaInsets();
  const peer = users.find((user) => user.id === userId);
  const conversation = conversations.find((conversation) => conversation.userId === userId);
  const messages = conversation?.messages ?? [];
  const unread = conversation?.unread ?? 0;
  const [text, setText] = useState("");
  const listRef = useRef<FlatList<Message>>(null);
  const typing = typingUserId === userId;

  useEffect(() => {
    if (unread > 0) markConversationRead(userId);
  }, [unread, userId, markConversationRead]);

  useEffect(() => {
    const timer = setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 70);
    return () => clearTimeout(timer);
  }, [messages.length, typing]);

  const sortedVideos = useMemo(() => [...videos].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [videos]);

  const openSharedVideo = useCallback(
    (videoId: string) => {
      const index = sortedVideos.findIndex((video) => video.id === videoId);
      if (index < 0) return;
      push({ name: "player", params: { videoIds: sortedVideos.map((video) => video.id), startIndex: index, title: "Pesan" } });
    },
    [push, sortedVideos],
  );

  const send = () => {
    const body = text.trim();
    if (!body) return;
    sendMessage(userId, body);
    setText("");
  };

  if (!peer) {
    return (
      <View style={styles.root}>
        <EmptyState icon="person-remove-outline" title="Pengguna tidak ditemukan" actionLabel="Kembali" onAction={pop} />
      </View>
    );
  }

  const renderMessage = ({ item, index }: { item: Message; index: number }) => {
    const mine = item.from === "me";
    const next = index < messages.length - 1 ? messages[index + 1] : undefined;
    const lastInGroup = !next || next.from !== item.from;
    const video = item.videoId ? videos.find((entry) => entry.id === item.videoId) : undefined;
    const creator = video ? users.find((user) => user.id === video.userId) : undefined;
    return (
      <View style={[styles.row, mine ? styles.rowMine : styles.rowTheirs, { marginTop: lastInGroup ? 10 : 3 }]}>
        {!mine ? <Avatar uri={peer.avatar} name={peer.name} size={26} /> : null}
        <View style={{ maxWidth: "78%", alignItems: mine ? "flex-end" : "flex-start", gap: 5 }}>
          {video ? (
            <Pressable onPress={() => openSharedVideo(video.id)} style={styles.videoCard} accessibilityRole="button" accessibilityLabel={`Buka video dibagikan ${video.caption.slice(0, 40)}`}>
              {posterSource(video.poster) ? (
                <Image source={posterSource(video.poster)} style={styles.videoPoster} contentFit="cover" />
              ) : (
                <LinearGradient colors={[colors.surface3, colors.surface]} style={[styles.videoPoster, { alignItems: "center", justifyContent: "center" }]}>
                  <Ionicons name="videocam-outline" size={18} color={colors.textDim} />
                </LinearGradient>
              )}
              <View style={{ flex: 1 }}>
                <Text style={styles.videoCardTitle} numberOfLines={1}>
                  Video · @{creator?.username ?? "kreator"}
                </Text>
                <Text style={styles.videoCardCaption} numberOfLines={2}>
                  {video.caption}
                </Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 }}>
                  <Ionicons name="play" size={11} color={colors.textDim} />
                  <Text style={styles.videoCardMeta}>{formatCount(video.likes)} suka · Tonton</Text>
                </View>
              </View>
            </Pressable>
          ) : null}
          {item.text ? (
            <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleTheirs, !lastInGroup && (mine ? styles.joinedMine : styles.joinedTheirs)]}>
              <Text style={[styles.bubbleText, mine && { color: colors.white }]}>{item.text}</Text>
            </View>
          ) : null}
          {lastInGroup ? <Text style={styles.time}>{item.time}</Text> : null}
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <IconButton name="chevron-back" label="Kembali" onPress={pop} />
        <Pressable onPress={() => push({ name: "user", params: { username: peer.username } })} style={styles.headerPeer} accessibilityRole="button" accessibilityLabel={`Profil ${peer.username}`}>
          <Avatar uri={peer.avatar} name={peer.name} size={36} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center" }}>
              <Text style={styles.headerName} numberOfLines={1}>
                {peer.name}
              </Text>
              {peer.verified ? <Verified size={12} /> : null}
            </View>
            <Text style={[styles.headerSub, typing && { color: colors.cyan }]} numberOfLines={1}>
              {typing ? "sedang mengetik…" : `@${peer.username}`}
            </Text>
          </View>
        </Pressable>
        <IconButton name="person-circle-outline" label="Buka profil" onPress={() => push({ name: "user", params: { username: peer.username } })} />
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item.id}
        renderItem={renderMessage}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
        ListHeaderComponent={
          <View style={styles.intro}>
            <Avatar uri={peer.avatar} name={peer.name} size={72} ring />
            <Text style={styles.introName}>{peer.name}</Text>
            <Text style={styles.introMeta}>
              @{peer.username} · {formatCount(peer.followers)} pengikut
            </Text>
            <Text style={styles.introText}>Percakapan langsung dengan @{peer.username}. Balasan demo muncul otomatis setelah kamu mengirim pesan.</Text>
          </View>
        }
        ListFooterComponent={
          typing ? (
            <View style={[styles.row, styles.rowTheirs, { marginTop: 10 }]}>
              <Avatar uri={peer.avatar} name={peer.name} size={26} />
              <View style={[styles.bubble, styles.bubbleTheirs, { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 13 }]}>
                <View style={styles.typingDot} />
                <View style={[styles.typingDot, { opacity: 0.65 }]} />
                <View style={[styles.typingDot, { opacity: 0.4 }]} />
              </View>
            </View>
          ) : undefined
        }
      />

      <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <Avatar uri={users.find((user) => user.id === "kiranaputri")?.avatar ?? null} name="Kamu" size={32} />
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Kirim pesan…"
          placeholderTextColor={colors.textFaint}
          style={styles.input}
          maxLength={500}
          selectionColor={colors.red}
          returnKeyType="send"
          onSubmitEditing={send}
        />
        <Pressable
          onPress={send}
          disabled={!text.trim()}
          style={({ pressed }) => [styles.sendBtn, (!text.trim() || pressed) && { opacity: 0.45 }]}
          accessibilityRole="button"
          accessibilityLabel="Kirim pesan"
        >
          <Ionicons name="arrow-up" size={19} color={colors.white} />
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  header: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 6, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: colors.lineSoft },
  headerPeer: { flex: 1, flexDirection: "row", alignItems: "center", gap: 9 },
  headerName: { fontFamily: fonts.semi, fontSize: 14, color: colors.white, flexShrink: 1 },
  headerSub: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textFaint, marginTop: 1 },
  list: { paddingHorizontal: 12, paddingBottom: 16, flexGrow: 1 },
  intro: { alignItems: "center", paddingTop: 22, paddingBottom: 16, gap: 4 },
  introName: { fontFamily: fonts.bold, fontSize: 17, color: colors.white, marginTop: 6 },
  introMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.textFaint },
  introText: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18, color: colors.textDim, textAlign: "center", maxWidth: 270, marginTop: 7 },
  row: { flexDirection: "row", alignItems: "flex-end", gap: 7 },
  rowMine: { justifyContent: "flex-end" },
  rowTheirs: { justifyContent: "flex-start" },
  bubble: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18 },
  bubbleMine: { backgroundColor: "#2F7CF6", borderBottomRightRadius: 5 },
  bubbleTheirs: { backgroundColor: "#2A2A33", borderBottomLeftRadius: 5 },
  joinedMine: { borderBottomRightRadius: 18, borderTopRightRadius: 5 },
  joinedTheirs: { borderBottomLeftRadius: 18, borderTopLeftRadius: 5 },
  bubbleText: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.white },
  time: { fontFamily: fonts.body, fontSize: 9.5, color: colors.textFaint, marginHorizontal: 4 },
  typingDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.textDim },
  videoCard: { flexDirection: "row", gap: 9, width: 232, padding: 8, borderRadius: 10, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  videoPoster: { width: 46, height: 66, borderRadius: 6 },
  videoCardTitle: { fontFamily: fonts.bold, fontSize: 11.5, color: colors.white },
  videoCardCaption: { fontFamily: fonts.body, fontSize: 11.5, lineHeight: 15, color: colors.textDim, marginTop: 2 },
  videoCardMeta: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.textFaint },
  composer: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 12, paddingTop: 9, borderTopWidth: 1, borderTopColor: colors.lineSoft, backgroundColor: colors.black },
  input: { flex: 1, height: 42, borderRadius: 21, paddingHorizontal: 15, backgroundColor: colors.surface, fontFamily: fonts.body, fontSize: 13.5, color: colors.white, borderWidth: 1, borderColor: colors.line },
  sendBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.red, alignItems: "center", justifyContent: "center" },
});
