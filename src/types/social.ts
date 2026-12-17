import { SynthPreset } from './music';

export interface NowPlayingSnapshot {
  trackId: string;
  title: string;
  artist: string;
  album: string;
  coverUrl?: string;
  duration: number;
  sourceType: 'synth' | 'local';
  synthPreset?: SynthPreset;
  sharedAudioUrl?: string;
  accentColor: string;
  isPlaying: boolean;
  positionSec: number;
  updatedAtMs: number;
}

export interface SocialUserPublic {
  uid: string;
  username: string;
  friendCode: string;
  firstName: string;
  lastName: string;
  bio: string;
  avatarUrl: string | null;
  online: boolean;
  lastSeenAt: number;
  broadcastPlayback: boolean;
  listeningHostUid: string | null;
  nowPlaying: NowPlayingSnapshot | null;
}

export interface FriendSummary extends SocialUserPublic {
  friendshipCreatedAt: number;
  unreadCount: number;
  isListeningToMe: boolean;
}

export interface FriendRequestItem {
  id: string;
  fromUid: string;
  toUid: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt: number;
  updatedAt: number;
  fromUser: SocialUserPublic;
  toUser: SocialUserPublic;
}

export interface UserSearchResult extends SocialUserPublic {
  relationship: 'self' | 'friend' | 'pending_sent' | 'pending_received' | 'none';
  pendingRequestId?: string;
}

export interface ChatTrackSnapshot {
  trackId: string;
  title: string;
  artist: string;
  coverUrl?: string;
  accentColor: string;
  synthPreset?: SynthPreset;
  sourceType: 'synth' | 'local';
  sharedAudioUrl?: string;
  duration: number;
  isLiveInvite?: boolean;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  senderUid: string;
  recipientUid: string;
  text: string;
  trackSnapshot?: ChatTrackSnapshot;
  createdAt: number;
}

export interface SocialBootstrapPayload {
  me: SocialUserPublic;
  friends: FriendSummary[];
  incomingRequests: FriendRequestItem[];
  outgoingRequests: FriendRequestItem[];
  listeners: SocialUserPublic[];
}
