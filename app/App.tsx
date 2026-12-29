import {
  BricolageGrotesque_600SemiBold,
  BricolageGrotesque_700Bold,
  BricolageGrotesque_800ExtraBold,
} from "@expo-google-fonts/bricolage-grotesque";
import { DMSans_400Regular, DMSans_500Medium, DMSans_600SemiBold, DMSans_700Bold } from "@expo-google-fonts/dm-sans";
import { Ionicons } from "@expo/vector-icons";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, useSafeAreaInsets } from "react-native-safe-area-context";
import { Avatar, Logo } from "./src/components/ui";
import { AppProvider, useApp, type StackEntry, type TabName } from "./src/lib/store";
import { ChatScreen } from "./src/screens/ChatScreen";
import { CreateScreen } from "./src/screens/CreateScreen";
import { DiscoverScreen } from "./src/screens/DiscoverScreen";
import { EditProfileScreen } from "./src/screens/EditProfileScreen";
import { FollowListScreen } from "./src/screens/FollowListScreen";
import { HomeScreen } from "./src/screens/HomeScreen";
import { InboxScreen } from "./src/screens/InboxScreen";
import { PlayerScreen } from "./src/screens/PlayerScreen";
import { ProfileScreen } from "./src/screens/ProfileScreen";
import { colors, fonts } from "./src/theme";

// expo-video's web player calls HTMLVideoElement.play() internally without catching the
// AbortError that browsers throw when a clip is paused/unmounted mid-start. It is harmless
// (the video was simply removed or paused) — swallow only that specific rejection.
if (Platform.OS === "web" && typeof window !== "undefined") {
  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason as { message?: string; name?: string } | string | undefined;
    const message = typeof reason === "string" ? reason : reason?.message ?? "";
    if (message.includes("play() request was interrupted")) event.preventDefault();
  });
}

function Toast() {
  const { toast, stack } = useApp();
  const insets = useSafeAreaInsets();
  if (!toast) return null;
  return (
    <View pointerEvents="none" style={[styles.toastWrap, { bottom: insets.bottom + (stack.length ? 30 : 86) }]}>
      <View style={styles.toast}>
        <View style={styles.toastDot} />
        <Text style={styles.toastText}>{toast.text}</Text>
      </View>
    </View>
  );
}

function TikTokPlus() {
  return (
    <View style={styles.plusWrap}>
      <View style={[styles.plusLayer, { backgroundColor: colors.cyan, left: -3 }]} />
      <View style={[styles.plusLayer, { backgroundColor: colors.red, left: 3 }]} />
      <View style={styles.plusFront}>
        <Ionicons name="add" size={26} color={colors.black} />
      </View>
    </View>
  );
}

function Dock() {
  const { tab, switchTab, push, unreadNotifications, unreadMessages, currentUser } = useApp();
  const insets = useSafeAreaInsets();
  const badge = unreadNotifications + unreadMessages;

  const TabItem = ({ name, label, icon, activeIcon }: { name: TabName; label: string; icon: keyof typeof Ionicons.glyphMap; activeIcon: keyof typeof Ionicons.glyphMap }) => {
    const active = tab === name;
    if (name === "profile") {
      return (
        <Pressable onPress={() => switchTab("profile")} style={styles.dockItem} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: active }}>
          <View style={[styles.dockIconWrap, active && styles.dockActiveBg]}>
            <Avatar uri={currentUser.avatar} name={currentUser.name} size={24} />
          </View>
          <Text style={[styles.dockLabel, active && styles.dockLabelActive]}>{label}</Text>
        </Pressable>
      );
    }
    return (
      <Pressable onPress={() => switchTab(name)} style={styles.dockItem} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: active }}>
        <View style={[styles.dockIconWrap, active && styles.dockActiveBg]}>
          <Ionicons name={active ? activeIcon : icon} size={23} color={active ? colors.white : "rgba(255,255,255,0.62)"} />
          {name === "inbox" && badge > 0 ? (
            <View style={styles.dockBadge}>
              <Text style={styles.dockBadgeText}>{badge > 99 ? "99+" : badge}</Text>
            </View>
          ) : null}
        </View>
        <Text style={[styles.dockLabel, active && styles.dockLabelActive]}>{label}</Text>
      </Pressable>
    );
  };

  return (
    <View style={[styles.dock, { paddingBottom: Math.max(insets.bottom, 6) }]}>
      <TabItem name="home" label="Beranda" icon="home-outline" activeIcon="home" />
      <TabItem name="discover" label="Temukan" icon="compass-outline" activeIcon="compass" />
      <Pressable onPress={() => push({ name: "create" })} style={styles.dockCreate} accessibilityRole="button" accessibilityLabel="Buat video">
        <TikTokPlus />
      </Pressable>
      <TabItem name="inbox" label="Kotak Masuk" icon="chatbubble-ellipses-outline" activeIcon="chatbubble-ellipses" />
      <TabItem name="profile" label="Profil" icon="person-outline" activeIcon="person" />
    </View>
  );
}

