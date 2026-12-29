import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import raw from "../data/mock-data.json";
import { clockNow, hashCode, normalizeHashtags } from "./format";
import type {
  Comment,
  Conversation,
  Message,
  MockData,
  NotificationItem,
  Sound,
  User,
  Video,
} from "../types";

const DATA = raw as unknown as MockData;
const INITIAL_FOLLOWING = DATA.initialFollowing;

export type TabName = "home" | "discover" | "inbox" | "profile";

export type StackRoute =
  | { name: "player"; params: { videoIds: string[]; startIndex: number; title?: string } }
  | { name: "user"; params: { username: string } }
  | { name: "chat"; params: { userId: string } }
  | { name: "editProfile" }
  | { name: "followList"; params: { username: string; kind: "followers" | "following" } }
  | { name: "create" };

export type StackEntry = StackRoute & { key: number };

type AddVideoInput = {
  demoVideoId?: string;
  uri?: string | null;
  caption: string;
  extraTags: string[];
  location: string;
  category: string;
};

type ProfilePatch = { name: string; bio: string; avatar?: string };

type AppValue = {
  currentUser: User;
  users: User[];
  videos: Video[];
  sounds: Sound[];
  comments: Comment[];
  notifications: NotificationItem[];
  conversations: Conversation[];
  following: string[];
  likedIds: string[];
  savedIds: string[];
  likedComments: string[];
  categories: string[];
  trendingSearches: MockData["trendingSearches"];
  unreadNotifications: number;
  unreadMessages: number;
  typingUserId: string | null;
  feedEpoch: number;

  tab: TabName;
  stack: StackEntry[];
  toast: { id: number; text: string } | null;

  push: (route: StackRoute) => void;
  pop: () => void;
  switchTab: (tab: TabName) => void;
  showToast: (text: string) => void;

  getUser: (id: string) => User | undefined;
  getUserByUsername: (username: string) => User | undefined;
  getVideo: (id: string) => Video | undefined;
  getSound: (id?: string | null) => Sound | undefined;
  getComments: (videoId: string) => Comment[];
  commentCount: (videoId: string) => number;
  likeCount: (video: Video) => number;
  saveCount: (video: Video) => number;
  commentLikeCount: (comment: Comment) => number;
  followerCount: (user: User) => number;
  followingCount: (user: User) => number;
  isLiked: (videoId: string) => boolean;
  isSaved: (videoId: string) => boolean;
  isFollowing: (userId: string) => boolean;
  isCommentLiked: (commentId: string) => boolean;

  toggleLike: (videoId: string) => void;
  toggleSave: (video: Video) => void;
  toggleFollow: (userId: string, silent?: boolean) => void;
  toggleCommentLike: (commentId: string) => void;
  addComment: (videoId: string, text: string) => void;
  addVideo: (input: AddVideoInput) => Video;
  deleteVideo: (videoId: string) => void;
  updateProfile: (patch: ProfilePatch) => void;
  markNotificationsRead: () => void;
  sendMessage: (userId: string, text: string, videoId?: string) => void;
  markConversationRead: (userId: string) => void;
};

