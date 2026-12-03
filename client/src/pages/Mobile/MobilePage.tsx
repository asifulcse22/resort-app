import { useState } from "react";
import {
  Smartphone,
  Terminal,
  ExternalLink,
  ShieldCheck,
  Zap,
  Bell,
  Camera,
  Copy,
  Check,
} from "lucide-react";

export default function MobilePage() {
  const [copiedCmd, setCopiedCmd] = useState<string | null>(null);

  function copyCode(text: string) {
    navigator.clipboard.writeText(text);
    setCopiedCmd(text);
    setTimeout(() => setCopiedCmd(null), 2000);
  }

  return (
    <div className="space-y-6 p-4 sm:p-6 md:p-8 max-w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-[#174D35] to-[#236B45] text-white shadow-xs">
            <Smartphone size={22} className="text-[#C99A45]" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-[#174D35]">Android Mobile App & APK</h1>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
                Phase 7 Configured
              </span>
            </div>
            <p className="text-sm text-gray-500">Capacitor native Android configuration, build scripts & PWA distribution</p>
          </div>
        </div>

        <a
          href="/manifest.json"
          target="_blank"
          className="flex items-center gap-2 rounded-xl border border-[#E1E9DF] bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-[#F5F7F1]"
        >
          <ExternalLink size={16} /> View PWA Manifest
        </a>
      </div>

      {/* Main Feature Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs space-y-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9DFC8] text-[#174D35]">
            <Zap size={20} />
          </div>
          <h3 className="font-bold text-[#174D35]">Native Performance</h3>
          <p className="text-xs text-gray-500 leading-relaxed">
            Built with modern Capacitor architecture. Provides native 60fps scrolling, instant hardware acceleration, and responsive mobile-first UI for resort managers and receptionists on the move.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs space-y-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9DFC8] text-[#174D35]">
            <Camera size={20} />
          </div>
          <h3 className="font-bold text-[#174D35]">Device Integrations</h3>
          <p className="text-xs text-gray-500 leading-relaxed">
            Direct access to smartphone camera for scanning National ID / passports during guest check-in, QR code receipt generation, and real-time offline caching for mangrove areas with spotty network.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E1E9DF] bg-white p-5 shadow-xs space-y-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E9DFC8] text-[#174D35]">
            <Bell size={20} />
          </div>
          <h3 className="font-bold text-[#174D35]">Push & Alerts</h3>
          <p className="text-xs text-gray-500 leading-relaxed">
            Instant native Android status bar notifications for VIP guest arrivals, online room booking inquiries, low kitchen stock alerts, and urgent room turn-around calls.
          </p>
        </div>
      </div>

      {/* App Specification Box */}
      <div className="rounded-2xl border border-[#E1E9DF] bg-white p-6 shadow-xs space-y-4">
        <h3 className="font-bold text-[#174D35] flex items-center gap-2">
          <ShieldCheck size={20} className="text-[#236B45]" />
          Android Package Specification
        </h3>

        <div className="grid grid-cols-2 gap-4 rounded-xl bg-[#F5F7F1] p-4 text-xs sm:grid-cols-4">
          <div>
            <span className="text-gray-400">Package Name / ID:</span>
            <p className="font-mono font-bold text-[#174D35]">com.resort360.sundarbans</p>
          </div>
          <div>
            <span className="text-gray-400">Target Platform:</span>
            <p className="font-bold text-[#174D35]">Android 7.0 - 15+ (API 24 - 35)</p>
          </div>
          <div>
            <span className="text-gray-400">Framework:</span>
            <p className="font-bold text-[#174D35]">Capacitor 7 + React 19 + Vite</p>
          </div>
          <div>
            <span className="text-gray-400">Build Target:</span>
            <p className="font-mono font-bold text-[#236B45]">app-debug.apk / release.aab</p>
          </div>
        </div>
      </div>

      {/* APK Compilation Instructions */}
      <div className="rounded-2xl border border-[#E1E9DF] bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-[#174D35] flex items-center gap-2">
              <Terminal size={18} className="text-[#236B45]" />
              How to Build Android APK (One-Command Build)
            </h3>
            <p className="text-xs text-gray-500">Run the automated build script on your development PC or server</p>
          </div>
        </div>

        <div className="space-y-3">
          {/* Step 1 */}
          <div className="rounded-xl border border-[#E1E9DF] bg-gray-900 p-4 text-white">
            <div className="flex items-center justify-between pb-2 text-xs text-gray-400 border-b border-gray-800">
              <span>Step 1: Automated Build Script</span>
              <button
                onClick={() => copyCode("bash scripts/build-apk.sh")}
                className="flex items-center gap-1 hover:text-white"
              >
                {copiedCmd === "bash scripts/build-apk.sh" ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                <span>{copiedCmd === "bash scripts/build-apk.sh" ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <code className="mt-2 block overflow-x-auto font-mono text-xs text-emerald-400 break-all sm:break-normal">
              bash scripts/build-apk.sh
            </code>
          </div>

          {/* Step 2 */}
          <div className="rounded-xl border border-[#E1E9DF] bg-gray-900 p-4 text-white">
            <div className="flex items-center justify-between pb-2 text-xs text-gray-400 border-b border-gray-800">
              <span>Step 2: Or Open in Android Studio</span>
              <button
                onClick={() => copyCode("npx cap open android")}
                className="flex items-center gap-1 hover:text-white"
              >
                {copiedCmd === "npx cap open android" ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                <span>{copiedCmd === "npx cap open android" ? "Copied" : "Copy"}</span>
              </button>
            </div>
            <code className="mt-2 block overflow-x-auto font-mono text-xs text-emerald-400 break-all sm:break-normal">
              npx cap sync android && npx cap open android
            </code>
          </div>
        </div>

        <div className="rounded-xl bg-amber-50 p-4 text-xs text-amber-800 border border-amber-200">
          <strong>Tip for Direct Phone Installation:</strong> Once compiled, the APK will be located at:
          <br />
          <code className="mt-1 inline-block max-w-full break-all font-mono font-bold text-amber-900">
            android/app/build/outputs/apk/debug/app-debug.apk
          </code>
          <br />
          You can transfer this file to any Android phone via WhatsApp, Google Drive, or USB cable, tap to install, and enjoy Resort360 on Android!
        </div>
      </div>
    </div>
  );
}
