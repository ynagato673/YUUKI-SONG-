import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Disc3,
  Headphones,
  Link2,
  LogIn,
  LogOut,
  Music2,
  Radio,
  Search,
  Send,
  Share2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Track, UserProfile } from '../types/music';
import {
  ChatMessage,
  ChatTrackSnapshot,
  FriendRequestItem,
  FriendSummary,
  SocialUserPublic,
  UserSearchResult,
} from '../types/social';
import { formatTime } from '../utils/format';
import { handleGlassPointerLeave, handleGlassPointerMove } from '../utils/glassPointer';
import { TrackArtwork } from './TrackArtwork';

interface FriendsViewProps {
  profile: UserProfile;
  avatarDataUrlForServer: string | null;
  currentTrack: Track | null;
  isPlaying: boolean;
  me: SocialUserPublic | null;
  authLoading: boolean;
  friends: FriendSummary[];
  incomingRequests: FriendRequestItem[];
  outgoingRequests: FriendRequestItem[];
  listeners: SocialUserPublic[];
  activeChatFriendUid: string | null;
  messagesByFriend: Record<string, ChatMessage[]>;
  typingByFriend: Record<string, boolean>;
  listeningToFriendUid: string | null;
  pendingInviteCode: string | null;
  onClearPendingInvite: () => void;
  onRegister: (params: {
    firstName: string;
    lastName: string;
    username: string;
    password: string;
    bio: string;
    avatarUrl?: string | null;
  }) => Promise<SocialUserPublic>;
  onLogin: (identifier: string, password: string) => Promise<SocialUserPublic>;
  onLogout: () => Promise<void>;
  onSearchUsers: (query: string) => Promise<UserSearchResult[]>;
  onSendFriendRequest: (input: {
    targetUid?: string;
    codeOrUsername?: string;
  }) => Promise<'pending' | 'accepted'>;
  onRespondFriendRequest: (requestId: string, action: 'accept' | 'decline') => Promise<void>;
  onRemoveFriend: (friendUid: string) => Promise<void>;
  onOpenChat: (friendUid: string) => Promise<void>;
  onSendMessage: (toUid: string, text: string, trackSnapshot?: ChatTrackSnapshot) => void;
  onSendTyping: (toUid: string, isTyping: boolean) => void;
  onToggleBroadcast: (enabled: boolean) => void;
  onJoinListen: (friendUid: string) => void;
  onLeaveListen: () => void;
  onInviteToListen: (friendUid: string) => void;
  onPlaySharedTrack: (snapshot: ChatTrackSnapshot) => void;
  sharedAudioUrlForCurrentTrack?: string;
}