const AppContext = createContext<AppValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [users, setUsers] = useState<User[]>(DATA.users);
  const [videos, setVideos] = useState<Video[]>(DATA.videos);
  const [comments, setComments] = useState<Comment[]>(DATA.comments);
  const [notifications, setNotifications] = useState<NotificationItem[]>(DATA.notifications);
  const [conversations, setConversations] = useState<Conversation[]>(DATA.conversations);
  const [following, setFollowing] = useState<string[]>(INITIAL_FOLLOWING);
  const [likedIds, setLikedIds] = useState<string[]>(DATA.initialLiked);
  const [savedIds, setSavedIds] = useState<string[]>(DATA.initialSaved);
  const [likedComments, setLikedComments] = useState<string[]>([]);
  const [typingUserId, setTypingUserId] = useState<string | null>(null);
  const [feedEpoch, setFeedEpoch] = useState(0);

  const [tab, setTab] = useState<TabName>("home");
  const [stack, setStack] = useState<StackEntry[]>([]);
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const keyRef = useRef(0);
  const toastIdRef = useRef(0);
  const replyTimers = useRef<Record<string, ReturnType<typeof setTimeout>[]>>({});
  const counterRef = useRef(1);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 2700);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(
    () => () => {
      Object.values(replyTimers.current).forEach((timers) => timers.forEach((timer) => clearTimeout(timer)));
    },
    [],
  );

  const currentUser = useMemo(() => users.find((user) => user.id === DATA.currentUserId) ?? users[0], [users]);

  const showToast = useCallback((text: string) => {
    toastIdRef.current += 1;
    setToast({ id: toastIdRef.current, text });
  }, []);

  const push = useCallback((route: StackRoute) => {
    keyRef.current += 1;
    setStack((prev) => [...prev, { ...route, key: keyRef.current } as StackEntry]);
  }, []);

  const pop = useCallback(() => setStack((prev) => prev.slice(0, -1)), []);

  const switchTab = useCallback((next: TabName) => {
    setTab(next);
    setStack([]);
  }, []);

  const getUser = useCallback((id: string) => users.find((user) => user.id === id), [users]);
  const getUserByUsername = useCallback((username: string) => users.find((user) => user.username === username), [users]);
  const getVideo = useCallback((id: string) => videos.find((video) => video.id === id), [videos]);
  const getSound = useCallback((id?: string | null) => (id ? DATA.sounds.find((sound) => sound.id === id) : undefined), []);

  const commentMap = useMemo(() => {
    const map = new Map<string, Comment[]>();
    for (const comment of comments) {
      const list = map.get(comment.videoId) ?? [];
      list.push(comment);
      map.set(comment.videoId, list);
    }
    return map;
  }, [comments]);

  const getComments = useCallback((videoId: string) => commentMap.get(videoId) ?? [], [commentMap]);
  const commentCount = useCallback((videoId: string) => (commentMap.get(videoId) ?? []).length, [commentMap]);

  const isLiked = useCallback((videoId: string) => likedIds.includes(videoId), [likedIds]);
  const isSaved = useCallback((videoId: string) => savedIds.includes(videoId), [savedIds]);
  const isFollowing = useCallback((userId: string) => following.includes(userId), [following]);
  const isCommentLiked = useCallback((commentId: string) => likedComments.includes(commentId), [likedComments]);

  const likeCount = useCallback((video: Video) => video.likes + (likedIds.includes(video.id) ? 1 : 0), [likedIds]);
  const saveCount = useCallback(
    (video: Video) => (video.likes > 0 ? Math.max(1, Math.round(video.likes * 0.06)) : 0) + (savedIds.includes(video.id) ? 1 : 0),
    [savedIds],
  );
  const commentLikeCount = useCallback(
    (comment: Comment) => comment.likes + (likedComments.includes(comment.id) ? 1 : 0),
    [likedComments],
  );

  const followerCount = useCallback(
    (user: User) => {
      if (user.id === DATA.currentUserId) return user.followers;
      const delta = (following.includes(user.id) ? 1 : 0) - (INITIAL_FOLLOWING.includes(user.id) ? 1 : 0);
      return Math.max(0, user.followers + delta);
    },
    [following],
  );
  const followingCount = useCallback(
    (user: User) => (user.id === DATA.currentUserId ? user.following + (following.length - INITIAL_FOLLOWING.length) : user.following),
    [following],
  );

  const toggleLike = useCallback((videoId: string) => {
    setLikedIds((prev) => (prev.includes(videoId) ? prev.filter((id) => id !== videoId) : [...prev, videoId]));
  }, []);

  const toggleSave = useCallback(
    (video: Video) => {
      setSavedIds((prev) => {
        const exists = prev.includes(video.id);
        showToast(exists ? "Dihapus dari Favorit" : "Disimpan ke Favorit");
        return exists ? prev.filter((id) => id !== video.id) : [...prev, video.id];
      });
    },
    [showToast],
  );

  const toggleFollow = useCallback(
    (userId: string, silent = false) => {
      if (userId === DATA.currentUserId) return;
      const creator = users.find((user) => user.id === userId);
      setFollowing((prev) => {
        const exists = prev.includes(userId);
        if (!silent) showToast(exists ? `Berhenti mengikuti @${creator?.username ?? userId}` : `Mengikuti @${creator?.username ?? userId}`);
        return exists ? prev.filter((id) => id !== userId) : [...prev, userId];
      });
    },
    [showToast, users],
  );

  const toggleCommentLike = useCallback((commentId: string) => {
    setLikedComments((prev) => (prev.includes(commentId) ? prev.filter((id) => id !== commentId) : [...prev, commentId]));
  }, []);

  const addComment = useCallback((videoId: string, text: string) => {
    const body = text.trim();
    if (!body) return;
    counterRef.current += 1;
    const comment: Comment = {
      id: `c-user-${Date.now()}-${counterRef.current}`,
      videoId,
      userId: DATA.currentUserId,
      text: body,
      time: "baru saja",
      likes: 0,
    };
    setComments((prev) => [...prev, comment]);
  }, []);

  const addVideo = useCallback(
    (input: AddVideoInput): Video => {
      const source = input.demoVideoId ? videos.find((video) => video.id === input.demoVideoId) : undefined;
      const id = `v-user-${Date.now().toString(36)}`;
      const picture = input.uri ?? source?.src ?? "";
      const video: Video = {
        id,
        userId: DATA.currentUserId,
        src: source?.src ?? picture,
        uri: input.uri ?? null,
        poster: source?.poster ?? null,
        caption: input.caption.trim(),
        hashtags: normalizeHashtags(input.caption, [...input.extraTags, ...(source?.hashtags ?? [])]),
        soundId: source?.soundId ?? null,
        location: input.location.trim() || source?.location || "",
        category: input.category || source?.category || "Lifestyle",
        likes: 0,
        shares: 0,
        time: "baru saja",
        createdAt: new Date().toISOString(),
        isUserPost: true,
      };
      setVideos((prev) => [video, ...prev]);
      setFeedEpoch((value) => value + 1);
      return video;
    },
    [videos],
  );

  const deleteVideo = useCallback(
    (videoId: string) => {
      setVideos((prev) => prev.filter((video) => video.id !== videoId));
      setComments((prev) => prev.filter((comment) => comment.videoId !== videoId));
      setLikedIds((prev) => prev.filter((id) => id !== videoId));
      setSavedIds((prev) => prev.filter((id) => id !== videoId));
      showToast("Video dihapus");
    },
    [showToast],
  );

  const updateProfile = useCallback(
    (patch: ProfilePatch) => {
      setUsers((prev) =>
        prev.map((user) =>
          user.id === DATA.currentUserId
            ? { ...user, name: patch.name.trim() || user.name, bio: patch.bio.trim(), avatar: patch.avatar || user.avatar }
            : user,
        ),
      );
      showToast("Profil diperbarui");
    },
    [showToast],
  );

  const markNotificationsRead = useCallback(() => {
    setNotifications((prev) => (prev.some((item) => !item.read) ? prev.map((item) => ({ ...item, read: true })) : prev));
  }, []);

  const markConversationRead = useCallback((userId: string) => {
    setConversations((prev) => {
      const target = prev.find((conversation) => conversation.userId === userId);
      if (!target || target.unread === 0) return prev;
      return prev.map((conversation) => (conversation.userId === userId ? { ...conversation, unread: 0 } : conversation));
    });
  }, []);

  const sendMessage = useCallback(
    (userId: string, text: string, videoId?: string) => {
      const trimmed = text.trim();
      if (!trimmed && !videoId) return;
      counterRef.current += 1;
      const outgoing: Message = {
        id: `m-user-${Date.now()}-${counterRef.current}`,
        from: "me",
        text: trimmed,
        time: clockNow(),
        ...(videoId ? { videoId } : {}),
      };
      setConversations((prev) => {
        const existing = prev.find((conversation) => conversation.userId === userId);
        if (existing) {
          const updated: Conversation = { ...existing, unread: 0, messages: [...existing.messages, outgoing] };
          return [updated, ...prev.filter((conversation) => conversation.id !== existing.id)];
        }
        return [{ id: `cv-${userId}`, userId, unread: 0, messages: [outgoing] }, ...prev];
      });

      (replyTimers.current[userId] ?? []).forEach((timer) => clearTimeout(timer));
      const typingTimer = setTimeout(() => setTypingUserId(userId), 900);
      const replyTimer = setTimeout(() => {
        setTypingUserId((current) => (current === userId ? null : current));
        const replyText = videoId
          ? ["Wih videonya keren! 🔥", "Mantap, aku tonton sampai habis 🙌", "Boleh banget, makasih udah share!"][hashCode(userId + videoId) % 3]
          : DATA.autoReplies[hashCode(trimmed + userId) % DATA.autoReplies.length];
        counterRef.current += 1;
        const incoming: Message = {
          id: `m-auto-${Date.now()}-${counterRef.current}`,
          from: "them",
          text: replyText,
          time: clockNow(),
        };
        setConversations((prev) =>
          prev.map((conversation) =>
            conversation.userId === userId
              ? { ...conversation, messages: [...conversation.messages, incoming], unread: conversation.unread + 1 }
              : conversation,
          ),
        );
      }, 2300);
      replyTimers.current[userId] = [typingTimer, replyTimer];
    },
    [],
  );

  const unreadNotifications = useMemo(() => notifications.filter((item) => !item.read).length, [notifications]);
  const unreadMessages = useMemo(() => conversations.reduce((total, conversation) => total + conversation.unread, 0), [conversations]);

  const value = useMemo<AppValue>(
    () => ({
      currentUser,
      users,
      videos,
      sounds: DATA.sounds,
      comments,
      notifications,
      conversations,
      following,
      likedIds,
      savedIds,
      likedComments,
      categories: DATA.categories,
      trendingSearches: DATA.trendingSearches,
      unreadNotifications,
      unreadMessages,
      typingUserId,
      feedEpoch,
      tab,
      stack,
      toast,
      push,
      pop,
      switchTab,
      showToast,
      getUser,
      getUserByUsername,
      getVideo,
      getSound,
      getComments,
      commentCount,
      likeCount,
      saveCount,
      commentLikeCount,
      followerCount,
      followingCount,
      isLiked,
      isSaved,
      isFollowing,
      isCommentLiked,
      toggleLike,
      toggleSave,
      toggleFollow,
      toggleCommentLike,
      addComment,
      addVideo,
      deleteVideo,
      updateProfile,
      markNotificationsRead,
      sendMessage,
      markConversationRead,
    }),
    [
      currentUser, users, videos, comments, notifications, conversations, following, likedIds, savedIds, likedComments,
      unreadNotifications, unreadMessages, typingUserId, feedEpoch, tab, stack, toast, push, pop, switchTab, showToast,
      getUser, getUserByUsername, getVideo, getSound, getComments, commentCount, likeCount, saveCount, commentLikeCount,
      followerCount, followingCount, isLiked, isSaved, isFollowing, isCommentLiked, toggleLike, toggleSave, toggleFollow,
      toggleCommentLike, addComment, addVideo, deleteVideo, updateProfile, markNotificationsRead, sendMessage,
      markConversationRead,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
  const value = useContext(AppContext);
  if (!value) throw new Error("useApp must be used inside AppProvider");
  return value;
}
