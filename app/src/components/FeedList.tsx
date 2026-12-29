import React, { useCallback, useEffect, useRef, useState } from "react";
import { FlatList, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../theme";
import type { Video } from "../types";
import { VideoCard } from "./VideoCard";

type Props = {
  videos: Video[];
  initialIndex?: number;
  bottomInset: number;
  listenKeys?: boolean;
  testID?: string;
};

/**
 * Full-screen vertical pager. One video card fills the viewport, the active card
 * plays while neighbours stay paused, and ArrowUp/ArrowDown (web / hardware keyboard)
 * move between videos in addition to touch scrolling.
 */
export function FeedList({ videos, initialIndex = 0, bottomInset, listenKeys = true, testID }: Props) {
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pageHeight = Math.max(320, Math.round(windowHeight));
  const listRef = useRef<FlatList<Video>>(null);
  const safeInitial = Math.max(0, Math.min(initialIndex, Math.max(0, videos.length - 1)));
  const [activeIndex, setActiveIndex] = useState(safeInitial);
  const activeRef = useRef(safeInitial);
  activeRef.current = activeIndex;
  const videosRef = useRef(videos);
  videosRef.current = videos;

  useEffect(() => {
    if (activeIndex > videos.length - 1) {
      const next = Math.max(0, videos.length - 1);
      setActiveIndex(next);
    }
  }, [videos.length, activeIndex]);

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: { isViewable?: boolean; index?: number | null }[] }) => {
    const first = viewableItems.find((entry) => entry.isViewable);
    if (first && typeof first.index === "number" && first.index !== activeRef.current) {
      setActiveIndex(first.index);
    }
  }).current;
  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;

  const jump = useCallback(
    (delta: number) => {
      const next = Math.max(0, Math.min(videosRef.current.length - 1, activeRef.current + delta));
      if (next === activeRef.current) return;
      setActiveIndex(next);
      listRef.current?.scrollToIndex({ index: next, animated: true });
    },
    [],
  );

  useEffect(() => {
    if (!listenKeys) return;
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target && ["INPUT", "TEXTAREA"].includes(target.tagName)) return;
      if (event.key === "ArrowDown" || event.key === "PageDown") {
        event.preventDefault();
        jump(1);
      } else if (event.key === "ArrowUp" || event.key === "PageUp") {
        event.preventDefault();
        jump(-1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [jump, listenKeys]);

  const renderItem = useCallback(
    ({ item, index }: { item: Video; index: number }) => (
      <VideoCard video={item} active={index === activeIndex} pageHeight={pageHeight} topInset={insets.top} bottomInset={bottomInset} />
    ),
    [activeIndex, bottomInset, insets.top, pageHeight],
  );

  if (!videos.length) return <View style={styles.empty} testID={testID} />;

  return (
    <View style={styles.root} testID={testID}>
      <FlatList
        ref={listRef}
        data={videos}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        pagingEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={pageHeight}
        snapToAlignment="start"
        decelerationRate="fast"
        disableIntervalMomentum
        initialScrollIndex={safeInitial}
        getItemLayout={(_, index) => ({ length: pageHeight, offset: pageHeight * index, index })}
        onScrollToIndexFailed={(info) => {
          listRef.current?.scrollToOffset({ offset: info.index * pageHeight, animated: false });
        }}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        windowSize={3}
        initialNumToRender={2}
        maxToRenderPerBatch={2}
        removeClippedSubviews={false}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.black },
  empty: { flex: 1, backgroundColor: colors.black },
});
