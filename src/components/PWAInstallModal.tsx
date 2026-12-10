import {useState} from 'react';
import {
  CheckCircle2,
  Download,
  Laptop,
  Monitor,
  Smartphone,
  Tablet,
  X,
} from 'lucide-react';
import {usePWAInstall} from '../hooks/usePWAInstall';

interface Props {
  open: boolean;
  onClose: () => void;
}

export function PWAInstallModal({open, onClose}: Props) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [platformTab, setPlatformTab] = useState<'instant' | 'apk' | 'desktop'>('instant');
  const [installDone, setInstallDone] = useState(false);

  if (!open) return null;

  const handleInstallClick = async () => {
    const ok = await install();
    if (ok) setInstallDone(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Install &amp; Multi-Device Apps
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Phone · Tablet · Laptop · Windows &amp; macOS Desktop
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setPlatformTab('instant')}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                platformTab === 'instant'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Instant App Install
            </button>
            <button
              type="button"
              onClick={() => setPlatformTab('apk')}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                platformTab === 'apk'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Android APK Build
            </button>
            <button
              type="button"
              onClick={() => setPlatformTab('desktop')}
              className={`flex-1 px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                platformTab === 'desktop'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Windows &amp; Mac Desktop
            </button>
          </div>

          {platformTab === 'instant' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-center space-y-1.5">
                  <Smartphone className="w-5 h-5 mx-auto text-teal-700 dark:text-teal-400" />
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100">Android Phone</p>
                  <p className="text-[11px] text-slate-500">WebAPK Install</p>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-center space-y-1.5">
                  <Tablet className="w-5 h-5 mx-auto text-teal-700 dark:text-teal-400" />
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100">iPad &amp; Tablet</p>
                  <p className="text-[11px] text-slate-500">Home Screen App</p>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-center space-y-1.5">
                  <Laptop className="w-5 h-5 mx-auto text-teal-700 dark:text-teal-400" />
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100">macOS / Mac</p>
                  <p className="text-[11px] text-slate-500">Dock App</p>
                </div>
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 text-center space-y-1.5">
                  <Monitor className="w-5 h-5 mx-auto text-teal-700 dark:text-teal-400" />
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100">Windows PC</p>
                  <p className="text-[11px] text-slate-500">Desktop Window</p>
                </div>
              </div>

              {(isInstalled || installDone) ? (
                <div className="flex items-center gap-3 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <p className="text-sm">
                    Dentora Chamber is installed on this device and ready for offline-capable standalone launch.
                  </p>
                </div>
              ) : isInstallable ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      Ready to install on this device
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Installs a standalone app icon with offline caching and local device storage.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-teal-700 text-white text-sm font-medium hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-4 h-4" />
                    Install App Now
                  </button>
                </div>
              ) : isIOS ? (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Install on iPhone or iPad (Safari)
                  </p>
                  <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-1 list-decimal list-inside">
                    <li>Tap the <strong>Share</strong> icon in the Safari toolbar.</li>
                    <li>Scroll down and tap <strong>Add to Home Screen</strong>.</li>
                    <li>Tap <strong>Add</strong> to launch Dentora Chamber full-screen.</li>
                  </ol>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Browser Install Instructions
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    Open the Shared App URL in Chrome, Edge, or Safari outside the preview iframe and click the <strong>Install</strong> icon in the address bar (or <strong>File → Add to Dock</strong> on macOS Safari) to install directly on your phone, tablet, laptop, or desktop.
                  </p>
                </div>
              )}
            </div>
          )}

          {platformTab === 'apk' && (
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-900 text-xs text-teal-900 dark:text-teal-200 space-y-1">
                <p className="font-semibold">Free Automated .APK Build (No Android Studio Needed)</p>
                <p>
                  This project includes <code className="font-mono">.github/workflows/build-android-apk.yml</code>. Push this project to a free GitHub repository and open the <strong>Actions</strong> tab to download <code className="font-mono">dentora-chamber-android-apk</code> (<code className="font-mono">app-debug.apk</code>) directly to your Android phone or tablet.
                </p>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                Or build locally with <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">capacitor.config.ts</code>:
              </p>
              <pre className="p-3.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto leading-relaxed">
{`npm install
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug`}
              </pre>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Fastest option: Open the Shared App URL in Chrome on your Android phone or tablet and tap <strong>Install App</strong> to create a standalone home-screen app immediately for free.
              </p>
            </div>
          )}

          {platformTab === 'desktop' && (
            <div className="space-y-3">
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                This project includes <code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">electron/main.cjs</code> to package native Windows (<code className="font-mono text-xs">.exe</code>) and macOS (<code className="font-mono text-xs">.dmg</code>) desktop installers:
              </p>
              <pre className="p-3.5 rounded-xl bg-slate-900 text-slate-100 font-mono text-xs overflow-x-auto leading-relaxed">
{`npm install
npm run build
npm install -D electron electron-builder
npx electron electron/main.cjs          # Run locally
npx electron-builder --win --mac        # Output .exe and .dmg installers`}
              </pre>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                For instant zero-build desktop use, open this app in Edge or Chrome on Windows/Mac and choose <strong>Install Dentora Chamber</strong> from the address bar.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
