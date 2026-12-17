import React, { useState } from 'react';
import { Disc3 } from 'lucide-react';

interface TrackArtworkProps {
  src?: string;
  alt: string;
  accentColor?: string;
  className?: string;
  iconSize?: number;
}

export const TrackArtwork: React.FC<TrackArtworkProps> = ({
  src,
  alt,
  accentColor = '#22D3EE',
  className = '',
  iconSize = 24,
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-[#0b1124] ${className}`}
        style={{
          backgroundImage: `radial-gradient(circle at 28% 24%, ${accentColor}55, transparent 62%), linear-gradient(145deg, rgba(139,92,246,0.34), rgba(15,23,42,0.92))`,
        }}
        aria-label={alt}
      >
        <Disc3 size={iconSize} className="text-white/75" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`object-cover select-none ${className}`}
    />
  );
};
