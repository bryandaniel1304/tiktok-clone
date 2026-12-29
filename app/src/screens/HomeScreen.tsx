import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FeedList } from "../components/FeedList";
import { EmptyState, Logo } from "../components/ui";
import { useApp } from "../lib/store";
import { colors, fonts } from "../theme";

type FeedTab = "foryou" | "following";

export function HomeScreen() {
  const { videos, following, feedEpoch, switchTab, stack } = useApp();
  const insets = useSafeAreaInsets();
  const [feedTab, setFeedTab] = useState<FeedTab>("foryou");
  const [reloadKey, setReloadKey] = useState(0);
  const epochRef = useRef(feedEpoch);

  // After publishing a video jump back to "Untuk Anda" and restart the pager at the top.
  useEffect(() => {
    if (feedEpoch !== epochRef.current) {
      epochRef.current = feedEpoch;
      setFeedTab("foryou");
      setReloadKey((value) => value + 1);
    }
  }, [feedEpoch]);

  const sorted = useMemo(() => [...videos].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [videos]);
  const followingVideos = useMemo(() => sorted.filter((video) => following.includes(video.userId)), [sorted, following]);
  const feed = feedTab === "following" ? followingVideos : sorted;
  const bottomInset = 60 + insets.bottom;

  return (
    <View style={styles.root}>
      {feed.length > 0 ? <FeedList key={`${feedTab}-${reloadKey}`} videos={feed} bottomInset={bottomInset} listenKeys={stack.length === 0} testID={`feed-${feedTab}`} /> : null}

      {feed.length === 0 ? (
        <View style={[styles.emptyWrap, { paddingTop: insets.top + 90, paddingBottom: 90 + insets.bottom }]}>
          <EmptyState
            icon="people-outline"
            title="Belum ada video di Mengikuti"
            text="Ikuti kreator yang kamu suka, lalu videonya bakal muncul di sini."
            actionLabel="Temukan kreator"
            onAction={() => switchTab("discover")}
          />
        </View>
      ) : null}

      <View style={[styles.topBar, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <View style={styles.topSide} pointerEvents="box-none">
          <Logo size={19} badge={false} />
        </View>

        <View style={[styles.tabs, { top: insets.top + 11 }]} pointerEvents="box-none">
          <Pressable
            onPress={() => setFeedTab("following")}
            style={styles.tabBtn}
            accessibilityRole="button"
            accessibilityLabel="Mengikuti"
            accessibilityState={{ selected: feedTab === "following" }}
          >
            <Text style={[styles.tabText, feedTab === "following" && styles.tabTextActive]}>Mengikuti</Text>
            {feedTab === "following" ? <View style={styles.tabLine} /> : null}
          </Pressable>
          <Pressable
            onPress={() => setFeedTab("foryou")}
            style={styles.tabBtn}
            accessibilityRole="button"
            accessibilityLabel="Untuk Anda"
            accessibilityState={{ selected: feedTab === "foryou" }}
          >
            <Text style={[styles.tabText, feedTab === "foryou" && styles.tabTextActive]}>Untuk Anda</Text>
            {feedTab === "foryou" ? <View style={styles.tabLine} /> : null}
          </Pressable>
        </View>

        <View style={styles.topSideRight} pointerEvents="box-none">
          <Pressable onPress={() => switchTab("discover")} style={styles.searchBtn} accessibilityRole="button" accessibilityLabel="Cari video">
            <Ionicons name="search" size={24} color={colors.white} />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  emptyWrap: { flex: 1, justifyContent: "center" },
  topBar: { position: "absolute", top: 0, left: 0, right: 0, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 14, paddingBottom: 8, zIndex: 20 },
  topSide: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  topSideRight: { flex: 1, alignItems: "flex-end" },
  livePill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 6, height: 19, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.16)", borderWidth: 1, borderColor: "rgba(255,255,255,0.2)" },
  liveDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.cyan },
  liveText: { fontFamily: fonts.bold, fontSize: 8, letterSpacing: 0.8, color: colors.white },
  tabs: { position: "absolute", left: 0, right: 0, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 22, zIndex: 2 },
  tabBtn: { alignItems: "center", paddingVertical: 4 },
  tabText: { fontFamily: fonts.semi, fontSize: 16, color: "rgba(255,255,255,0.62)" },
  tabTextActive: { fontFamily: fonts.bold, color: colors.white },
  tabLine: { width: 24, height: 2.5, borderRadius: 2, backgroundColor: colors.white, marginTop: 3 },
  searchBtn: { width: 38, height: 38, alignItems: "center", justifyContent: "center" },
});