function StackScreen({ entry }: { entry: StackEntry }) {
  switch (entry.name) {
    case "player":
      return <PlayerScreen videoIds={entry.params.videoIds} startIndex={entry.params.startIndex} title={entry.params.title} />;
    case "user":
      return <ProfileScreen username={entry.params.username} />;
    case "chat":
      return <ChatScreen userId={entry.params.userId} />;
    case "editProfile":
      return <EditProfileScreen />;
    case "followList":
      return <FollowListScreen username={entry.params.username} kind={entry.params.kind} />;
    case "create":
      return <CreateScreen />;
    default:
      return null;
  }
}

function Shell() {
  const { tab, stack, currentUser } = useApp();
  const top = stack.length ? stack[stack.length - 1] : null;
  return (
    <View style={styles.shell}>
      <View style={styles.tabs}>
        {tab === "home" ? <HomeScreen /> : tab === "discover" ? <DiscoverScreen /> : tab === "inbox" ? <InboxScreen /> : <ProfileScreen username={currentUser.username} />}
        {top ? (
          <View key={top.key} style={styles.stackPane}>
            <StackScreen entry={top} />
          </View>
        ) : null}
      </View>
      {!top ? <Dock /> : null}
    </View>
  );
}

function Root() {
  const frameStyle = Platform.OS === "web" ? styles.webFrame : styles.nativeFrame;
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <View style={styles.viewport}>
        <View style={frameStyle}>
          <AppProvider>
            <Shell />
            <Toast />
          </AppProvider>
        </View>
      </View>
    </SafeAreaProvider>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    BricolageGrotesque_600SemiBold,
    BricolageGrotesque_700Bold,
    BricolageGrotesque_800ExtraBold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
  });

  if (!fontsLoaded && !fontError) {
    return (
      <View style={styles.boot}>
        <Logo size={30} />
        <ActivityIndicator color={colors.red} style={{ marginTop: 16 }} />
      </View>
    );
  }
  return <Root />;
}

const styles = StyleSheet.create({
  viewport: { flex: 1, backgroundColor: "#000000", alignItems: "center" },
  webFrame: { flex: 1, width: "100%", maxWidth: 480, backgroundColor: colors.black, overflow: "hidden" },
  nativeFrame: { flex: 1, backgroundColor: colors.black },
  shell: { flex: 1, backgroundColor: colors.black },
  tabs: { flex: 1 },
  stackPane: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.black, zIndex: 20 },
  boot: { flex: 1, backgroundColor: colors.black, alignItems: "center", justifyContent: "center" },
  dock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-around",
    paddingTop: 6,
    paddingHorizontal: 4,
    backgroundColor: "rgba(5,5,7,0.96)",
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  dockItem: { flex: 1, alignItems: "center", gap: 2, paddingVertical: 2 },
  dockIconWrap: { width: 46, height: 30, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  dockActiveBg: { backgroundColor: "rgba(255,255,255,0.1)" },
  dockLabel: { fontFamily: fonts.medium, fontSize: 9.5, color: "rgba(255,255,255,0.56)" },
  dockLabelActive: { color: colors.white, fontFamily: fonts.bold },
  dockBadge: { position: "absolute", top: -4, right: 2, minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.red, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: colors.black },
  dockBadgeText: { fontFamily: fonts.bold, fontSize: 9, lineHeight: 11, color: colors.white },
  dockCreate: { width: 54, alignItems: "center", justifyContent: "center", paddingBottom: 2 },
  plusWrap: { width: 46, height: 32, alignItems: "center", justifyContent: "center" },
  plusLayer: { position: "absolute", width: 38, height: 29, borderRadius: 7 },
  plusFront: { width: 38, height: 29, borderRadius: 7, backgroundColor: colors.white, alignItems: "center", justifyContent: "center" },
  toastWrap: { position: "absolute", left: 0, right: 0, alignItems: "center", paddingHorizontal: 20, zIndex: 60 },
  toast: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 15, paddingVertical: 10, borderRadius: 8, backgroundColor: "rgba(30,30,38,0.97)", borderWidth: 1, borderColor: colors.line, maxWidth: 420 },
  toastDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.cyan },
  toastText: { flexShrink: 1, fontFamily: fonts.medium, fontSize: 12.5, lineHeight: 17, color: colors.white },
});