function AvatarBadge({
  firstName,
  lastName,
  avatarUrl,
  online,
  size = 'md',
}: {
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
  online?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'sm' ? 'h-9 w-9 text-xs' : size === 'lg' ? 'h-14 w-14 text-base' : 'h-11 w-11 text-sm';
  const initials = `${(firstName[0] ?? 'Y').toUpperCase()}${(lastName[0] ?? 'S').toUpperCase()}`;

  return (
    <div className="relative shrink-0">
      <div
        className={`${dims} rounded-full overflow-hidden border border-white/30 bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 flex items-center justify-center font-display font-bold text-white`}
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={`${firstName} ${lastName}`}
            draggable={false}
            className="h-full w-full object-cover"
          />
        ) : (
          <span>{initials}</span>
        )}
      </div>
      {typeof online === 'boolean' && (
        <span
          className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#0c1328] ${
            online ? 'bg-emerald-400' : 'bg-slate-400'
          }`}
        />
      )}
    </div>
  );
}

export const FriendsView: React.FC<FriendsViewProps> = ({
  profile,
  avatarDataUrlForServer,
  currentTrack,
  isPlaying,
  me,
  authLoading,
  friends,
  incomingRequests,
  outgoingRequests,
  listeners,
  activeChatFriendUid,
  messagesByFriend,
  typingByFriend,
  listeningToFriendUid,
  pendingInviteCode,
  onClearPendingInvite,
  onRegister,
  onLogin,
  onLogout,
  onSearchUsers,
  onSendFriendRequest,
  onRespondFriendRequest,
  onRemoveFriend,
  onOpenChat,
  onSendMessage,
  onSendTyping,
  onToggleBroadcast,
  onJoinListen,
  onLeaveListen,
  onInviteToListen,
  onPlaySharedTrack,
  sharedAudioUrlForCurrentTrack,
}) => {
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');
  const [firstName, setFirstName] = useState(profile.firstName);
  const [lastName, setLastName] = useState(profile.lastName);
  const [username, setUsername] = useState(profile.username);
  const [password, setPassword] = useState('');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [submittingAuth, setSubmittingAuth] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState(pendingInviteCode || '');
  const [searchResults, setSearchResults] = useState<UserSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  const [chatInput, setChatInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const typingStopTimerRef = useRef<number | null>(null);

  const activeFriend = useMemo(
    () => friends.find((f) => f.uid === activeChatFriendUid) ?? null,
    [friends, activeChatFriendUid]
  );

  const activeMessages = useMemo(
    () => (activeFriend ? messagesByFriend[activeFriend.uid] ?? [] : []),
    [activeFriend, messagesByFriend]
  );

  const listeningFriend = useMemo(
    () => friends.find((f) => f.uid === listeningToFriendUid) ?? null,
    [friends, listeningToFriendUid]
  );

  // Auto-open first friend chat on desktop if none selected
  useEffect(() => {
    if (me && !activeChatFriendUid && friends.length > 0) {
      void onOpenChat(friends[0].uid);
    }
  }, [me, activeChatFriendUid, friends, onOpenChat]);

  // Auto-populate invite code from ?addFriend=YUUKI-XXXX when signed in
  useEffect(() => {
    if (!me || !pendingInviteCode) return;
    setSearchQuery(pendingInviteCode);
    void onSearchUsers(pendingInviteCode)
      .then((res) => setSearchResults(res))
      .catch(() => {});
  }, [me, pendingInviteCode, onSearchUsers]);

  // Scroll chat to bottom when messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeMessages.length, activeFriend?.uid]);

  const showToast = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => setFeedbackMsg(null), 3200);
  };

  const handleCopy = async (kind: 'code' | 'link') => {
    if (!me) return;
    const text =
      kind === 'code'
        ? me.friendCode
        : `${window.location.origin}/?addFriend=${encodeURIComponent(me.friendCode)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(kind);
      window.setTimeout(() => setCopiedType(null), 2000);
    } catch {
      showToast(text);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmittingAuth(true);
    try {
      await onRegister({
        firstName: firstName.trim() || 'Yuuki',
        lastName: lastName.trim() || 'Listener',
        username: username.trim(),
        password,
        bio: profile.bio,
        avatarUrl: avatarDataUrlForServer,
      });
      setPassword('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo crear la cuenta.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSubmittingAuth(true);
    try {
      await onLogin(loginIdentifier.trim(), loginPassword);
      setLoginPassword('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSearching(true);
    setFormError(null);
    try {
      const results = await onSearchUsers(searchQuery.trim());
      setSearchResults(results);
      if (results.length === 0) {
        showToast('No se encontraron usuarios con ese código o nombre.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Error al buscar.');
    } finally {
      setSearching(false);
    }
  };

  const handleDirectAddCode = async () => {
    const code = searchQuery.trim();
    if (!code) return;
    try {
      const status = await onSendFriendRequest({ codeOrUsername: code });
      showToast(
        status === 'accepted'
          ? '¡Solicitud mutua aceptada! Ya son amigos.'
          : `Solicitud enviada a ${code}.`
      );
      if (pendingInviteCode) onClearPendingInvite();
      const updated = await onSearchUsers(code);
      setSearchResults(updated);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'No se pudo enviar la solicitud.');
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeFriend) return;
    const text = chatInput.trim();
    if (!text) return;
    onSendMessage(activeFriend.uid, text);
    setChatInput('');
    onSendTyping(activeFriend.uid, false);
  };

  const handleShareCurrentSongInChat = () => {
    if (!activeFriend || !currentTrack) return;
    const snap: ChatTrackSnapshot = {
      trackId: currentTrack.id,
      title: currentTrack.title,
      artist: currentTrack.artist,
      coverUrl: currentTrack.coverUrl,
      accentColor: currentTrack.accentColor,
      synthPreset: currentTrack.synthPreset,
      sourceType: currentTrack.sourceType,
      sharedAudioUrl: sharedAudioUrlForCurrentTrack,
      duration: currentTrack.duration,
    };
    onSendMessage(
      activeFriend.uid,
      `Escucha esta canción: ${currentTrack.title} — ${currentTrack.artist}`,
      snap
    );
  };

  if (authLoading) {
    return (
      <section className="max-w-3xl mx-auto py-12 flex justify-center">
        <div className="liquid-glass rounded-[30px] p-8 text-center text-sm text-white/80">
          Conectando con Yuuki Social...
        </div>
      </section>
    );
  }

  if (!me) {
    return (
      <section className="max-w-xl mx-auto space-y-5">
        {pendingInviteCode && (
          <div className="liquid-glass-elevated rounded-3xl p-4 flex items-center justify-between gap-3 border border-cyan-300/30">
            <div className="flex items-center gap-3 min-w-0">
              <UserPlus size={20} className="text-cyan-300 shrink-0" />
              <p className="text-xs sm:text-sm text-white">
                Invitación de amigo detectada: <strong className="text-cyan-200">{pendingInviteCode}</strong>. Inicia sesión o regístrate para conectarte.
              </p>
            </div>
            <button
              type="button"
              onClick={onClearPendingInvite}
              aria-label="Cerrar aviso"
              className="p-2 rounded-full hover:bg-white/10 text-white/70"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div
          onPointerMove={handleGlassPointerMove}
          onPointerLeave={handleGlassPointerLeave}
          className="liquid-glass-elevated glass-sheen rounded-[34px] p-6 sm:p-8 space-y-6"
        >
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-cyan-400/30 to-violet-500/30 border border-white/25 flex items-center justify-center shrink-0">
              <Users size={24} className="text-cyan-200" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-display font-bold text-white">
                Amigos y Música en Vivo
              </h1>
              <p className="text-xs sm:text-sm text-slate-300/85">
                Agrega amigos por internet, chatea en tiempo real y escucha juntos la misma canción.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-white/[0.08] border border-white/15">
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setFormError(null);
              }}
              className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                authMode === 'register'
                  ? 'bg-white/20 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Crear mi cuenta
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setFormError(null);
              }}
              className={`min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                authMode === 'login'
                  ? 'bg-white/20 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Ya tengo cuenta
            </button>
          </div>

          {formError && (
            <div className="rounded-2xl bg-rose-500/20 border border-rose-300/35 px-4 py-3 text-xs sm:text-sm text-rose-100">
              {formError}
            </div>
          )}

          {authMode === 'register' ? (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-200">Nombre</span>
                  <input
                    type="text"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Tu nombre"
                    className="w-full min-h-[44px] rounded-2xl bg-white/[0.08] border border-white/15 px-4 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-300/70"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-slate-200">Apellido</span>
                  <input
                    type="text"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Tu apellido"
                    className="w-full min-h-[44px] rounded-2xl bg-white/[0.08] border border-white/15 px-4 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-300/70"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-200">
                  Nombre de usuario único (para que tus amigos te encuentren)
                </span>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="@tu.usuario"
                  className="w-full min-h-[44px] rounded-2xl bg-white/[0.08] border border-white/15 px-4 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-300/70"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-200">
                  Contraseña (para entrar desde otros dispositivos)
                </span>
                <input
                  type="password"
                  required
                  minLength={4}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 4 caracteres"
                  className="w-full min-h-[44px] rounded-2xl bg-white/[0.08] border border-white/15 px-4 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-300/70"
                />
              </label>

              <button
                type="submit"
                disabled={submittingAuth}
                className="w-full liquid-glass-button min-h-[48px] rounded-full text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <UserPlus size={17} />
                <span>{submittingAuth ? 'Creando cuenta...' : 'Activar mi perfil y código de amigo'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-200">
                  Usuario (@nombre) o Código de Amigo (YUUKI-XXXX)
                </span>
                <input
                  type="text"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="@tu.usuario o YUUKI-XXXX"
                  className="w-full min-h-[44px] rounded-2xl bg-white/[0.08] border border-white/15 px-4 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-300/70"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-200">Contraseña</span>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Tu contraseña"
                  className="w-full min-h-[44px] rounded-2xl bg-white/[0.08] border border-white/15 px-4 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-300/70"
                />
              </label>

              <button
                type="submit"
                disabled={submittingAuth}
                className="w-full liquid-glass-button min-h-[48px] rounded-full text-sm font-semibold text-white flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <LogIn size={17} />
                <span>{submittingAuth ? 'Entrando...' : 'Iniciar sesión'}</span>
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="space-y-6">
      {/* My Social Card & Live Broadcast Control */}
      <div
        onPointerMove={handleGlassPointerMove}
        onPointerLeave={handleGlassPointerLeave}
        className="liquid-glass-elevated glass-sheen rounded-[30px] p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <AvatarBadge
            firstName={me.firstName}
            lastName={me.lastName}
            avatarUrl={me.avatarUrl}
            online
            size="lg"
          />
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-lg sm:text-xl font-display font-bold text-white truncate">
                {me.firstName} {me.lastName}
              </h1>
              <span className="text-xs text-cyan-200 font-medium">{me.username}</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap text-xs text-slate-300">
              <span>
                Tu código: <strong className="text-white font-mono-tabular">{me.friendCode}</strong>
              </span>
              {listeners.length > 0 && (
                <span className="text-emerald-300 flex items-center gap-1 font-medium">
                  <Headphones size={13} />
                  {listeners.length === 1
                    ? `${listeners[0].firstName} está escuchando contigo`
                    : `${listeners.length} amigos escuchando contigo`}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopy('code')}
            className="liquid-glass-button min-h-[42px] px-3.5 rounded-full text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap"
          >
            {copiedType === 'code' ? <Check size={14} className="text-emerald-300" /> : <Copy size={14} />}
            <span>{copiedType === 'code' ? 'Código copiado' : 'Copiar código'}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopy('link')}
            className="liquid-glass-button min-h-[42px] px-3.5 rounded-full text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap"
          >
            {copiedType === 'link' ? <Check size={14} className="text-emerald-300" /> : <Link2 size={14} />}
            <span>{copiedType === 'link' ? 'Enlace copiado' : 'Enlace invitación'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleBroadcast(!me.broadcastPlayback)}
            className={`min-h-[42px] px-3.5 rounded-full text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap border transition-all ${
              me.broadcastPlayback
                ? 'bg-emerald-500/20 border-emerald-300/40 text-emerald-100'
                : 'bg-white/[0.06] border-white/15 text-slate-300 hover:text-white'
            }`}
          >
            <Radio size={14} className={me.broadcastPlayback ? 'text-emerald-300' : ''} />
            <span>{me.broadcastPlayback ? 'Compartiendo lo que escucho' : 'Modo privado'}</span>
          </button>

          <button
            type="button"
            onClick={() => void onLogout()}
            aria-label="Cerrar sesión social"
            className="liquid-glass-button min-h-[42px] min-w-[42px] rounded-full flex items-center justify-center text-white/80 hover:text-rose-200"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>

      {/* Active Listen Together Session Banner */}
      {listeningFriend && (
        <div className="liquid-glass-elevated rounded-[28px] p-4 sm:p-5 border border-cyan-300/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="h-11 w-11 rounded-2xl bg-cyan-500/25 border border-cyan-300/40 flex items-center justify-center shrink-0">
              <Headphones size={20} className="text-cyan-200" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-cyan-200 uppercase tracking-wider">
                Escuchando juntos en tiempo real
              </p>
              <p className="text-sm font-semibold text-white truncate">
                Sincronizado con {listeningFriend.firstName} {listeningFriend.lastName}
                {listeningFriend.nowPlaying
                  ? ` · ${listeningFriend.nowPlaying.title} (${
                      listeningFriend.nowPlaying.isPlaying ? 'Reproduciendo' : 'En pausa'
                    })`
                  : ' · Esperando canción'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLeaveListen}
            className="liquid-glass-button min-h-[42px] px-4 rounded-full text-xs font-semibold text-white shrink-0 whitespace-nowrap"
          >
            Tomar control propio
          </button>
        </div>
      )}

      {feedbackMsg && (
        <div className="liquid-glass rounded-2xl px-4 py-3 text-xs sm:text-sm text-cyan-100 border border-cyan-300/30">
          {feedbackMsg}
        </div>
      )}

      {/* Search & Friend Requests */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 liquid-glass rounded-[28px] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-display font-semibold text-white flex items-center gap-2">
              <UserPlus size={18} className="text-cyan-300" />
              Agregar amigos por internet
            </h2>
          </div>

          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300 pointer-events-none"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Código (YUUKI-XXXX), @usuario o nombre"
                className="w-full min-h-[44px] rounded-2xl bg-white/[0.08] border border-white/15 pl-10 pr-4 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-300/70"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={searching}
                className="liquid-glass-button min-h-[44px] px-4 rounded-2xl text-xs sm:text-sm font-semibold text-white whitespace-nowrap"
              >
                {searching ? 'Buscando...' : 'Buscar'}
              </button>
              <button
                type="button"
                onClick={() => void handleDirectAddCode()}
                disabled={!searchQuery.trim()}
                className="liquid-glass-button min-h-[44px] px-4 rounded-2xl text-xs sm:text-sm font-semibold text-cyan-100 whitespace-nowrap disabled:opacity-50"
              >
                Enviar solicitud
              </button>
            </div>
          </form>

          {searchResults.length > 0 && (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {searchResults.map((user) => (
                <div
                  key={user.uid}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-white/[0.06] border border-white/10 p-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <AvatarBadge
                      firstName={user.firstName}
                      lastName={user.lastName}
                      avatarUrl={user.avatarUrl}
                      online={user.online}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">
                        {user.firstName} {user.lastName}
                      </p>
                      <p className="text-xs text-slate-300 truncate">
                        {user.username} · {user.friendCode}
                      </p>
                    </div>
                  </div>

                  {user.relationship === 'friend' ? (
                    <span className="text-xs text-emerald-300 font-medium flex items-center gap-1 shrink-0">
                      <UserCheck size={14} /> Amigos
                    </span>
                  ) : user.relationship === 'pending_sent' ? (
                    <span className="text-xs text-slate-300 shrink-0">Pendiente</span>
                  ) : user.relationship === 'pending_received' && user.pendingRequestId ? (
                    <button
                      type="button"
                      onClick={() => void onRespondFriendRequest(user.pendingRequestId!, 'accept')}
                      className="liquid-glass-button min-h-[36px] px-3.5 rounded-full text-xs font-semibold text-emerald-200 shrink-0"
                    >
                      Aceptar
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await onSendFriendRequest({ targetUid: user.uid });
                          showToast(`Solicitud enviada a ${user.firstName}.`);
                          const refreshed = await onSearchUsers(searchQuery.trim());
                          setSearchResults(refreshed);
                        } catch (err) {
                          showToast(err instanceof Error ? err.message : 'Error al agregar.');
                        }
                      }}
                      className="liquid-glass-button min-h-[36px] px-3.5 rounded-full text-xs font-semibold text-white flex items-center gap-1.5 shrink-0"
                    >
                      <UserPlus size={13} />
                      <span>Agregar</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Incoming & Outgoing Requests */}
        <div className="lg:col-span-5 liquid-glass rounded-[28px] p-5 space-y-3">
          <h2 className="text-base font-display font-semibold text-white">
            Solicitudes ({incomingRequests.length})
          </h2>

          {incomingRequests.length === 0 && outgoingRequests.length === 0 ? (
            <p className="text-xs text-slate-300/80 py-4">
              No tienes solicitudes pendientes. Comparte tu código <strong>{me.friendCode}</strong> para conectar con tus amigos.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
              {incomingRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-2xl bg-white/[0.08] border border-cyan-300/25 p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AvatarBadge
                      firstName={req.fromUser.firstName}
                      lastName={req.fromUser.lastName}
                      avatarUrl={req.fromUser.avatarUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-white truncate">
                        {req.fromUser.firstName} {req.fromUser.lastName}
                      </p>
                      <p className="text-[11px] text-cyan-200 truncate">{req.fromUser.username}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => void onRespondFriendRequest(req.id, 'accept')}
                      aria-label="Aceptar solicitud"
                      className="min-h-[36px] px-3 rounded-full bg-emerald-500/25 border border-emerald-300/40 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/35"
                    >
                      Aceptar
                    </button>
                    <button
                      type="button"
                      onClick={() => void onRespondFriendRequest(req.id, 'decline')}
                      aria-label="Rechazar solicitud"
                      className="min-h-[36px] min-w-[36px] rounded-full bg-white/10 text-slate-300 hover:text-rose-200 flex items-center justify-center"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              ))}

              {outgoingRequests.map((req) => (
                <div
                  key={req.id}
                  className="rounded-2xl bg-white/[0.04] border border-white/10 p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white truncate">
                      Enviada a {req.toUser.firstName} {req.toUser.lastName}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">{req.toUser.username}</p>
                  </div>
                  <span className="text-[11px] text-slate-300 shrink-0">Esperando</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Friends List + Live Chat & Listen Together Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left: Friends & What They Are Listening To */}
        <div className="lg:col-span-5 liquid-glass rounded-[30px] p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-base font-display font-semibold text-white">
              Tus amigos ({friends.length})
            </h2>
          </div>

          {friends.length === 0 ? (
            <div className="py-10 text-center space-y-2 px-4">
              <Users size={28} className="mx-auto text-slate-400" />
              <p className="text-sm font-medium text-white">Aún no has agregado amigos</p>
              <p className="text-xs text-slate-300/80">
                Envía tu código <strong>{me.friendCode}</strong> o busca a un amigo arriba para hablar y escuchar música en tiempo real.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
              {friends.map((friend) => {
                const isSelected = activeFriend?.uid === friend.uid;
                const isListeningToThisFriend = listeningToFriendUid === friend.uid;
                const np = friend.nowPlaying;

                return (
                  <div
                    key={friend.uid}
                    className={`rounded-3xl p-3.5 transition-all border ${
                      isSelected
                        ? 'bg-white/[0.14] border-cyan-300/40'
                        : 'bg-white/[0.05] border-white/10 hover:bg-white/[0.09]'
                    }`}
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => void onOpenChat(friend.uid)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          void onOpenChat(friend.uid);
                        }
                      }}
                      className="flex items-center gap-3 cursor-pointer"
                    >
                      <AvatarBadge
                        firstName={friend.firstName}
                        lastName={friend.lastName}
                        avatarUrl={friend.avatarUrl}
                        online={friend.online}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-white truncate">
                            {friend.firstName} {friend.lastName}
                          </p>
                          {friend.unreadCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-cyan-400 text-slate-950 text-[11px] font-bold font-mono-tabular">
                              {friend.unreadCount}
                            </span>
                          )}
                        </div>

                        <p className="text-xs text-slate-300/80 truncate">
                          {friend.isListeningToMe
                            ? '🎧 Escuchando tu música contigo'
                            : np
                              ? `${np.isPlaying ? '♪ ' : '❚❚ '}${np.title} — ${np.artist}`
                              : friend.online
                                ? 'En línea'
                                : 'Desconectado'}
                        </p>
                      </div>
                    </div>

                    {/* Quick Listen Together Toggle per Friend */}
                    <div className="mt-3 pt-2.5 border-t border-white/10 flex items-center justify-between gap-2">
                      {np ? (
                        <button
                          type="button"
                          onClick={() =>
                            isListeningToThisFriend ? onLeaveListen() : onJoinListen(friend.uid)
                          }
                          className={`min-h-[38px] px-3 rounded-full text-xs font-semibold flex items-center gap-1.5 transition-all ${
                            isListeningToThisFriend
                              ? 'bg-cyan-400/25 border border-cyan-300/50 text-cyan-100'
                              : 'liquid-glass-button text-white'
                          }`}
                        >
                          <Headphones size={14} />
                          <span>
                            {isListeningToThisFriend ? 'Escuchando en vivo' : 'Escuchar lo que oye'}
                          </span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">Sin reproducción activa</span>
                      )}

                      <div className="flex items-center gap-1">
                        {currentTrack && (
                          <button
                            type="button"
                            onClick={() => onInviteToListen(friend.uid)}
                            title="Invitar a escuchar mi música en vivo"
                            className="min-h-[38px] px-3 rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-xs font-medium text-white flex items-center gap-1"
                          >
                            <Radio size={13} className="text-violet-300" />
                            <span>Invitar</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Real-Time Internet Chat + Live Playback Card */}
        <div className="lg:col-span-7 liquid-glass-elevated rounded-[30px] p-4 sm:p-5 flex flex-col min-h-[480px] max-h-[600px]">
          {activeFriend ? (
            <>
              {/* Chat Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-white/15">
                <div className="flex items-center gap-3 min-w-0">
                  <AvatarBadge
                    firstName={activeFriend.firstName}
                    lastName={activeFriend.lastName}
                    avatarUrl={activeFriend.avatarUrl}
                    online={activeFriend.online}
                  />
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-display font-semibold text-white truncate">
                      {activeFriend.firstName} {activeFriend.lastName}
                    </h3>
                    <p className="text-xs text-cyan-200/85 truncate">
                      {typingByFriend[activeFriend.uid]
                        ? 'Escribiendo...'
                        : activeFriend.online
                          ? 'Conectado en tiempo real'
                          : activeFriend.username}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  {activeFriend.nowPlaying && (
                    <button
                      type="button"
                      onClick={() =>
                        listeningToFriendUid === activeFriend.uid
                          ? onLeaveListen()
                          : onJoinListen(activeFriend.uid)
                      }
                      className={`min-h-[40px] px-3.5 rounded-full text-xs font-semibold flex items-center gap-1.5 ${
                        listeningToFriendUid === activeFriend.uid
                          ? 'bg-cyan-400/25 border border-cyan-300/50 text-cyan-100'
                          : 'liquid-glass-button text-white'
                      }`}
                    >
                      <Headphones size={14} />
                      <span>
                        {listeningToFriendUid === activeFriend.uid
                          ? 'Sincronizado'
                          : `Escuchar "${activeFriend.nowPlaying.title}"`}
                      </span>
                    </button>
                  )}

                  {currentTrack && (
                    <button
                      type="button"
                      onClick={() => onInviteToListen(activeFriend.uid)}
                      className="liquid-glass-button min-h-[40px] px-3.5 rounded-full text-xs font-semibold text-white flex items-center gap-1.5"
                    >
                      <Radio size={14} className="text-violet-300" />
                      <span>Invitar a mi sesión</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      void onRemoveFriend(activeFriend.uid);
                    }}
                    title="Eliminar amigo"
                    className="min-h-[40px] min-w-[40px] rounded-full bg-white/[0.06] hover:bg-rose-500/20 text-slate-300 hover:text-rose-200 flex items-center justify-center"
                  >
                    <X size={15} />
                  </button>
                </div>
              </div>

              {/* Friend Now Playing Bar */}
              {activeFriend.nowPlaying && (
                <div className="mt-3 rounded-2xl bg-white/[0.07] border border-white/10 p-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-10 w-10 rounded-xl overflow-hidden shrink-0 border border-white/15">
                      <TrackArtwork
                        src={activeFriend.nowPlaying.coverUrl}
                        alt={activeFriend.nowPlaying.title}
                        accentColor={activeFriend.nowPlaying.accentColor}
                        className="h-full w-full"
                        iconSize={18}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">
                        {activeFriend.firstName} está escuchando: {activeFriend.nowPlaying.title}
                      </p>
                      <p className="text-[11px] text-slate-300 truncate">
                        {activeFriend.nowPlaying.artist} · {formatTime(activeFriend.nowPlaying.duration)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      listeningToFriendUid === activeFriend.uid
                        ? onLeaveListen()
                        : onJoinListen(activeFriend.uid)
                    }
                    className="liquid-glass-button min-h-[36px] px-3 rounded-full text-xs font-semibold text-cyan-100 shrink-0"
                  >
                    {listeningToFriendUid === activeFriend.uid ? 'Salir' : 'Sintonizar'}
                  </button>
                </div>
              )}

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto py-4 space-y-3 pr-1">
                {activeMessages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center px-6 space-y-2">
                    <Music2 size={26} className="text-cyan-300/75" />
                    <p className="text-sm font-medium text-white">
                      Saluda a {activeFriend.firstName}
                    </p>
                    <p className="text-xs text-slate-300/75">
                      Habla por internet, comparte canciones o escuchen música en vivo juntos.
                    </p>
                  </div>
                ) : (
                  activeMessages.map((msg) => {
                    const isMine = msg.senderUid === me.uid;
                    const timeStr = new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    });

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-2.5 space-y-2 ${
                            isMine
                              ? 'bg-gradient-to-br from-cyan-500/35 to-violet-500/35 border border-cyan-300/35 text-white'
                              : 'bg-white/[0.10] border border-white/15 text-white'
                          }`}
                        >
                          {msg.text && <p className="text-sm leading-relaxed break-words">{msg.text}</p>}

                          {msg.trackSnapshot && (
                            <div className="rounded-xl bg-black/25 border border-white/15 p-2.5 flex items-center gap-2.5">
                              <div className="h-10 w-10 rounded-lg overflow-hidden shrink-0">
                                <TrackArtwork
                                  src={msg.trackSnapshot.coverUrl}
                                  alt={msg.trackSnapshot.title}
                                  accentColor={msg.trackSnapshot.accentColor}
                                  className="h-full w-full"
                                  iconSize={16}
                                />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold text-white truncate">
                                  {msg.trackSnapshot.title}
                                </p>
                                <p className="text-[11px] text-slate-300 truncate">
                                  {msg.trackSnapshot.artist}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (msg.trackSnapshot?.isLiveInvite && !isMine) {
                                    onJoinListen(activeFriend.uid);
                                  } else if (msg.trackSnapshot) {
                                    onPlaySharedTrack(msg.trackSnapshot);
                                  }
                                }}
                                className="liquid-glass-button min-h-[34px] px-3 rounded-full text-[11px] font-semibold text-white shrink-0"
                              >
                                {msg.trackSnapshot.isLiveInvite && !isMine ? 'Unirse en vivo' : 'Escuchar'}
                              </button>
                            </div>
                          )}

                          <p className="text-[10px] text-white/60 font-mono-tabular text-right">
                            {timeStr}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Composer */}
              <form onSubmit={handleSendChat} className="pt-3 border-t border-white/15 flex items-center gap-2">
                {currentTrack && (
                  <button
                    type="button"
                    onClick={handleShareCurrentSongInChat}
                    title={`Compartir "${currentTrack.title}" en el chat`}
                    className="liquid-glass-button min-h-[44px] min-w-[44px] rounded-2xl flex items-center justify-center text-cyan-200 shrink-0"
                  >
                    <Share2 size={17} />
                  </button>
                )}

                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => {
                    setChatInput(e.target.value);
                    onSendTyping(activeFriend.uid, e.target.value.trim().length > 0);
                    if (typingStopTimerRef.current) {
                      window.clearTimeout(typingStopTimerRef.current);
                    }
                    typingStopTimerRef.current = window.setTimeout(() => {
                      onSendTyping(activeFriend.uid, false);
                    }, 1800);
                  }}
                  placeholder={`Escribe a ${activeFriend.firstName}...`}
                  className="flex-1 min-h-[44px] rounded-2xl bg-white/[0.08] border border-white/15 px-4 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-300/70"
                />

                <button
                  type="submit"
                  disabled={!chatInput.trim()}
                  aria-label="Enviar mensaje"
                  className="liquid-glass-button min-h-[44px] px-4 rounded-2xl flex items-center justify-center gap-1.5 text-sm font-semibold text-white shrink-0 disabled:opacity-50"
                >
                  <Send size={16} />
                  <span className="hidden sm:inline">Enviar</span>
                </button>
              </form>
            </>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-3">
              <div className="h-14 w-14 rounded-full bg-white/[0.08] border border-white/15 flex items-center justify-center">
                <Disc3 size={26} className={isPlaying ? 'text-cyan-300 animate-spin' : 'text-slate-300'} />
              </div>
              <h3 className="text-base font-display font-semibold text-white">
                Selecciona un amigo para chatear y escuchar juntos
              </h3>
              <p className="text-xs text-slate-300/80 max-w-sm">
                Cuando agregues amigos, aquí verás su chat en vivo y podrás sintonizar exactamente lo que están escuchando o invitarlos a escuchar tu música.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
