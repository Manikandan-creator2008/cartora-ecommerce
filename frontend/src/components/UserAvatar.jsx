import React, { useEffect, useState } from 'react';
import { safeImageUrl } from '../utils/format.js';

export function getDefaultAvatarLetter(name, fallback = 'U') {
  const cleaned = String(name || '').trim();
  if (!cleaned) return fallback;
  return cleaned[0].toUpperCase();
}

export function UserAvatar({
  name = '',
  imageUrl = '',
  previewUrl = '',
  variant = 'circle', // 'circle' | 'sm' | 'md' | 'xs'
  className = '',
  alt,
}) {
  const [failed, setFailed] = useState(false);

  const safeRemote = safeImageUrl(imageUrl);
  const safeLocalBlob =
    typeof previewUrl === 'string' && previewUrl.startsWith('blob:') ? previewUrl : '';
  const resolvedUrl = safeLocalBlob || safeRemote;

  useEffect(() => {
    setFailed(false);
  }, [resolvedUrl]);

  const sizeClass =
    variant === 'circle'
      ? 'avatar-circle'
      : variant === 'xs'
        ? 'admin-cust-avatar xs'
        : variant === 'sm'
          ? 'admin-cust-avatar sm'
          : 'admin-cust-avatar';

  const letter = getDefaultAvatarLetter(name);
  const label = alt || (name ? `${name}'s avatar` : 'User avatar');

  return (
    <span className={`${sizeClass} ${className}`.trim()} aria-label={resolvedUrl && !failed ? undefined : label}>
      {resolvedUrl && !failed ? (
        <img
          src={resolvedUrl}
          alt={label}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        letter
      )}
    </span>
  );
}
