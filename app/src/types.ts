export type User = {
  id: string;
  username: string;
  name: string;
  avatar: string;
  verified: boolean;
  bio: string;
  followers: number;
  following: number;
  likes: number;
  category: string;
};

export type Sound = {
  id: string;
  title: string;
  artist: string;
  cover: string;
};

export type Video = {
  id: string;
  userId: string;
  src: string;
  poster: string | null;
  /** Local file URI for videos uploaded from the device during this session. */
  uri?: string | null;
  caption: string;
  hashtags: string[];
  soundId: string | null;
  location: string;
  category: string;
  likes: number;
  shares: number;
  time: string;
  createdAt: string;
  isUserPost?: boolean;
};

export type Comment = {
  id: string;
  videoId: string;
  userId: string;
  text: string;
  time: string;
  likes: number;
};

export type NotificationType = "like" | "comment" | "follow" | "mention";

export type NotificationItem = {
  id: string;
  type: NotificationType;
  userId: string;
  videoId?: string;
  text: string;
  time: string;
  read: boolean;
};

export type Message = {
  id: string;
  from: "me" | "them";
  text: string;
  time: string;
  videoId?: string;
};

export type Conversation = {
  id: string;
  userId: string;
  unread: number;
  messages: Message[];
};

export type TrendingSearch = { term: string; views: string; category: string };

export type MockData = {
  appName: string;
  currentUserId: string;
  categories: string[];
  users: User[];
  sounds: Sound[];
  videos: Video[];
  comments: Comment[];
  notifications: NotificationItem[];
  conversations: Conversation[];
  initialFollowing: string[];
  initialLiked: string[];
  initialSaved: string[];
  trendingSearches: TrendingSearch[];
  autoReplies: string[];
};

export type VideoTab = "videos" | "liked" | "saved";
