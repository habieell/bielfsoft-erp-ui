import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { UserCircle2 } from 'lucide-react';
import { IUser } from '@/types/employee';

interface AvatarProps {
  src?: string;
  alt?: string;
  user?: IUser | null;
  size?: number;
  onClick?: () => void;
  className?: string;
}

export default function Avatar({
  src,
  alt,
  user,
  size = 64,
  onClick,
  className = '',
}: AvatarProps) {
  const fallbackSrc = '/images/avatar.svg';
  const resolvedSrc = src ?? user?.photo_url ?? fallbackSrc;

  const [imgSrc, setImgSrc] = useState(resolvedSrc);

  useEffect(() => {
    setImgSrc(resolvedSrc);
  }, [resolvedSrc]);

  const imageAlt = alt ?? user?.nickname ?? 'User';
  const isSvg = imgSrc.toLowerCase().endsWith('.svg');

  if (!imgSrc) {
    return (
      <div
        onClick={onClick}
        style={{ width: size, height: size }}
        className={`grid cursor-pointer place-items-center rounded-full border bg-gray-50 text-gray-400 ${className}`}
      >
        <UserCircle2 style={{ width: size / 2, height: size / 2 }} />
      </div>
    );
  }

  const renderSize = Math.max(size * 2, 128);

  return (
    <Image
      src={imgSrc}
      alt={imageAlt}
      width={renderSize}
      height={renderSize}
      quality={100}
      style={{ width: size, height: size }}
      onClick={onClick}
      className={`cursor-pointer rounded-full border object-cover ${className}`}
      unoptimized={isSvg}
      onError={() => {
        if (imgSrc !== fallbackSrc) setImgSrc(fallbackSrc);
      }}
    />
  );
}
