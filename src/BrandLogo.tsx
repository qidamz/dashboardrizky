import { useState } from 'react';
import { Layers } from 'lucide-react';

interface BrandLogoProps {
  logoUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ logoUrl, size = 'md' }: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const dims =
    size === 'sm'
      ? 'w-8 h-8 rounded-lg'
      : size === 'lg'
        ? 'w-12 h-12 rounded-2xl'
        : 'w-9 h-9 rounded-xl';

  if (logoUrl && !imgFailed) {
    return (
      <div
        data-testid="brand-logo"
        className={`${dims} bg-white border border-[#264653]/15 flex items-center justify-center overflow-hidden shrink-0 p-1 shadow-xs`}
      >
        <img
          src={logoUrl}
          alt="Logo Perusahaan (A_INPUT Kolom A)"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain"
        />
      </div>
    );
  }

  return (
    <div
      data-testid="brand-logo"
      className={`${dims} bg-gradient-to-br from-[#E76F51] to-[#2A9D8F] text-white flex items-center justify-center shrink-0 shadow-[0_6px_18px_rgba(231,111,81,0.28)]`}
    >
      <Layers className={size === 'lg' ? 'w-5 h-5' : 'w-4 h-4'} aria-hidden="true" />
    </div>
  );
}
