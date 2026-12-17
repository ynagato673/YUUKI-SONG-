import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChatMessage,
  ChatTrackSnapshot,
  FriendRequestItem,
  FriendSummary,
  NowPlayingSnapshot,
  SocialBootstrapPayload,
  SocialUserPublic,
  UserSearchResult,
} from '../types/social';

export interface LiveInviteBanner {
  fromUser: SocialUserPublic;
  message: ChatMessage;
}

interface UseSocialSyncOptions {
  onRemoteHostPlayback: (hostUid: string, snapshot: NowPlayingSnapshot | null) => void;
}

const SERVER_ORIGIN = (() => {
  const raw = (import.meta.env.VITE_SERVER_ORIGIN as string | undefined)?.trim();
  if (!raw) return '';
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // Ignore invalid VITE_SERVER_ORIGIN
  }
  return '';
})();

function isAndroidLocalContainer(): boolean {
  return typeof window !== 'undefined' && window.location.hostname === 'appassets.androidplatform.net';
}

function apiUrl(path: string): string {
  if (!SERVER_ORIGIN || !path.startsWith('/')) return path;
  return `${SERVER_ORIGIN}${path}`;
}

function resolveMediaUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  if (SERVER_ORIGIN && url.startsWith('/api/social/shared-audio/')) {
    return `${SERVER_ORIGIN}${url}`;
  }
  return url;
}

function normalizeNowPlaying(snapshot: NowPlayingSnapshot | null): NowPlayingSnapshot | null {
  if (!snapshot) return null;
  return {
    ...snapshot,
    sharedAudioUrl: resolveMediaUrl(snapshot.sharedAudioUrl),
  };
}

function normalizeChatMessage(message: ChatMessage): ChatMessage {
  if (!message.trackSnapshot) return message;
  return {
    ...message,
    trackSnapshot: {
      ...message.trackSnapshot,
      sharedAudioUrl: resolveMediaUrl(message.trackSnapshot.sharedAudioUrl),
    },
  };
}

