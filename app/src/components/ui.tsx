import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import React from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { AVATARS } from "../assets";
import { colors, fonts, type } from "../theme";
import { formatCount, initials } from "../lib/format";

export type IoniconName = React.ComponentProps<typeof Ionicons>["name"];

export function Logo({ size = 22, badge = true }: { size?: number; badge?: boolean }) {
  const style = { fontFamily: fonts.displayHeavy, fontSize: size, letterSpacing: -0.6, lineHeight: size * 1.18 } as TextStyle;
  return (
    <View style={styles.logoRow}>
      <View>
        <Text style={[style, { color: colors.cyan, position: "absolute", left: -1.4, top: 0 }]}>TikTok</Text>
        <Text style={[style, { color: colors.red, position: "absolute", left: 1.4, top: 0 }]}>TikTok</Text>
        <Text style={[style, { color: colors.white }]}>TikTok</Text>
      </View>
      {badge ? (
        <View style={styles.cloneBadge}>
          <Text style={styles.cloneBadgeText}>CLONE</Text>
        </View>
      ) : null}
    </View>
  );
}

export function Avatar({
  uri,
  name,
  size = 40,
  ring = false,
  style,
}: {
  uri?: string | null;
  name: string;
  size?: number;
  ring?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const source = uri ? AVATARS[uri] : undefined;
  const img = source ? (
    <Image source={source} style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surface2 }} contentFit="cover" transition={120} />
  ) : (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surface3, alignItems: "center", justifyContent: "center" }}>
      <Text style={{ fontFamily: fonts.bold, fontSize: size * 0.36, color: colors.text }}>{initials(name)}</Text>
    </View>
  );
  if (!ring) return <View style={style}>{img}</View>;
  return (
    <View style={[{ width: size + 6, height: size + 6, borderRadius: (size + 6) / 2, borderWidth: 1.5, borderColor: colors.line, alignItems: "center", justifyContent: "center", backgroundColor: colors.ink }, style]}>
      {img}
    </View>
  );
}

export function Verified({ size = 13 }: { size?: number }) {
  return <Ionicons name="checkmark-circle" size={size} color={colors.gold} style={{ marginLeft: 3 }} />;
}

export function IconButton({
  name,
  onPress,
  size = 40,
  color = colors.text,
  label,
  badge,
  style,
}: {
  name: IoniconName;
  onPress: () => void;
  size?: number;
  color?: string;
  label: string;
  badge?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      style={({ pressed }) => [styles.iconBtn, { width: size, height: size, borderRadius: size / 2 }, pressed && { backgroundColor: "rgba(255,255,255,0.1)" }, style]}
    >
      <Ionicons name={name} size={size * 0.52} color={color} />
      {badge && badge > 0 ? (
        <View style={styles.iconBadge}>
          <Text style={styles.iconBadgeText}>{badge > 99 ? "99+" : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function AppButton({
  label,
  onPress,
  variant = "primary",
  icon,
  disabled = false,
  small = false,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "outline" | "ghost" | "dark";
  icon?: IoniconName;
  disabled?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const fg = variant === "primary" || variant === "dark" ? colors.white : colors.text;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.btn,
        small && styles.btnSmall,
        variant === "primary" && { backgroundColor: colors.red },
        variant === "outline" && { borderWidth: 1, borderColor: colors.line, backgroundColor: "rgba(255,255,255,0.06)" },
        variant === "ghost" && { backgroundColor: "rgba(255,255,255,0.1)" },
        variant === "dark" && { backgroundColor: colors.surface2, borderWidth: 1, borderColor: colors.line },
        disabled && { opacity: 0.42 },
        pressed && { opacity: 0.8 },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={small ? 14 : 17} color={fg} /> : null}
      <Text style={[styles.btnText, small && { fontSize: 12.5 }, { color: fg }]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: Boolean(active) }}
      style={({ pressed }) => [styles.chip, active && styles.chipActive, pressed && { opacity: 0.75 }]}
    >
      <Text style={[styles.chipText, active && { color: colors.black, fontFamily: fonts.bold }]}>{label}</Text>
    </Pressable>
  );
}

export function Field({
  style,
  inputStyle,
  ...props
}: TextInputProps & { style?: StyleProp<ViewStyle>; inputStyle?: StyleProp<TextStyle> }) {
  return (
    <View style={[styles.inputWrap, style]}>
      <TextInput placeholderTextColor={colors.textFaint} selectionColor={colors.red} style={[styles.input, inputStyle]} autoCapitalize="none" autoCorrect={false} {...props} />
    </View>
  );
}

export function EmptyState({
  icon = "videocam-outline",
  title,
  text,
  actionLabel,
  onAction,
}: {
  icon?: IoniconName;
  title: string;
  text?: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={28} color={colors.textDim} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {text ? <Text style={styles.emptyText}>{text}</Text> : null}
      {actionLabel && onAction ? <AppButton label={actionLabel} onPress={onAction} variant="outline" small style={{ marginTop: 8 }} /> : null}
    </View>
  );
}

export function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={{ alignItems: "center", minWidth: 74 }}>
      <Text style={{ fontFamily: fonts.bold, fontSize: 17, color: colors.text }}>{formatCount(value)}</Text>
      <Text style={type.meta}>{label}</Text>
    </View>
  );
}

export { formatCount };

const styles = StyleSheet.create({
  logoRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  cloneBadge: { paddingHorizontal: 5, height: 16, borderRadius: 4, backgroundColor: "rgba(37,244,238,0.16)", borderWidth: 1, borderColor: "rgba(37,244,238,0.5)", alignItems: "center", justifyContent: "center" },
  cloneBadgeText: { fontFamily: fonts.bold, fontSize: 7.5, letterSpacing: 0.8, color: colors.cyan },
  iconBtn: { alignItems: "center", justifyContent: "center" },
  iconBadge: { position: "absolute", top: 0, right: -3, minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9, backgroundColor: colors.red, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderColor: colors.black },
  iconBadgeText: { fontFamily: fonts.bold, fontSize: 9, lineHeight: 11, color: colors.white },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, height: 46, paddingHorizontal: 22, borderRadius: 6 },
  btnSmall: { height: 36, paddingHorizontal: 16, borderRadius: 5 },
  btnText: { fontFamily: fonts.bold, fontSize: 14, lineHeight: 18 },
  chip: { height: 34, paddingHorizontal: 13, borderRadius: 6, backgroundColor: "rgba(255,255,255,0.08)", alignItems: "center", justifyContent: "center" },
  chipActive: { backgroundColor: colors.white },
  chipText: { fontFamily: fonts.medium, fontSize: 12.5, color: colors.text },
  inputWrap: { height: 46, borderRadius: 8, paddingHorizontal: 13, backgroundColor: "rgba(255,255,255,0.07)", justifyContent: "center" },
  input: { fontFamily: fonts.body, fontSize: 14, color: colors.text, paddingVertical: 0 },
  empty: { alignItems: "center", justifyContent: "center", paddingVertical: 42, paddingHorizontal: 24, gap: 8 },
  emptyIcon: { width: 64, height: 64, borderRadius: 32, backgroundColor: "rgba(255,255,255,0.07)", alignItems: "center", justifyContent: "center", marginBottom: 4 },
  emptyTitle: { fontFamily: fonts.bold, fontSize: 16, color: colors.text, textAlign: "center" },
  emptyText: { fontFamily: fonts.body, fontSize: 13, lineHeight: 19, color: colors.textFaint, textAlign: "center", maxWidth: 290 },
});
