import { Ionicons } from "@expo/vector-icons";
import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FeedList } from "../components/FeedList";
import { EmptyState } from "../components/ui";
import { useApp } from "../lib/store";
import { colors, fonts } from "../theme";

export function PlayerScreen({ videoIds, startIndex, title }: { videoIds: string[]; startIndex: number; title?: string }) {
  const { videos, pop } = useApp();
  const insets = useSafeAreaInsets();
  const list = useMemo(() => {
    const map = new Map(videos.map((video) => [video.id, video]));
    return videoIds.map((id) => map.get(id)).filter((video): video is NonNullable<typeof video> => Boolean(video));
  }, [videoIds, videos]);
  const safeStart = Math.max(0, Math.min(startIndex, list.length - 1));

  return (
    <View style={styles.root}>
      {list.length ? (
        <FeedList key={`${videoIds.join(",")}-${safeStart}`} videos={list} initialIndex={safeStart} bottomInset={insets.bottom + 22} listenKeys testID="player-feed" />
      ) : (
        <EmptyState icon="videocam-off-outline" title="Video tidak tersedia" text="Video ini mungkin sudah dihapus." actionLabel="Kembali" onAction={pop} />
      )}

      <View style={[styles.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <Pressable onPress={pop} style={styles.backBtn} accessibilityRole="button" accessibilityLabel="Kembali" hitSlop={8}>
          <Ionicons name="chevron-back" size={26} color={colors.white} />
        </Pressable>
        <Text style={styles.title} numberOfLines={1}>
          {title ?? (list.length > 1 ? "Video" : "Video")}
        </Text>
        <View style={{ width: 40 }} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  top: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 8, paddingBottom: 8 },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  title: { flex: 1, textAlign: "center", fontFamily: fonts.bold, fontSize: 16, color: colors.white, textShadowColor: "rgba(0,0,0,0.5)", textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
});
