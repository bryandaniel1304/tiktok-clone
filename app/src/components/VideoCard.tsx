import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { VideoView, useVideoPlayer } from "expo-video";
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Easing,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { posterSource, videoSource } from "../assets";
import { useApp } from "../lib/store";
import { formatCount } from "../lib/format";
import { colors, fonts } from "../theme";
import type { Comment, Video } from "../types";
import { Avatar, Verified } from "./ui";

const SHEET_ANIM = Platform.OS === "web" ? "none" : "slide";

/* -------------------------------------------------------------------------- */
/* Comments sheet                                                             */
/* -------------------------------------------------------------------------- */

function CommentsSheet({ video, onClose }: { video: Video; onClose: () => void }) {
  const { currentUser, getComments, commentCount, commentLikeCount, isCommentLiked, toggleCommentLike, addComment, getUserByUsername, push, switchTab } = useApp();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState("");
  const listRef = useRef<FlatList<Comment>>(null);
  const comments = getComments(video.id);
  const creator = getUserByUsername(video.userId);

  const submit = () => {
    const body = text.trim();
    if (!body) return;
    addComment(video.id, body);
    setText("");
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  };

  return (
    <Modal visible transparent animationType={SHEET_ANIM} onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView style={styles.modalRoot} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Tutup panel komentar" />
        <View testID="comments-sheet" style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 8) }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>{commentCount(video.id)} komentar</Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Tutup komentar" hitSlop={10} style={styles.sheetClose}>
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
          </View>

          <FlatList
            ref={listRef}
            data={comments}
            keyExtractor={(item) => item.id}
            style={{ flexGrow: 0 }}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 12 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.noComments}>
                <Ionicons name="chatbubble-ellipses-outline" size={30} color={colors.textFaint} />
                <Text style={styles.noCommentsTitle}>Belum ada komentar</Text>
                <Text style={styles.noCommentsText}>Jadilah yang pertama berkomentar.</Text>
              </View>
            }
            renderItem={({ item }) => {
              const author = getUserByUsername(item.userId);
              if (!author) return null;
              const liked = isCommentLiked(item.id);
              return (
                <View style={styles.commentRow}>
                  <Pressable
                    onPress={() => {
                      onClose();
                      if (author.id === currentUser.id) switchTab("profile");
                      else push({ name: "user", params: { username: author.username } });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Profil ${author.username}`}
                  >
                    <Avatar uri={author.avatar} name={author.name} size={36} />
                  </Pressable>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <Text style={styles.commentUser}>{author.username}</Text>
                      {author.verified ? <Verified size={11} /> : null}
                    </View>
                    <Text style={styles.commentText}>{item.text}</Text>
                    <Text style={styles.commentMeta}>
                      {item.time} · Balas
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => toggleCommentLike(item.id)}
                    style={styles.commentLike}
                    accessibilityRole="button"
                    accessibilityLabel={liked ? "Batalkan suka komentar" : "Suka komentar"}
                    accessibilityState={{ selected: liked }}
                    hitSlop={8}
                  >
                    <Ionicons name={liked ? "heart" : "heart-outline"} size={15} color={liked ? colors.red : colors.textFaint} />
                    <Text style={[styles.commentLikeText, liked && { color: colors.red }]}>{formatCount(commentLikeCount(item))}</Text>
                  </Pressable>
                </View>
              );
            }}
          />

          <View style={styles.composer}>
            <Avatar uri={currentUser.avatar} name={currentUser.name} size={34} />
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Tambahkan komentar..."
              placeholderTextColor={colors.textFaint}
              style={styles.composerInput}
              maxLength={300}
              selectionColor={colors.red}
              returnKeyType="send"
              onSubmitEditing={submit}
            />
            <Pressable
              onPress={submit}
              disabled={!text.trim()}
              style={({ pressed }) => [styles.composerSend, (!text.trim() || pressed) && { opacity: 0.45 }]}
              accessibilityRole="button"
              accessibilityLabel="Kirim komentar"
            >
              <Ionicons name="arrow-up" size={18} color={colors.white} />
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Share sheet                                                                */
/* -------------------------------------------------------------------------- */

function ShareSheet({ video, onClose }: { video: Video; onClose: () => void }) {
  const { users, currentUser, conversations, sendMessage, showToast, push, pop } = useApp();
  const insets = useSafeAreaInsets();
  const creator = users.find((user) => user.id === video.userId);
  const link = `https://tiktokclone.demo/v/${video.id}`;

  const copyLink = async () => {
    try {
      await Clipboard.setStringAsync(link);
      showToast("Tautan disalin ke papan klip");
    } catch {
      showToast("Tidak dapat menyalin tautan");
    }
    onClose();
  };

  const nativeShare = async () => {
    try {
      await Share.share({ message: `Tonton video @${creator?.username ?? "kreator"} di TikTok Clone: ${link}` });
    } catch {
      try {
        await Clipboard.setStringAsync(link);
        showToast("Tautan disalin ke papan klip");
      } catch {
        showToast("Berbagi tidak tersedia di perangkat ini");
      }
    }
    onClose();
  };

  const sendTo = (userId: string) => {
    const target = users.find((user) => user.id === userId);
    sendMessage(userId, "", video.id);
    showToast(`Video dikirim ke @${target?.username ?? "teman"}`);
    onClose();
  };

  const friendIds = useMemo(() => {
    const ordered = conversations.map((conversation) => conversation.userId);
    for (const user of users) {
      if (user.id !== currentUser.id && !ordered.includes(user.id)) ordered.push(user.id);
    }
    return ordered.slice(0, 6);
  }, [conversations, currentUser.id, users]);

  void push;
  void pop;

  return (
    <Modal visible transparent animationType={SHEET_ANIM} onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.modalRoot}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Tutup panel bagikan" />
        <View testID="share-sheet" style={[styles.shareSheet, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHead}>
            <Text style={styles.sheetTitle}>Bagikan ke</Text>
            <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Tutup bagikan" hitSlop={10} style={styles.sheetClose}>
              <Ionicons name="close" size={22} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.shareActions}>
            <Pressable onPress={() => void copyLink()} style={styles.shareAction} accessibilityRole="button" accessibilityLabel="Salin tautan">
              <View style={styles.shareCircle}>
                <Ionicons name="link-outline" size={24} color={colors.text} />
              </View>
              <Text style={styles.shareActionLabel}>Salin tautan</Text>
            </Pressable>
            <Pressable onPress={() => void nativeShare()} style={styles.shareAction} accessibilityRole="button" accessibilityLabel="Bagikan lainnya">
              <View style={styles.shareCircle}>
                <Ionicons name="share-social-outline" size={24} color={colors.text} />
              </View>
              <Text style={styles.shareActionLabel}>Bagikan lainnya</Text>
            </Pressable>
            <Pressable onPress={() => void copyLink()} style={styles.shareAction} accessibilityRole="button" accessibilityLabel="Sematkan tautan video">
              <View style={styles.shareCircle}>
                <Ionicons name="code-slash-outline" size={24} color={colors.text} />
              </View>
              <Text style={styles.shareActionLabel}>Tautan video</Text>
            </Pressable>
          </View>

          <Text style={styles.shareSub}>Kirim ke teman</Text>
          <FlatList
            data={friendIds}
            keyExtractor={(id) => id}
            style={{ maxHeight: 240 }}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }}
            renderItem={({ item }) => {
              const friend = users.find((user) => user.id === item);
              if (!friend) return null;
              return (
                <Pressable
                  onPress={() => sendTo(friend.id)}
                  style={styles.friendRow}
                  accessibilityRole="button"
                  accessibilityLabel={`Kirim ke teman ${friend.username}`}
                >
                  <Avatar uri={friend.avatar} name={friend.name} size={42} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center" }}>
                      <Text style={styles.friendName}>{friend.name}</Text>
                      {friend.verified ? <Verified size={12} /> : null}
                    </View>
                    <Text style={styles.friendHandle}>@{friend.username}</Text>
                  </View>
                  <View style={styles.sendPill}>
                    <Ionicons name="paper-plane" size={15} color={colors.white} />
                  </View>
                </Pressable>
              );
            }}
          />
        </View>
      </View>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* Video card                                                                 */
/* -------------------------------------------------------------------------- */

export function VideoCard({
  video,
  active,
  pageHeight,
  topInset,
  bottomInset,
}: {
  video: Video;
  active: boolean;
  pageHeight: number;
  topInset: number;
  bottomInset: number;
}) {
  const {
    currentUser,
    getUser,
    getUserByUsername,
    getSound,
    likeCount,
    saveCount,
    commentCount,
    isLiked,
    isSaved,
    isFollowing,
    toggleLike,
    toggleSave,
    toggleFollow,
    push,
    switchTab,
  } = useApp();
  const creator = getUser(video.userId);
  const sound = getSound(video.soundId);

  const source = useMemo(() => videoSource(video), [video]);
  const player = useVideoPlayer(source, (instance) => {
    instance.loop = true;
    instance.muted = true;
  });

  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [burstVisible, setBurstVisible] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const lastTap = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const burstScale = useRef(new Animated.Value(0.3)).current;
  const burstOpacity = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const native = Platform.OS !== "web";

  // Play only the card that is currently filling the screen.
  useEffect(() => {
    try {
      if (active) {
        player.muted = muted;
        if (!paused) {
          player.play();
        } else {
          player.pause();
        }
      } else {
        player.pause();
        player.currentTime = 0;
        setPaused(false);
      }
    } catch {
      /* player might still be loading on native — the next effect run retries */
    }
  }, [active, paused, muted, player]);

  useEffect(() => {
    if (!active || paused) {
      spin.stopAnimation();
      return;
    }
    spin.setValue(0);
    const loop = Animated.loop(Animated.timing(spin, { toValue: 1, duration: 5200, easing: Easing.linear, useNativeDriver: native }));
    loop.start();
    return () => loop.stop();
  }, [active, paused, spin, native]);

  useLayoutEffect(
    () => () => {
      if (tapTimer.current) clearTimeout(tapTimer.current);
      try {
        player.pause();
      } catch {
        /* player already released */
      }
    },
    [player],
  );

  const triggerBurst = useCallback(() => {
    setBurstVisible(true);
    burstScale.setValue(0.35);
    burstOpacity.setValue(1);
    Animated.parallel([
      Animated.spring(burstScale, { toValue: 1, friction: 5, tension: 120, useNativeDriver: native }),
      Animated.sequence([Animated.delay(360), Animated.timing(burstOpacity, { toValue: 0, duration: 260, useNativeDriver: native })]),
    ]).start(() => setBurstVisible(false));
  }, [burstOpacity, burstScale, native]);

  const handleTap = useCallback(() => {
    const now = Date.now();
    if (now - lastTap.current < 320) {
      if (tapTimer.current) {
        clearTimeout(tapTimer.current);
        tapTimer.current = null;
      }
      lastTap.current = 0;
      if (!isLiked(video.id)) toggleLike(video.id);
      triggerBurst();
      return;
    }
    lastTap.current = now;
    if (tapTimer.current) clearTimeout(tapTimer.current);
    tapTimer.current = setTimeout(() => {
      setPaused((value) => !value);
      tapTimer.current = null;
    }, 270);
  }, [isLiked, toggleLike, triggerBurst, video.id]);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    try {
      player.muted = next;
      if (active && !paused) player.play();
    } catch {
      /* ignore */
    }
  };

  const openCreator = () => {
    if (!creator) return;
    if (creator.id === currentUser.id) switchTab("profile");
    else push({ name: "user", params: { username: creator.username } });
  };

  const share = async () => {
    setShareOpen(true);
  };

  if (!creator) return <View style={{ height: pageHeight, backgroundColor: colors.black }} />;

  const liked = isLiked(video.id);
  const saved = isSaved(video.id);
  const following = isFollowing(creator.id);
  const isSelf = creator.id === currentUser.id;
  const poster = posterSource(video.poster);
  const discImage = poster ?? undefined;
  const bottomPad = bottomInset + 12;

  return (
    <View testID={`video-card-${video.id}`} style={[styles.card, { height: pageHeight }]}>
      {poster ? <Image source={poster} style={StyleSheet.absoluteFill} contentFit="cover" /> : <View style={[StyleSheet.absoluteFill, { backgroundColor: "#0D0D12" }]} />}
      <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="cover" nativeControls={false} />
      <LinearGradient colors={["rgba(0,0,0,0.55)", "rgba(0,0,0,0)"]} style={styles.topShade} pointerEvents="none" />
      <LinearGradient colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.35)", "rgba(0,0,0,0.86)"]} style={styles.bottomShade} pointerEvents="none" />

      <Pressable style={StyleSheet.absoluteFill} onPress={handleTap} accessibilityRole="button" accessibilityLabel={`Video oleh ${creator.username}. Ketuk dua kali untuk menyukai.`} />

      {paused && !burstVisible ? (
        <View pointerEvents="none" style={styles.playOverlay}>
          <View style={styles.playCircle}>
            <Ionicons name="play" size={42} color="rgba(255,255,255,0.92)" />
          </View>
        </View>
      ) : null}

      {burstVisible ? (
        <Animated.View pointerEvents="none" style={[styles.burst, { opacity: burstOpacity, transform: [{ scale: burstScale }, { rotate: "-12deg" }] }]}>
          <Ionicons name="heart" size={112} color={colors.white} />
        </Animated.View>
      ) : null}

      <Pressable
        onPress={toggleMute}
        style={[styles.muteBtn, { top: topInset + 56 }]}
        accessibilityRole="button"
        accessibilityLabel={muted ? "Nyalakan suara" : "Matikan suara"}
        hitSlop={8}
      >
        <Ionicons name={muted ? "volume-mute" : "volume-high"} size={17} color={colors.white} />
      </Pressable>

      {/* Right action rail */}
      <View style={[styles.rail, { bottom: bottomPad + 10 }]} pointerEvents="box-none">
        <View style={styles.avatarWrap}>
          <Pressable onPress={openCreator} accessibilityRole="button" accessibilityLabel={`Profil ${creator.username}`} testID={`creator-avatar-${video.id}`}>
            <Avatar uri={creator.avatar} name={creator.name} size={48} style={styles.railAvatar} />
          </Pressable>
          {!isSelf ? (
            <Pressable
              onPress={() => toggleFollow(creator.id)}
              style={[styles.followBadge, following && styles.followBadgeDone]}
              accessibilityRole="button"
              accessibilityLabel={following ? `Berhenti mengikuti ${creator.username}` : `Ikuti ${creator.username}`}
              hitSlop={8}
            >
              <Ionicons name={following ? "checkmark" : "add"} size={13} color={colors.white} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.railItem}>
          <Pressable
            onPress={() => toggleLike(video.id)}
            style={styles.railBtn}
            accessibilityRole="button"
            accessibilityLabel={liked ? "Batalkan suka" : "Suka"}
            accessibilityState={{ selected: liked }}
            testID={`like-${video.id}`}
            hitSlop={4}
          >
            <Ionicons name={liked ? "heart" : "heart-outline"} size={33} color={liked ? colors.red : colors.white} />
          </Pressable>
          <Text style={styles.railCount}>{formatCount(likeCount(video))}</Text>
        </View>

        <View style={styles.railItem}>
          <Pressable onPress={() => setCommentsOpen(true)} style={styles.railBtn} accessibilityRole="button" accessibilityLabel="Komentar" testID={`comment-${video.id}`} hitSlop={4}>
            <Ionicons name="chatbubble-ellipses" size={30} color={colors.white} />
          </Pressable>
          <Text style={styles.railCount}>{formatCount(commentCount(video.id))}</Text>
        </View>

        <View style={styles.railItem}>
          <Pressable
            onPress={() => toggleSave(video)}
            style={styles.railBtn}
            accessibilityRole="button"
            accessibilityLabel={saved ? "Hapus dari Favorit" : "Simpan"}
            accessibilityState={{ selected: saved }}
            testID={`save-${video.id}`}
            hitSlop={4}
          >
            <Ionicons name={saved ? "bookmark" : "bookmark-outline"} size={30} color={saved ? colors.gold : colors.white} />
          </Pressable>
          <Text style={styles.railCount}>{formatCount(saveCount(video))}</Text>
        </View>

        <View style={styles.railItem}>
          <Pressable onPress={() => void share()} style={styles.railBtn} accessibilityRole="button" accessibilityLabel="Bagikan" testID={`share-${video.id}`} hitSlop={4}>
            <Ionicons name="arrow-redo" size={31} color={colors.white} />
          </Pressable>
          <Text style={styles.railCount}>{formatCount(video.shares)}</Text>
        </View>

        <Animated.View style={[styles.disc, { transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }] }]}>
          {discImage ? (
            <Image source={discImage} style={styles.discImage} contentFit="cover" />
          ) : (
            <Avatar uri={creator.avatar} name={creator.name} size={38} />
          )}
        </Animated.View>
      </View>

      {/* Bottom metadata */}
      <View style={[styles.meta, { bottom: bottomPad }]} pointerEvents="box-none">
        <Pressable onPress={openCreator} accessibilityRole="button" accessibilityLabel={`Buka profil ${creator.username}`} style={styles.userRow}>
          <Text style={styles.username}>@{creator.username}</Text>
          {creator.verified ? <Verified size={14} /> : null}
        </Pressable>
        <Text style={styles.caption} numberOfLines={expanded ? undefined : 2}>
          {video.caption}
        </Text>
        {video.hashtags.length ? (
          <Text style={styles.hashtags} numberOfLines={2}>
            {video.hashtags.join(" ")}
          </Text>
        ) : null}
        <View style={styles.soundRow}>
          <Ionicons name="musical-notes" size={14} color={colors.white} />
          <Text style={styles.soundText} numberOfLines={1}>
            {sound ? `${sound.title} — ${sound.artist}` : `Suara asli — @${creator.username}`}
          </Text>
        </View>
        {video.location ? (
          <View style={styles.locationRow}>
            <Ionicons name="location-outline" size={12} color={colors.textDim} />
            <Text style={styles.locationText} numberOfLines={1}>
              {video.location}
            </Text>
          </View>
        ) : null}
        {video.caption.length > 78 ? (
          <Pressable onPress={() => setExpanded((value) => !value)} hitSlop={6} accessibilityRole="button" accessibilityLabel={expanded ? "Sembunyikan caption" : "Selengkapnya"}>
            <Text style={styles.more}>{expanded ? "sembunyikan" : "selengkapnya"}</Text>
          </Pressable>
        ) : null}
      </View>

      {commentsOpen ? <CommentsSheet video={video} onClose={() => setCommentsOpen(false)} /> : null}
      {shareOpen ? <ShareSheet video={video} onClose={() => setShareOpen(false)} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: "100%", backgroundColor: colors.black, overflow: "hidden" },
  topShade: { position: "absolute", top: 0, left: 0, right: 0, height: 150 },
  bottomShade: { position: "absolute", left: 0, right: 0, bottom: 0, height: 360 },
  playOverlay: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  playCircle: { width: 86, height: 86, borderRadius: 43, backgroundColor: "rgba(0,0,0,0.36)", alignItems: "center", justifyContent: "center" },
  burst: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  muteBtn: { position: "absolute", right: 12, width: 32, height: 32, borderRadius: 16, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center" },
  rail: { position: "absolute", right: 8, width: 62, alignItems: "center", gap: 15 },
  avatarWrap: { alignItems: "center", marginBottom: 4 },
  railAvatar: { borderWidth: 2, borderColor: colors.white, borderRadius: 27, overflow: "hidden" },
  followBadge: { position: "absolute", bottom: -8, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.red, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: colors.black },
  followBadgeDone: { backgroundColor: colors.surface3 },
  railItem: { alignItems: "center", gap: 3 },
  railBtn: { width: 46, height: 42, alignItems: "center", justifyContent: "center" },
  railCount: { fontFamily: fonts.semi, fontSize: 11.5, color: colors.white, textShadowColor: "rgba(0,0,0,0.6)", textShadowRadius: 4, textShadowOffset: { width: 0, height: 1 } },
  disc: { width: 44, height: 44, borderRadius: 22, overflow: "hidden", backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center", borderWidth: 6, borderColor: "#17171F", marginTop: 2 },
  discImage: { width: 32, height: 32, borderRadius: 16 },
  meta: { position: "absolute", left: 14, right: 82, gap: 6 },
  userRow: { flexDirection: "row", alignItems: "center" },
  username: { fontFamily: fonts.bold, fontSize: 16, color: colors.white, textShadowColor: "rgba(0,0,0,0.55)", textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  caption: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: colors.white, textShadowColor: "rgba(0,0,0,0.5)", textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  hashtags: { fontFamily: fonts.bold, fontSize: 13.5, lineHeight: 19, color: colors.white },
  soundRow: { flexDirection: "row", alignItems: "center", gap: 6, maxWidth: "100%" },
  soundText: { flexShrink: 1, fontFamily: fonts.medium, fontSize: 12, color: colors.white },
  locationRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  locationText: { fontFamily: fonts.medium, fontSize: 11, color: colors.textDim, flexShrink: 1 },
  more: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.textDim, marginTop: 1 },

  modalRoot: { flex: 1, justifyContent: "flex-end" },
  backdrop: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.56)" },
  sheet: { backgroundColor: "#17171D", borderTopLeftRadius: 16, borderTopRightRadius: 16, maxHeight: "76%", minHeight: 380, paddingTop: 8, borderTopWidth: 1, borderColor: colors.line },
  sheetHandle: { alignSelf: "center", width: 38, height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.26)", marginBottom: 6 },
  sheetHead: { height: 42, alignItems: "center", justifyContent: "center", paddingHorizontal: 16 },
  sheetTitle: { fontFamily: fonts.semi, fontSize: 14, color: colors.text },
  sheetClose: { position: "absolute", right: 10, width: 38, height: 38, alignItems: "center", justifyContent: "center" },
  noComments: { alignItems: "center", gap: 6, paddingVertical: 46 },
  noCommentsTitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.text, marginTop: 4 },
  noCommentsText: { fontFamily: fonts.body, fontSize: 13, color: colors.textFaint },
  commentRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 9 },
  commentUser: { fontFamily: fonts.semi, fontSize: 12.5, color: colors.textDim },
  commentText: { fontFamily: fonts.body, fontSize: 13.5, lineHeight: 19, color: colors.text, marginTop: 2 },
  commentMeta: { fontFamily: fonts.body, fontSize: 11.5, color: colors.textFaint, marginTop: 4 },
  commentLike: { alignItems: "center", width: 34, paddingTop: 2, gap: 2 },
  commentLikeText: { fontFamily: fonts.medium, fontSize: 10.5, color: colors.textFaint },
  composer: { flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 14, paddingTop: 10, paddingBottom: 10, borderTopWidth: 1, borderTopColor: colors.lineSoft },
  composerInput: { flex: 1, height: 42, borderRadius: 21, paddingHorizontal: 15, backgroundColor: "rgba(255,255,255,0.07)", fontFamily: fonts.body, fontSize: 13.5, color: colors.text },
  composerSend: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.red, alignItems: "center", justifyContent: "center" },

  shareSheet: { backgroundColor: "#17171D", borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingTop: 8, borderTopWidth: 1, borderColor: colors.line },
  shareActions: { flexDirection: "row", justifyContent: "space-around", paddingHorizontal: 20, paddingTop: 8, paddingBottom: 14 },
  shareAction: { alignItems: "center", gap: 7, width: 92 },
  shareCircle: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.surface2, alignItems: "center", justifyContent: "center" },
  shareActionLabel: { fontFamily: fonts.medium, fontSize: 11.5, color: colors.textDim, textAlign: "center" },
  shareSub: { fontFamily: fonts.bold, fontSize: 12.5, color: colors.textDim, paddingHorizontal: 18, paddingTop: 6, paddingBottom: 6 },
  friendRow: { flexDirection: "row", alignItems: "center", gap: 11, paddingVertical: 8 },
  friendName: { fontFamily: fonts.semi, fontSize: 13.5, color: colors.text },
  friendHandle: { fontFamily: fonts.body, fontSize: 12, color: colors.textFaint, marginTop: 1 },
  sendPill: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.red, alignItems: "center", justifyContent: "center" },
});
