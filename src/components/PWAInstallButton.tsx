import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Check, Copy, Download, ExternalLink, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'compact' | 'skewed';
}

function copyTextFallback(text: string): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isInstalled) return null;

  const liveOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const liveAppUrl = typeof window !== 'undefined' ? `${liveOrigin}/` : '';
  const isPrivatePreviewUrl =
    liveOrigin.includes('://ais-dev-') || liveOrigin.includes('://ais-pre-');

  const handleClick = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async (urlToCopy: string) => {
    if (!urlToCopy) return;
    let success = false;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(urlToCopy);
        success = true;
      } catch {
        success = false;
      }
    }
    if (!success) {
      success = copyTextFallback(urlToCopy);
    }
    if (success) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const modalNode = showGuide ? (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
      onClick={() => setShowGuide(false)}
    >
      <div
        className="w-full max-w-md rounded-2xl glass-panel p-5 sm:p-6 space-y-4 max-h-[92dvh] overflow-y-auto no-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl glass-btn flex items-center justify-center shrink-0">
              <Download className="w-4 h-4 text-amber-300" />
            </div>
            <h3 id="pwa-install-title" className="font-display font-extrabold text-base sm:text-lg text-white">
              Install Android App / APK
            </h3>
          </div>
          <button
            type="button"
            onClick={() => setShowGuide(false)}
            aria-label="Close"
            className="w-9 h-9 rounded-xl glass-btn flex items-center justify-center text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isIOS ? (
          <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
            1. Tap the <strong>Share</strong> icon in Safari.<br />
            2. Scroll down and select <strong>Add to Home Screen</strong> to launch fullscreen like a native app.
          </p>
        ) : (
          <div className="space-y-3 text-xs sm:text-sm text-slate-200 leading-relaxed">
            <div className="p-3.5 rounded-xl glass-card space-y-2.5">
              <div className="font-bold text-emerald-300">1. Direct Install on Your Android (Works Now)</div>
              <p className="text-slate-300 text-xs leading-relaxed">
                Open this link directly in <strong>Android Chrome</strong> (signed into your Google account), then tap{' '}
                <strong>Install App</strong> or Chrome menu <strong>⋮ → Add to Home screen</strong>.
              </p>
              {liveAppUrl && (
                <>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      readOnly
                      value={liveAppUrl}
                      aria-label="Direct Chrome install URL"
                      onClick={(e) => e.currentTarget.select()}
                      className="flex-1 min-w-0 h-9 px-2.5 rounded-lg bg-slate-950/75 border border-white/15 text-[11px] font-mono-tabular text-sky-200 select-all focus:outline-none focus:border-amber-400/60"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(liveAppUrl)}
                      className="h-9 px-3 rounded-lg glass-btn flex items-center gap-1.5 text-xs font-semibold text-white cursor-pointer shrink-0"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-300" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 text-amber-300" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <a
                    href={liveAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[40px] px-3 rounded-xl glass-btn-amber text-slate-950 font-display font-extrabold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    <span>Open Fullscreen in Chrome</span>
                  </a>
                </>
              )}
            </div>

            <div className="p-3.5 rounded-xl glass-card space-y-2.5">
              <div className="font-bold text-sky-300">2. Export Signed .APK with PWABuilder</div>
              {isPrivatePreviewUrl ? (
                <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-400/35 flex items-start gap-2 text-[11px] text-amber-100 leading-relaxed">
                  <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>
                    Preview links require Google login, so PWABuilder shows &ldquo;Missing Manifest&rdquo;.{' '}
                    <strong>Publish the app first</strong> in AI Studio to get a public <code>.run.app</code> link, then
                    paste that public link into PWABuilder.
                  </span>
                </div>
              ) : (
                <p className="text-slate-300 text-xs leading-relaxed">
                  Manifest, icons, and offline service worker are active. Open PWABuilder below to generate your Android{' '}
                  <code>.apk</code> package.
                </p>
              )}

              <a
                href={
                  isPrivatePreviewUrl
                    ? 'https://www.pwabuilder.com/'
                    : `https://www.pwabuilder.com/?site=${encodeURIComponent(liveAppUrl)}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[38px] px-3 rounded-xl glass-btn flex items-center justify-center gap-1.5 text-xs font-semibold text-sky-200"
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span>Open PWABuilder</span>
              </a>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => setShowGuide(false)}
          className="w-full min-h-[44px] rounded-xl glass-cta text-white font-display font-extrabold text-sm tracking-wide uppercase cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  ) : null;

  return (
    <>
      {variant === 'skewed' ? (
        <button
          type="button"
          onClick={handleClick}
          className="pointer-events-auto group w-full min-h-[44px] rounded-xl glass-btn px-4 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="flex items-center gap-3">
            <Smartphone className="w-4 h-4 text-emerald-300 shrink-0" />
            <span className="font-display font-bold text-xs sm:text-sm tracking-wider uppercase text-white group-hover:text-amber-200">
              {isInstallable ? 'Install App' : 'Android / APK'}
            </span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 text-slate-300 group-hover:text-amber-200 shrink-0" />
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="pointer-events-auto min-h-[40px] flex items-center gap-1.5 px-3 py-1.5 rounded-xl glass-btn text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
        >
          <Smartphone className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          <span>{isInstallable ? 'Install App' : 'Android / App'}</span>
        </button>
      )}

      {modalNode && typeof document !== 'undefined' ? createPortal(modalNode, document.body) : null}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-3 left-3 z-50 px-3 py-1.5 rounded-xl glass-hud text-amber-300 text-xs font-bold shadow-lg pointer-events-none">
      Offline Mode · Cached Build Active
    </div>
  );
};
