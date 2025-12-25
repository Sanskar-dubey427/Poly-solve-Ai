
import React, { useState, useEffect } from 'react';
import { User, Language } from '../types';
import { APP_ICONS } from '../constants';
import { UI_TRANSLATIONS } from '../translations';

interface Props {
  onLogin: (user: User, lang: Language) => void;
}

declare global {
  interface Window {
    google: any;
  }
}

export const Login: React.FC<Props> = ({ onLogin }) => {
  // Defaulting to English as the switcher is removed
  const [lang] = useState<Language>(Language.ENGLISH);
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [error, setError] = useState('');

  const t = UI_TRANSLATIONS[lang];
  const isRTL = lang === Language.ARABIC;

  // Function to decode JWT from Google Sign-In
  const parseJwt = (token: string) => {
    try {
      const base64Url = token.split('.')[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload);
    } catch (e) {
      console.error('Failed to parse Google JWT', e);
      return null;
    }
  };

  useEffect(() => {
    const initializeGoogleSignIn = () => {
      if (window.google?.accounts?.id) {
        window.google.accounts.id.initialize({
          // Replace with actual Client ID or use an environment variable if provided
          client_id: "755454508496-e17f0q5nd5vsc5m87i4vbe35r7f4c9r0.apps.googleusercontent.com",
          callback: (response: any) => {
            setIsGoogleLoading(true);
            const userData = parseJwt(response.credential);
            if (userData) {
              onLogin({
                name: userData.name,
                email: userData.email
              }, lang);
            } else {
              setError("Authentication failed. Please try again.");
              setIsGoogleLoading(false);
            }
          },
        });

        window.google.accounts.id.renderButton(
          document.getElementById("googleSignInButton"),
          { 
            theme: "outline", 
            size: "large", 
            width: "100%",
            text: "continue_with",
            shape: "pill"
          }
        );
      }
    };

    // Retry if script hasn't loaded yet
    const timer = setInterval(() => {
      if (window.google?.accounts?.id) {
        initializeGoogleSignIn();
        clearInterval(timer);
      }
    }, 100);

    return () => clearInterval(timer);
  }, [lang, onLogin]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!name.trim() || !password.trim()) {
      setError(t.fullNamePlaceholder);
      return;
    }
    
    setIsLoading(true);
    setTimeout(() => {
      onLogin({ 
        name: name.trim()
      }, lang);
      setIsLoading(false);
    }, 1200);
  };

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-4 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-slate-900 via-indigo-950 to-slate-900 ${isRTL ? 'rtl' : 'ltr'}`} dir={isRTL ? 'rtl' : 'ltr'}>
      
      <div className="w-full max-w-lg animate-in fade-in zoom-in duration-700">
        <div className="text-center mb-10">
          <div className="inline-flex w-20 h-20 bg-white rounded-[1.8rem] items-center justify-center text-indigo-900 shadow-2xl mb-5 transform -rotate-6 hover:rotate-0 transition-all duration-500 cursor-default">
            <span className="font-black text-4xl">P</span>
          </div>
          <h1 className="text-3xl font-black text-white tracking-tight mb-2">{t.portalTitle}</h1>
          <div className="flex items-center justify-center gap-2">
            <span className="h-px w-6 bg-indigo-500/50"></span>
            <p className="text-indigo-200/60 font-bold uppercase tracking-widest text-[9px]">{t.portalSubtitle}</p>
            <span className="h-px w-6 bg-indigo-500/50"></span>
          </div>
        </div>

        <div className="bg-white/95 backdrop-blur-xl p-8 md:p-10 rounded-[2.5rem] shadow-2xl shadow-indigo-500/20 border border-white/20">
          <div className="mb-8">
            <h2 className="text-xl font-black text-slate-800">{t.secureSignIn}</h2>
            <p className="text-slate-500 text-sm font-medium">{t.portalInstruction}</p>
          </div>

          <div className="space-y-6">
            {/* Real Google Sign In Button Container */}
            <div className="relative">
              <div id="googleSignInButton" className="w-full min-h-[44px]"></div>
              {isGoogleLoading && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-[2px] rounded-full flex items-center justify-center">
                  <div className="animate-spin text-indigo-600">{APP_ICONS.Loading}</div>
                </div>
              )}
            </div>

            <div className="relative flex items-center gap-4 py-2">
              <div className="flex-grow h-px bg-slate-100"></div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">{t.orUseId}</span>
              <div className="flex-grow h-px bg-slate-100"></div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-500 text-xs font-bold animate-shake text-center">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 ml-1 flex items-center gap-2">
                  {APP_ICONS.User} {t.fullName}
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.fullNamePlaceholder}
                  disabled={isLoading || isGoogleLoading}
                  className="w-full h-12 px-5 rounded-xl border border-slate-200 bg-slate-50 focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 outline-none transition-all text-slate-800 font-bold text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-black uppercase tracking-wider text-slate-400 ml-1 flex items-center gap-2">
                  {APP_ICONS.Lock} {t.pin}
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••"
                  disabled={isLoading || isGoogleLoading}
                  className="w-full h-12 px-5 rounded-xl border border-slate-200 bg-slate-50 focus:ring-4 focus:ring-indigo-50 focus:border-indigo-500 outline-none transition-all text-slate-800 font-bold tracking-widest text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading || isGoogleLoading}
                className="w-full h-14 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-2xl font-black text-md flex items-center justify-center gap-3 transition-all shadow-xl active:scale-[0.98] mt-4"
              >
                {isLoading ? (
                  <>
                    <div className="animate-spin">{APP_ICONS.Loading}</div>
                    <span>{t.verifying}</span>
                  </>
                ) : (
                  <>
                    <span>{t.enterPortal}</span>
                    <div className="p-1 bg-white/10 rounded-lg">
                      {APP_ICONS.Chevron}
                    </div>
                  </>
                )}
              </button>
            </form>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-emerald-500">
              {APP_ICONS.Shield}
              <span className="text-[9px] font-black uppercase tracking-widest">TLS Secure</span>
            </div>
            <button className="text-[9px] font-black uppercase tracking-widest text-indigo-600 hover:text-indigo-800 transition-colors">
              {t.help}
            </button>
          </div>
        </div>

        <p className="mt-8 text-center text-indigo-200/20 text-[9px] font-black uppercase tracking-[0.2em]">
          University of Intelligence Network &bull; 2025
        </p>
      </div>
    </div>
  );
};