function getWsUrl(ticketParam: string): string {
  if (SERVER_ORIGIN) {
    const parsed = new URL(SERVER_ORIGIN);
    const proto = parsed.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${parsed.host}/ws${ticketParam}`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/ws${ticketParam}`;
}

export function useSocialSync({ onRemoteHostPlayback }: UseSocialSyncOptions) {
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState(false);

  const [me, setMe] = useState<SocialUserPublic | null>(null);
  const [friends, setFriends] = useState<FriendSummary[]>([]);
  const [incomingRequests, setIncomingRequests] = useState<FriendRequestItem[]>([]);
  const [outgoingRequests, setOutgoingRequests] = useState<FriendRequestItem[]>([]);
  const [listeners, setListeners] = useState<SocialUserPublic[]>([]);

  const [activeChatFriendUid, setActiveChatFriendUid] = useState<string | null>(null);
  const [messagesByFriend, setMessagesByFriend] = useState<Record<string, ChatMessage[]>>({});
  const [typingByFriend, setTypingByFriend] = useState<Record<string, boolean>>({});
  const [listeningToFriendUid, setListeningToFriendUid] = useState<string | null>(null);
  const [liveInviteBanner, setLiveInviteBanner] = useState<LiveInviteBanner | null>(null);

  const [pendingInviteCode, setPendingInviteCode] = useState<string | null>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const code = params.get('addFriend')?.trim();
      return code ? code.toUpperCase() : null;
    } catch {
      return null;
    }
  });

  const tokenRef = useRef<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const reconnectAttemptRef = useRef(0);
  const activeChatUidRef = useRef<string | null>(null);
  const listeningHostRef = useRef<string | null>(null);
  const meUidRef = useRef<string | null>(null);
  const onRemoteHostPlaybackRef = useRef(onRemoteHostPlayback);
  const typingTimeoutsRef = useRef<Record<string, number>>({});
  const uploadedSharedAudioMapRef = useRef<Map<string, string>>(new Map());

  activeChatUidRef.current = activeChatFriendUid;
  listeningHostRef.current = listeningToFriendUid;
  meUidRef.current = me?.uid ?? null;
  onRemoteHostPlaybackRef.current = onRemoteHostPlayback;

  const apiFetch = useCallback(
    async <T,>(url: string, init: RequestInit = {}): Promise<T> => {
      if (isAndroidLocalContainer() && !SERVER_ORIGIN) {
        throw new Error(
          'Para usar Amigos y Chat desde la APK, configura la variable YUUKI_SERVER_URL en GitHub con la URL HTTPS de tu servidor Yuuki.'
        );
      }

      const headers = new Headers(init.headers || {});
      headers.set('X-Requested-With', 'YuukiSong');
      if (tokenRef.current) {
        headers.set('Authorization', `Bearer ${tokenRef.current}`);
      }
      if (init.body && typeof init.body === 'string' && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }

      const res = await fetch(apiUrl(url), {
        ...init,
        headers,
        credentials: 'include',
      });

      const data = (await res.json().catch(() => ({}))) as T & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || `Error (${res.status})`);
      }
      return data;
    },
    []
  );

  const applyBootstrap = useCallback((payload: SocialBootstrapPayload & { token?: string }) => {
    if (payload.token) {
      tokenRef.current = payload.token;
    }
    setMe({
      ...payload.me,
      nowPlaying: normalizeNowPlaying(payload.me.nowPlaying),
    });
    setFriends(
      payload.friends.map((friend) => ({
        ...friend,
        nowPlaying: normalizeNowPlaying(friend.nowPlaying),
      }))
    );
    setIncomingRequests(payload.incomingRequests);
    setOutgoingRequests(payload.outgoingRequests);
    setListeners(payload.listeners);

    const currentHost = listeningHostRef.current;
    if (currentHost && !payload.friends.some((f) => f.uid === currentHost)) {
      setListeningToFriendUid(null);
    }
  }, []);

  const sendWs = useCallback((event: string, payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ event, payload }));
      return true;
    }
    return false;
  }, []);

  const connectWebSocket = useCallback(async () => {
    if (!meUidRef.current) return;
    if (wsRef.current && (wsRef.current.readyState === WebSocket.OPEN || wsRef.current.readyState === WebSocket.CONNECTING)) {
      return;
    }

    let ticketParam = '';
    try {
      const { ticket } = await apiFetch<{ ticket: string }>('/api/social/ws-ticket', {
        method: 'POST',
      });
      if (ticket) {
        ticketParam = `?ticket=${encodeURIComponent(ticket)}`;
      }
    } catch {
      // Fallback to cookie auth if ws-ticket request fails
    }

    if (!meUidRef.current) return;

    const ws = new WebSocket(getWsUrl(ticketParam));
    wsRef.current = ws;

    ws.onopen = () => {
      reconnectAttemptRef.current = 0;
      setWsConnected(true);
      if (listeningHostRef.current) {
        ws.send(JSON.stringify({ event: 'listen:join', payload: { hostUid: listeningHostRef.current } }));
      }
    };

    ws.onmessage = (evt) => {
      let msg: { event?: string; payload?: Record<string, unknown> };
      try {
        msg = JSON.parse(String(evt.data)) as { event?: string; payload?: Record<string, unknown> };
      } catch {
        return;
      }

      const { event, payload } = msg;
      if (!event || !payload) return;

      if (event === 'sync:init' || event === 'sync:refresh') {
        applyBootstrap(payload as unknown as SocialBootstrapPayload);
        return;
      }

      if (event === 'friend:presence') {
        const uid = String(payload.uid || '');
        const online = Boolean(payload.online);
        const lastSeenAt = Number(payload.lastSeenAt || Date.now());
        setFriends((prev) =>
          prev.map((f) => (f.uid === uid ? { ...f, online, lastSeenAt } : f))
        );
        return;
      }

      if (event === 'friend:playback') {
        const uid = String(payload.uid || '');
        const nowPlaying = normalizeNowPlaying((payload.nowPlaying as NowPlayingSnapshot | null) ?? null);
        setFriends((prev) =>
          prev.map((f) => (f.uid === uid ? { ...f, nowPlaying } : f))
        );
        if (listeningHostRef.current === uid) {
          onRemoteHostPlaybackRef.current(uid, nowPlaying);
        }
        return;
      }

      if (event === 'friend:updated') {
        const updatedUser = payload.user as SocialUserPublic | undefined;
        if (!updatedUser) return;
        const normalizedUpdatedUser: SocialUserPublic = {
          ...updatedUser,
          nowPlaying: normalizeNowPlaying(updatedUser.nowPlaying),
        };
        setFriends((prev) =>
          prev.map((f) =>
            f.uid === normalizedUpdatedUser.uid
              ? {
                  ...f,
                  ...normalizedUpdatedUser,
                  isListeningToMe: normalizedUpdatedUser.listeningHostUid === meUidRef.current,
                }
              : f
          )
        );
        return;
      }

      if (event === 'friend:request') {
        const request = payload.request as FriendRequestItem | undefined;
        if (!request) return;
        setIncomingRequests((prev) =>
          prev.some((r) => r.id === request.id) ? prev : [request, ...prev]
        );
        return;
      }

      if (event === 'friend:request_sent') {
        const request = payload.request as FriendRequestItem | undefined;
        if (!request) return;
        setOutgoingRequests((prev) =>
          prev.some((r) => r.id === request.id) ? prev : [request, ...prev]
        );
        return;
      }

      if (event === 'listeners:update') {
        const list = (payload.listeners as SocialUserPublic[]) || [];
        setListeners(list);
        return;
      }

      if (event === 'me:broadcast') {
        const enabled = Boolean(payload.broadcastPlayback);
        setMe((prev) => (prev ? { ...prev, broadcastPlayback: enabled } : prev));
        return;
      }

      if (event === 'listen:host-state') {
        const hostUid = String(payload.hostUid || '');
        const nowPlaying = normalizeNowPlaying((payload.nowPlaying as NowPlayingSnapshot | null) ?? null);
        if (listeningHostRef.current === hostUid) {
          onRemoteHostPlaybackRef.current(hostUid, nowPlaying);
        }
        return;
      }

      if (event === 'listen:invited') {
        const fromUser = payload.fromUser as SocialUserPublic | undefined;
        const rawMessage = payload.message as ChatMessage | undefined;
        if (fromUser && rawMessage) {
          setLiveInviteBanner({ fromUser, message: normalizeChatMessage(rawMessage) });
        }
        return;
      }

      if (event === 'chat:message') {
        const rawMessage = payload.message as ChatMessage | undefined;
        if (!rawMessage) return;
        const message = normalizeChatMessage(rawMessage);
        const myUid = meUidRef.current;
        const peerUid = message.senderUid === myUid ? message.recipientUid : message.senderUid;

        setMessagesByFriend((prev) => {
          const existing = prev[peerUid] ?? [];
          if (existing.some((m) => m.id === message.id)) return prev;
          return {
            ...prev,
            [peerUid]: [...existing, message],
          };
        });

        if (message.senderUid !== myUid) {
          if (activeChatUidRef.current === peerUid) {
            void apiFetch(`/api/social/chats/${encodeURIComponent(peerUid)}/read`, {
              method: 'POST',
            }).catch(() => {});
          } else {
            setFriends((prev) =>
              prev.map((f) =>
                f.uid === peerUid ? { ...f, unreadCount: f.unreadCount + 1 } : f
              )
            );
          }
        }
        return;
      }

      if (event === 'chat:typing') {
        const fromUid = String(payload.fromUid || '');
        const isTyping = Boolean(payload.isTyping);
        setTypingByFriend((prev) => ({ ...prev, [fromUid]: isTyping }));
        if (typingTimeoutsRef.current[fromUid]) {
          window.clearTimeout(typingTimeoutsRef.current[fromUid]);
        }
        if (isTyping) {
          typingTimeoutsRef.current[fromUid] = window.setTimeout(() => {
            setTypingByFriend((prev) => ({ ...prev, [fromUid]: false }));
          }, 3500);
        }
      }
    };

    ws.onclose = () => {
      setWsConnected(false);
      if (wsRef.current === ws) {
        wsRef.current = null;
      }
      if (meUidRef.current) {
        const delay = Math.min(6000, 1200 * Math.pow(1.6, reconnectAttemptRef.current));
        reconnectAttemptRef.current += 1;
        reconnectTimerRef.current = window.setTimeout(() => {
          void connectWebSocket();
        }, delay);
      }
    };
  }, [apiFetch, applyBootstrap]);

  // Initial session check
  useEffect(() => {
    if (isAndroidLocalContainer() && !SERVER_ORIGIN) {
      setAuthLoading(false);
      return;
    }

    let active = true;
    apiFetch<SocialBootstrapPayload & { token?: string }>('/api/social/me')
      .then((data) => {
        if (!active) return;
        applyBootstrap(data);
        setAuthLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, [apiFetch, applyBootstrap]);

  // Manage WS lifecycle based on authenticated user
  useEffect(() => {
    if (me?.uid) {
      void connectWebSocket();
    } else {
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setWsConnected(false);
    }

    return () => {
      if (reconnectTimerRef.current) {
        window.clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
    };
  }, [me?.uid, connectWebSocket]);

  // Cleanup WS on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, []);

  const register = useCallback(
    async (params: {
      firstName: string;
      lastName: string;
      username: string;
      password: string;
      bio: string;
      avatarUrl?: string | null;
    }) => {
      setAuthError(null);
      const data = await apiFetch<SocialBootstrapPayload & { token?: string }>(
        '/api/social/register',
        {
          method: 'POST',
          body: JSON.stringify(params),
        }
      );
      applyBootstrap(data);
      return data.me;
    },
    [apiFetch, applyBootstrap]
  );

  const login = useCallback(
    async (identifier: string, password: string) => {
      setAuthError(null);
      const data = await apiFetch<SocialBootstrapPayload & { token?: string }>(
        '/api/social/login',
        {
          method: 'POST',
          body: JSON.stringify({ identifier, password }),
        }
      );
      applyBootstrap(data);
      return data.me;
    },
    [apiFetch, applyBootstrap]
  );

  const logout = useCallback(async () => {
    await apiFetch('/api/social/logout', { method: 'POST' }).catch(() => {});
    tokenRef.current = null;
    setMe(null);
    setFriends([]);
    setIncomingRequests([]);
    setOutgoingRequests([]);
    setListeners([]);
    setActiveChatFriendUid(null);
    setMessagesByFriend({});
    setListeningToFriendUid(null);
    setLiveInviteBanner(null);
  }, [apiFetch]);

  const updateServerProfile = useCallback(
    async (patch: {
      firstName?: string;
      lastName?: string;
      username?: string;
      bio?: string;
      avatarUrl?: string | null;
      broadcastPlayback?: boolean;
    }) => {
      if (!meUidRef.current) return;
      const data = await apiFetch<{ me: SocialUserPublic }>('/api/social/profile', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setMe(data.me);
    },
    [apiFetch]
  );

  const searchUsers = useCallback(
    async (query: string): Promise<UserSearchResult[]> => {
      const data = await apiFetch<{ results: UserSearchResult[] }>(
        `/api/social/search?q=${encodeURIComponent(query)}`
      );
      return data.results;
    },
    [apiFetch]
  );

  const sendFriendRequest = useCallback(
    async (input: { targetUid?: string; codeOrUsername?: string }) => {
      const data = await apiFetch<{
        status: 'pending' | 'accepted';
        bootstrap?: SocialBootstrapPayload;
      }>('/api/social/friends/request', {
        method: 'POST',
        body: JSON.stringify(input),
      });
      if (data.bootstrap) {
        applyBootstrap(data.bootstrap);
      }
      return data.status;
    },
    [apiFetch, applyBootstrap]
  );

  const respondToFriendRequest = useCallback(
    async (requestId: string, action: 'accept' | 'decline') => {
      const data = await apiFetch<{ bootstrap?: SocialBootstrapPayload }>(
        '/api/social/friends/respond',
        {
          method: 'POST',
          body: JSON.stringify({ requestId, action }),
        }
      );
      if (data.bootstrap) {
        applyBootstrap(data.bootstrap);
      }
    },
    [apiFetch, applyBootstrap]
  );

  const removeFriend = useCallback(
    async (friendUid: string) => {
      await apiFetch(`/api/social/friends/${encodeURIComponent(friendUid)}`, {
        method: 'DELETE',
      });
      if (listeningHostRef.current === friendUid) {
        setListeningToFriendUid(null);
      }
      if (activeChatUidRef.current === friendUid) {
        setActiveChatFriendUid(null);
      }
      setFriends((prev) => prev.filter((f) => f.uid !== friendUid));
    },
    [apiFetch]
  );

  const openChatWithFriend = useCallback(
    async (friendUid: string) => {
      setActiveChatFriendUid(friendUid);
      setFriends((prev) =>
        prev.map((f) => (f.uid === friendUid ? { ...f, unreadCount: 0 } : f))
      );
      const data = await apiFetch<{ messages: ChatMessage[] }>(
        `/api/social/chats/${encodeURIComponent(friendUid)}`
      );
      setMessagesByFriend((prev) => ({
        ...prev,
        [friendUid]: data.messages.map(normalizeChatMessage),
      }));
    },
    [apiFetch]
  );

  const sendChatMessage = useCallback(
    (toUid: string, text: string, trackSnapshot?: ChatTrackSnapshot) => {
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      sendWs('chat:send', {
        id,
        toUid,
        text,
        trackSnapshot,
      });
    },
    [sendWs]
  );

  const sendTypingStatus = useCallback(
    (toUid: string, isTyping: boolean) => {
      sendWs('chat:typing', { toUid, isTyping });
    },
    [sendWs]
  );

  const publishPlayback = useCallback(
    (snapshot: NowPlayingSnapshot) => {
      if (!meUidRef.current) return;
      if (listeningHostRef.current) return; // Never echo when synced to a friend
      sendWs('playback:update', { nowPlaying: snapshot });
    },
    [sendWs]
  );

  const toggleBroadcastPlayback = useCallback(
    (enabled: boolean) => {
      setMe((prev) => (prev ? { ...prev, broadcastPlayback: enabled } : prev));
      sendWs('playback:toggle-broadcast', { enabled });
    },
    [sendWs]
  );

  const joinListenWithFriend = useCallback(
    (friendUid: string) => {
      setListeningToFriendUid(friendUid);
      sendWs('listen:join', { hostUid: friendUid });
      setLiveInviteBanner((prev) =>
        prev?.fromUser.uid === friendUid ? null : prev
      );
    },
    [sendWs]
  );

  const leaveListenWithFriend = useCallback(() => {
    setListeningToFriendUid(null);
    sendWs('listen:leave', {});
  }, [sendWs]);

  const inviteFriendToListen = useCallback(
    (friendUid: string) => {
      sendWs('listen:invite', { toUid: friendUid });
    },
    [sendWs]
  );

  const ensureSharedAudioForTrack = useCallback(
    async (trackId: string, objectUrl: string): Promise<string | undefined> => {
      if (!meUidRef.current) return undefined;
      const existing = uploadedSharedAudioMapRef.current.get(trackId);
      if (existing) return existing;

      try {
        const blobRes = await fetch(objectUrl);
        const blob = await blobRes.blob();
        if (blob.size > 12 * 1024 * 1024 || blob.size === 0) {
          return undefined;
        }
        const headers = new Headers();
        headers.set('Content-Type', blob.type || 'audio/mpeg');
        headers.set('X-Requested-With', 'YuukiSong');
        if (tokenRef.current) {
          headers.set('Authorization', `Bearer ${tokenRef.current}`);
        }
        if (isAndroidLocalContainer() && !SERVER_ORIGIN) {
          return undefined;
        }
        const res = await fetch(apiUrl('/api/social/shared-audio'), {
          method: 'POST',
          headers,
          body: blob,
          credentials: 'include',
        });
        if (!res.ok) return undefined;
        const data = (await res.json()) as { sharedAudioUrl?: string };
        if (data.sharedAudioUrl) {
          uploadedSharedAudioMapRef.current.set(trackId, data.sharedAudioUrl);
          return data.sharedAudioUrl;
        }
      } catch {
        return undefined;
      }
      return undefined;
    },
    []
  );

  const totalUnreadCount = useMemo(
    () =>
      friends.reduce((acc, f) => acc + f.unreadCount, 0) + incomingRequests.length,
    [friends, incomingRequests.length]
  );

  const listeningFriend = useMemo(
    () => friends.find((f) => f.uid === listeningToFriendUid) ?? null,
    [friends, listeningToFriendUid]
  );

  return {
    authLoading,
    authError,
    setAuthError,
    wsConnected,
    me,
    friends,
    incomingRequests,
    outgoingRequests,
    listeners,
    activeChatFriendUid,
    messagesByFriend,
    typingByFriend,
    listeningToFriendUid,
    listeningFriend,
    liveInviteBanner,
    setLiveInviteBanner,
    pendingInviteCode,
    setPendingInviteCode,
    totalUnreadCount,
    register,
    login,
    logout,
    updateServerProfile,
    searchUsers,
    sendFriendRequest,
    respondToFriendRequest,
    removeFriend,
    openChatWithFriend,
    sendChatMessage,
    sendTypingStatus,
    publishPlayback,
    toggleBroadcastPlayback,
    joinListenWithFriend,
    leaveListenWithFriend,
    inviteFriendToListen,
    ensureSharedAudioForTrack,
  };
}
