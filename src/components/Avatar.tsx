'use client';

import { useState, useEffect } from 'react';
import { getAvatarColor, getAvatarInitial } from '@/lib/avatar';

/**
 * 通用头像组件
 * - 有 avatar_url 时显示图片
 * - 无 avatar_url 或图片加载失败时显示花名首字 + 基于花名的稳定配色
 */
export default function Avatar({
  name,
  avatarUrl,
  size = 32,
  className = '',
}: {
  name: string;
  avatarUrl?: string | null;
  size?: number;
  className?: string;
}) {
  const color = getAvatarColor(name);
  const initial = getAvatarInitial(name);
  const fontSize = Math.max(10, Math.floor(size * 0.45));
  const [imgError, setImgError] = useState(false);

  // avatarUrl 变化时重置错误状态
  useEffect(() => {
    setImgError(false);
  }, [avatarUrl]);

  if (avatarUrl && !imgError) {
    return (
      <div
        className={`rounded-full overflow-hidden shrink-0 ${className}`}
        style={{ width: size, height: size }}
      >
        <img
          src={avatarUrl}
          alt={name}
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`rounded-full shrink-0 flex items-center justify-center font-semibold ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: color.bg,
        color: color.text,
        fontSize,
      }}
    >
      {initial}
    </div>
  );
}
