import { FormEvent, useState } from 'react';
import { motion } from 'motion/react';
import { Eye, EyeOff, Lock, User } from 'lucide-react';
import { UserAccount } from '../types/app';
import { BrandLogo } from './BrandLogo';

interface LoginViewProps {
  accounts: UserAccount[];
  logoUrl: string;
  isLoading: boolean;
  errorMessage: string | null;
  onLogin: (username: string, password: string) => void;
}

export function LoginView({
  accounts,
  logoUrl,
  isLoading,
  errorMessage,
  onLogin,
}: LoginViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onLogin(username, password);
  }

  function fillDemoAccount(acc: UserAccount) {
    setUsername(acc.username);
    setPassword(acc.password);
  }

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 sm:p-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md bg-[#FFFDF9]/95 backdrop-blur-2xl border border-[#264653]/12 rounded-2xl shadow-[0_24px_54px_-16px_rgba(38,70,83,0.2)] p-6 sm:p-8"
      >
        <div className="flex items-center gap-3.5 mb-6">
          <BrandLogo logoUrl={logoUrl} size="lg" />
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#264653]">
              RetailOps KPI Hub
            </h1>
            <p className="text-xs text-[#4F6D7A] mt-0.5">
              Informa Electronics · Kota Harapan Indah &amp; Naga Tambun
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="login-username"
              className="block text-sm font-medium text-[#264653] mb-1.5"
            >
              Username
            </label>
            <div className="relative">
              <User
                className="w-4 h-4 text-[#4F6D7A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="login-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masukkan username (mis. sm.informa)"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F4EDE4]/55 border border-[#264653]/15 rounded-xl text-[#264653] placeholder:text-[#6E8690] focus:outline-none focus:bg-white focus:border-[#2A9D8F] transition-colors"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-sm font-medium text-[#264653] mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <Lock
                className="w-4 h-4 text-[#4F6D7A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password"
                className="w-full pl-10 pr-10 py-2.5 text-sm bg-[#F4EDE4]/55 border border-[#264653]/15 rounded-xl text-[#264653] placeholder:text-[#6E8690] focus:outline-none focus:bg-white focus:border-[#2A9D8F] transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4F6D7A] hover:text-[#264653]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="text-xs font-medium text-[#B84A2F] bg-[#E76F51]/12 border border-[#E76F51]/30 rounded-xl px-3.5 py-2.5"
            >
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 px-4 bg-[#E76F51] hover:bg-[#D45D40] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-60 shadow-[0_8px_20px_rgba(231,111,81,0.28)]"
          >
            {isLoading ? 'Memverifikasi A_HOME...' : 'Masuk ke Dashboard'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#264653]/10">
          <p className="text-xs font-medium text-[#4F6D7A] mb-2.5">
            Akun Simulasi Sheet A_HOME (Klik untuk isi cepat):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {accounts.slice(0, 3).map((acc) => (
              <button
                key={acc.username}
                type="button"
                onClick={() => fillDemoAccount(acc)}
                className="text-left px-3 py-2 rounded-xl border border-[#264653]/12 bg-[#F4EDE4]/60 hover:bg-[#2A9D8F]/12 hover:border-[#2A9D8F]/40 transition-colors cursor-pointer"
              >
                <p className="text-xs font-bold text-[#264653]">{acc.role}</p>
                <p className="text-[11px] text-[#4F6D7A] truncate">{acc.username}</p>
              </button>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
