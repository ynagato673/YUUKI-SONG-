export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function parseAudioFileName(fileName: string): { title: string; artist: string } {
  const withoutExt = fileName.replace(/\.[^/.]+$/, '').trim();
  if (withoutExt.includes(' - ')) {
    const [artistPart, ...titleParts] = withoutExt.split(' - ');
    return {
      artist: artistPart.trim() || 'Artista local',
      title: titleParts.join(' - ').trim() || withoutExt,
    };
  }
  return {
    artist: 'Biblioteca local',
    title: withoutExt || 'Pista sin título',
  };
}
