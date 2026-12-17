import React, { useRef, useState } from 'react';
import {
  Bell,
  Camera,
  Check,
  Code2,
  Image as ImageIcon,
  SlidersHorizontal,
  Trash2,
  Users,
} from 'lucide-react';
import { UserProfile } from '../types/music';

interface ProfileViewProps {
  profile: UserProfile;
  avatarUrl: string | null;
  bannerUrl: string | null;
  trackCount: number;
  favoriteCount: number;
  playlistCount: number;
  onUpdateProfile: (next: UserProfile) => void;
  onUploadProfileMedia: (file: File, kind: 'avatar' | 'banner') => void;
  onClearProfileMedia: (kind: 'avatar' | 'banner') => void;
  onOpenSettings: () => void;
  onOpenNotifications: () => void;
  onOpenAndroidDrawer: () => void;
  onOpenFriends: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = React.memo(({
  profile,
  avatarUrl,
  bannerUrl,
  trackCount,
  favoriteCount,
  playlistCount,
  onUpdateProfile,
  onUploadProfileMedia,
  onClearProfileMedia,
  onOpenSettings,
  onOpenNotifications,
  onOpenAndroidDrawer,
  onOpenFriends,
}) => {
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const bannerInputRef = useRef<HTMLInputElement | null>(null);

  const [firstName, setFirstName] = useState(profile.firstName);
  const [lastName, setLastName] = useState(profile.lastName);
  const [username, setUsername] = useState(profile.username);
  const [bio, setBio] = useState(profile.bio);
  const [savedNotice, setSavedNotice] = useState(false);

  const initials = `${(firstName.trim()[0] ?? 'Y').toUpperCase()}${(lastName.trim()[0] ?? 'S').toUpperCase()}`;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile({
      firstName: firstName.trim() || 'Yuuki',
      lastName: lastName.trim() || 'Listener',
      username: username.trim() || '@yuuki.music',
      bio: bio.trim() || 'Feel the music, live the moment.',
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  return (
    <section className="max-w-4xl mx-auto space-y-6">
      <input
        ref={avatarInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onUploadProfileMedia(file, 'avatar');
            e.target.value = '';
          }
        }}
      />
      <input
        ref={bannerInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            onUploadProfileMedia(file, 'banner');
            e.target.value = '';
          }
        }}
      />

      {/* Profile Header Card with Custom Banner & Overlapping Avatar */}
      <div className="liquid-glass-elevated rounded-[34px] overflow-hidden">
        {/* Banner Area */}
        <div className="relative h-44 sm:h-56 w-full overflow-hidden bg-gradient-to-br from-violet-600/60 via-blue-600/50 to-cyan-500/50">
          {bannerUrl ? (
            <img
              src={bannerUrl}
              alt="Banner de perfil"
              draggable={false}
              className="h-full w-full object-cover"
            />
          ) : (
            <div
              className="h-full w-full"
              style={{
                background:
                  'radial-gradient(circle at 20% 25%, rgba(168,85,247,0.62), transparent 55%), radial-gradient(circle at 82% 35%, rgba(34,211,238,0.58), transparent 55%), linear-gradient(135deg, rgba(15,23,60,0.88), rgba(30,58,138,0.65))',
              }}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20 pointer-events-none" />

          {/* Banner Controls */}
          <div className="absolute top-4 right-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => bannerInputRef.current?.click()}
              className="liquid-glass-button px-3.5 py-2 rounded-full text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap"
            >
              <ImageIcon size={14} className="text-cyan-200" />
              <span>Cambiar banner</span>
            </button>
            {bannerUrl && (
              <button
                type="button"
                onClick={() => onClearProfileMedia('banner')}
                aria-label="Quitar banner"
                className="liquid-glass-button min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center text-white/90 hover:text-rose-300"
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Avatar + Identity Row */}
        <div className="px-6 sm:px-8 pb-7 pt-0 relative">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14">
            <div className="flex items-end gap-4">
              <div className="relative shrink-0">
                <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-full overflow-hidden border-2 border-white/40 shadow-2xl bg-gradient-to-br from-violet-500 via-indigo-500 to-cyan-400 flex items-center justify-center">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={`${firstName} ${lastName}`}
                      draggable={false}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-2xl sm:text-3xl font-display font-bold text-white">
                      {initials}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => avatarInputRef.current?.click()}
                  aria-label="Cambiar foto de perfil"
                  className="liquid-glass-button absolute bottom-0 right-0 h-9 w-9 rounded-full flex items-center justify-center text-white shadow-lg"
                >
                  <Camera size={15} />
                </button>
              </div>

              <div className="pb-1 min-w-0">
                <h1 className="text-xl sm:text-2xl font-display font-bold text-white truncate">
                  {firstName || 'Yuuki'} {lastName || 'Listener'}
                </h1>
                <p className="text-xs sm:text-sm text-cyan-200/90 truncate">
                  {username || '@yuuki.music'}
                </p>
              </div>
            </div>

            {avatarUrl && (
              <button
                type="button"
                onClick={() => onClearProfileMedia('avatar')}
                className="text-xs text-slate-300 hover:text-rose-300 transition-colors self-start sm:self-end pb-1"
              >
                Quitar foto de perfil
              </button>
            )}
          </div>

          <p className="text-sm text-white/80 mt-4">{bio || 'Feel the music, live the moment.'}</p>

          <p className="text-xs text-slate-300/85 mt-3 font-mono-tabular">
            {trackCount} canciones · {favoriteCount} favoritos · {playlistCount} listas
          </p>
        </div>
      </div>

      {/* Edit Account Form */}
      <form
        onSubmit={handleSave}
        className="liquid-glass rounded-[30px] p-6 sm:p-8 space-y-5"
      >
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h2 className="text-lg font-display font-semibold text-white">
              Tu cuenta y perfil
            </h2>
            <p className="text-xs text-slate-300/80 mt-0.5">
              Personaliza tu nombre, apellido, foto de perfil y banner guardados en tu dispositivo.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="liquid-glass-button px-3.5 py-2 rounded-full text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap"
            >
              <Camera size={14} className="text-cyan-200" />
              Foto de perfil
            </button>
            <button
              type="button"
              onClick={() => bannerInputRef.current?.click()}
              className="liquid-glass-button px-3.5 py-2 rounded-full text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap"
            >
              <ImageIcon size={14} className="text-violet-200" />
              Banner
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-200">Nombre</span>
            <input
              type="text"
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
              value={lastName}
              onChange={(e) => setLastName(e.target.value)}
              placeholder="Tu apellido"
              className="w-full min-h-[44px] rounded-2xl bg-white/[0.08] border border-white/15 px-4 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-300/70"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-200">Usuario</span>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="@usuario"
              className="w-full min-h-[44px] rounded-2xl bg-white/[0.08] border border-white/15 px-4 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-300/70"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-200">Frase o estado musical</span>
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Feel the music, live the moment."
              className="w-full min-h-[44px] rounded-2xl bg-white/[0.08] border border-white/15 px-4 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-300/70"
            />
          </label>
        </div>

        <div className="flex items-center justify-between gap-4 pt-1">
          <span className="text-xs text-cyan-200 flex items-center gap-1.5 min-h-[20px]">
            {savedNotice && (
              <>
                <Check size={14} /> Perfil guardado correctamente
              </>
            )}
          </span>

          <button
            type="submit"
            className="liquid-glass-button px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold text-white whitespace-nowrap shrink-0"
          >
            Guardar perfil
          </button>
        </div>
      </form>

      {/* Quick Shortcuts to Friends, Liquid Glass Settings, Video Notification & Android Source */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={onOpenFriends}
          className="liquid-glass glass-sheen rounded-3xl p-4 flex items-center gap-3.5 text-left min-h-[76px]"
        >
          <div className="h-11 w-11 rounded-2xl bg-emerald-500/20 border border-emerald-300/30 flex items-center justify-center shrink-0">
            <Users size={20} className="text-emerald-200" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">Amigos en vivo</p>
            <p className="text-xs text-slate-300/75 truncate">Chat y escucha juntos</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="liquid-glass glass-sheen rounded-3xl p-4 flex items-center gap-3.5 text-left min-h-[76px]"
        >
          <div className="h-11 w-11 rounded-2xl bg-cyan-500/20 border border-cyan-300/30 flex items-center justify-center shrink-0">
            <SlidersHorizontal size={20} className="text-cyan-200" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">Fondo y Cristal</p>
            <p className="text-xs text-slate-300/75 truncate">Foto, vídeo MP4 y refracción</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenNotifications}
          className="liquid-glass glass-sheen rounded-3xl p-4 flex items-center gap-3.5 text-left min-h-[76px]"
        >
          <div className="h-11 w-11 rounded-2xl bg-violet-500/20 border border-violet-300/30 flex items-center justify-center shrink-0">
            <Bell size={20} className="text-violet-200" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">Notificación MP4</p>
            <p className="text-xs text-slate-300/75 truncate">Vista bloqueada Liquid Glass</p>
          </div>
        </button>

        <button
          type="button"
          onClick={onOpenAndroidDrawer}
          className="liquid-glass glass-sheen rounded-3xl p-4 flex items-center gap-3.5 text-left min-h-[76px]"
        >
          <div className="h-11 w-11 rounded-2xl bg-blue-500/20 border border-blue-300/30 flex items-center justify-center shrink-0">
            <Code2 size={20} className="text-blue-200" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">Código Android 14</p>
            <p className="text-xs text-slate-300/75 truncate">Exportar proyecto Kotlin (.zip)</p>
          </div>
        </button>
      </div>
    </section>
  );
});
ProfileView.displayName = 'ProfileView';
