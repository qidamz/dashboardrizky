import { ChangeEvent, useRef, useState } from 'react';
import { Camera, Menu } from 'lucide-react';
import { SessionUser } from '../types/app';
import { formatTimestampID } from '../utils/kpiLogic';

interface GlobalHeaderProps {
  user: SessionUser;
  breadcrumb: string;
  dateUpdateIso: string;
  onUpdateAvatar: (compressedDataUrl: string) => Promise<void>;
  onOpenMobileMenu: () => void;
}

export function GlobalHeader({
  user,
  breadcrumb,
  dateUpdateIso,
  onUpdateAvatar,
  onOpenMobileMenu,
}: GlobalHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  const initials = user.fullName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsCompressing(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
        reader.onload = () => {
          const img = new Image();
          img.onerror = () => reject(new Error('Format gambar tidak didukung.'));
          img.onload = () => {
            const canvas = document.createElement('canvas');
            const maxDim = 160;
            const scale = Math.min(maxDim / img.width, maxDim / img.height, 1);
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('Canvas context tidak tersedia.'));
              return;
            }
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            resolve(canvas.toDataURL('image/jpeg', 0.72));
          };
          img.src = String(reader.result);
        };
        reader.readAsDataURL(file);
      });

      await onUpdateAvatar(dataUrl);
    } finally {
      setIsCompressing(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  }

  return (
    <header className="mx-3 sm:mx-4 lg:ml-0 mt-3 lg:mt-4 bg-[#FFFDF9]/92 backdrop-blur-xl border border-[#264653]/12 rounded-2xl px-4 sm:px-5 min-h-16 py-2.5 flex items-center justify-between gap-4 shrink-0 shadow-[0_12px_28px_-14px_rgba(38,70,83,0.16)]">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Buka menu navigasi"
          className="lg:hidden p-2 -ml-1 rounded-xl text-[#264653] hover:bg-[#264653]/10 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <p className="text-xs sm:text-sm font-semibold text-[#264653] truncate">{breadcrumb}</p>
          <p className="text-[11px] sm:text-xs text-[#4F6D7A] mt-0.5 truncate">
            <span className="hidden sm:inline">Date Update</span>
            <span aria-hidden="true" className="hidden sm:inline mx-1.5">·</span>
            <span className="font-mono-num text-[#2A9D8F] font-semibold" data-testid="header-date-update">
              {formatTimestampID(dateUpdateIso)}
            </span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        <div className="text-right">
          <p className="text-xs sm:text-sm font-semibold text-[#264653] leading-tight truncate max-w-[96px] sm:max-w-none" data-testid="header-user-name">
            {user.fullName}
          </p>
          <p className="text-[10px] sm:text-xs text-[#4F6D7A] mt-0.5 truncate max-w-[96px] sm:max-w-none" data-testid="header-user-role">
            <span>{user.role}</span>
            <span aria-hidden="true" className="hidden sm:inline mx-1">·</span>
            <span className="hidden sm:inline">{user.store}</span>
          </p>
        </div>

        <div className="relative">
          {user.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={`Foto profil ${user.fullName}`}
              referrerPolicy="no-referrer"
              className="w-10 h-10 rounded-full object-cover border border-[#2A9D8F]/50 bg-[#F4EDE4]"
            />
          ) : (
            <div
              aria-label={`Avatar inisial ${user.fullName}`}
              className="w-10 h-10 rounded-full bg-[#2A9D8F]/15 text-[#264653] border border-[#2A9D8F]/35 flex items-center justify-center text-sm font-bold"
            >
              {initials || 'US'}
            </div>
          )}

          <button
            type="button"
            disabled={isCompressing}
            onClick={() => fileInputRef.current?.click()}
            aria-label="Ubah foto profil"
            title="Ubah foto profil (kompresi otomatis Base64)"
            className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#264653] border border-white shadow-md flex items-center justify-center text-white hover:bg-[#E76F51] transition-colors cursor-pointer disabled:opacity-50"
          >
            <Camera className="w-3 h-3" />
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            aria-label="Unggah foto profil baru"
            className="hidden"
          />
        </div>
      </div>
    </header>
  );
}
