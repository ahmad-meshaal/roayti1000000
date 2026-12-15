import React from 'react';

export const PROFILE_FONT_OPTIONS = [
  { value: 'var(--font-amiri)', label: 'Amiri (نسخ أدبي كلاسيكي)' },
  { value: 'var(--font-aref)', label: 'Aref Ruqaa (رقعة عربي أنيق)' },
  { value: 'var(--font-kufi)', label: 'Reem Kufi (كوفي هندسي حديث)' },
  { value: 'var(--font-cairo)', label: 'Cairo (كايرو عصري)' },
  { value: 'var(--font-tajawal)', label: 'Tajawal (تجوال ناعم)' },
  { value: 'var(--font-lalezar)', label: 'Lalezar (لاليزار عريض بارز)' },
  { value: 'var(--font-serif)', label: 'Libre Baskerville / Serif (كلاسيكي)' },
  { value: 'var(--font-display)', label: 'Playfair Display (عنوان أدبي)' },
  { value: 'var(--font-sans)', label: 'Inter (عصري إنجليزي)' },
];

function isLegacyImageValue(val: string): boolean {
  return (
    /^https?:\/\//i.test(val) ||
    /^data:image\//i.test(val) ||
    /^\/api\//i.test(val)
  );
}

/**
 * Normalizes a stored banner field so legacy uploaded image URLs or data URIs
 * are never rendered as literal URL text in typographic banners.
 */
export function getSafeBannerText(bannerValue?: string | null): string {
  if (!bannerValue || typeof bannerValue !== 'string') return '';
  const trimmed = bannerValue.trim();
  if (!trimmed || isLegacyImageValue(trimmed)) return '';
  return trimmed;
}

/**
 * Normalizes a stored avatar text field (photoURL column) so legacy image URLs
 * are ignored cleanly and fallbackName is shown if no custom text was written.
 */
export function getSafeAvatarText(
  avatarValue?: string | null,
  fallbackName?: string | null
): string {
  if (avatarValue && typeof avatarValue === 'string') {
    const trimmed = avatarValue.trim();
    if (trimmed && !isLegacyImageValue(trimmed)) {
      return trimmed;
    }
  }
  return (fallbackName || '').trim();
}

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export const TypographicAvatar: React.FC<{
  text?: string | null;
  name?: string | null;
  fontFamily?: string | null;
  size?: AvatarSize;
  className?: string;
}> = ({ text, name, fontFamily, size = 'md', className = '' }) => {
  const displayText = getSafeAvatarText(text, name) || 'كاتب';
  const len = displayText.length;

  const sizeTextClass = (() => {
    if (size === 'xl') {
      if (len <= 6) return 'text-xl sm:text-2xl leading-tight';
      if (len <= 14) return 'text-sm sm:text-base leading-snug';
      if (len <= 28) return 'text-xs sm:text-sm leading-snug';
      return 'text-[10px] sm:text-xs leading-snug';
    }
    if (size === 'lg') {
      if (len <= 6) return 'text-base sm:text-lg leading-tight';
      if (len <= 14) return 'text-xs sm:text-sm leading-tight';
      return 'text-[10px] sm:text-xs leading-tight';
    }
    if (size === 'md') {
      if (len <= 6) return 'text-xs leading-tight';
      if (len <= 14) return 'text-[10px] leading-tight';
      return 'text-[8.5px] leading-tight';
    }
    if (size === 'sm') {
      if (len <= 6) return 'text-[10px] leading-tight';
      return 'text-[8px] leading-tight';
    }
    return len <= 6 ? 'text-[9px] leading-none' : 'text-[7px] leading-none';
  })();

  const paddingClass =
    size === 'xl' ? 'p-2.5' : size === 'lg' ? 'p-2' : size === 'md' ? 'p-1.5' : 'p-1';

  return (
    <div
      className={`flex h-full w-full items-center justify-center bg-gradient-to-br from-white via-stone-50 to-stone-100 text-[#1A1A1A] text-center select-none overflow-hidden ${paddingClass} ${className}`}
      style={{ fontFamily: fontFamily || 'var(--font-amiri)' }}
      title={displayText}
    >
      <span className={`font-bold break-words line-clamp-3 w-full ${sizeTextClass}`}>
        {displayText}
      </span>
    </div>
  );
};

export const TypographicBanner: React.FC<{
  text?: string | null;
  fontFamily?: string | null;
  authorName?: string | null;
  emptyText?: string;
  className?: string;
}> = ({ text, fontFamily, authorName, emptyText = '', className = '' }) => {
  const safeText = getSafeBannerText(text);
  const resolvedFont = fontFamily || 'var(--font-amiri)';

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-gradient-to-br from-stone-950 via-neutral-900 to-stone-800 px-6 py-4 text-center text-white ${className}`}
      style={{ fontFamily: resolvedFont }}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 20% 20%, #ffffff 1px, transparent 1px), radial-gradient(circle at 80% 80%, #ffffff 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />
      <div className="relative z-10 max-w-2xl">
        {safeText ? (
          <p className="text-xl sm:text-3xl font-bold leading-relaxed tracking-normal text-white drop-shadow-xs break-words line-clamp-3">
            {safeText}
          </p>
        ) : (
          <p className="text-lg sm:text-2xl font-bold tracking-tight text-white/35 break-words">
            {emptyText || authorName || 'روايتي'}
          </p>
        )}
      </div>
    </div>
  );
};
