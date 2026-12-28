import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity, Apple, AppWindow, ArrowRight, Battery, Calendar, Camera, Check, ChevronLeft,
  Chrome, Clock, Copy, Eraser, Gauge, Home, Image as ImageIcon, Instagram, Languages, Link2, LogOut, Mail,
  MapPin, MessageCircle, Mic, MicOff, Monitor, Moon, Music, Navigation,
  NotebookPen, Play, Plus, RefreshCw, RotateCcw, Search, Send, Settings, Signal, Smartphone, Square,
  Sun, Trash2, Volume2, Wifi, Youtube, Zap, Eye, EyeOff,
} from "lucide-react";
import appIconUrl from "./assets/zyro-icon.webp";

/* ---------------- types & data ----------------
   Option 8 White Editorial Luxury palette only — final color lock:
   pure white #FFFFFF · off-white #FAFAFA · soft white panel #F5F5F4
   charcoal black #111111 · graphite #2B2B2B · silver gray #8A8A8A
   platinum border #E3E3E0 · light silver accent #C7C7C2
   No creamy/yellow/warm tint, and no cyan, violet, blue gradients, neon, or gold. */

const WHITE = "#FFFFFF";
const OFF_WHITE = "#FAFAFA";
const SOFT_PANEL = "#F5F5F4";
const CHARCOAL = "#111111";
const GRAPHITE = "#2B2B2B";
const SILVER = "#8A8A8A";
const PLATINUM = "#E3E3E0";
const LIGHT_SILVER = "#C7C7C2";
const SECONDARY = "#666666";
const ON_DARK_MUTED = "#BDBDB8";

type DeviceId = "android" | "iphone" | "windows" | "mac";
type AiState = "Idle" | "Watching" | "Thinking" | "Acting";

interface DeviceInfo {
  id: DeviceId;
  label: string;
  kind: "phone" | "laptop";
  capability: string;
  accessLabel: string;
  accessHint: string;
  install: string;
}

const DEVICES: DeviceInfo[] = [
  {
    id: "android", label: "Android", kind: "phone",
    capability: "Full control on Android — Zyro can tap, swipe and type in your apps through Accessibility. Say it. Zyro does it.",
    accessLabel: "Enable ZYRO Controls",
    accessHint: "Settings → Accessibility → ZYRO Controls",
    install: "Android: open this page in Chrome, tap the three-dot menu, then “Install app” / “Add to Home screen”.",
  },
  {
    id: "iphone", label: "iPhone", kind: "phone",
    capability: "On iPhone, Zyro shares your screen and guides you by voice, step by step. Apple does not allow any app to auto-tap inside other apps — so you stay the hands, Zyro is the eyes and voice.",
    accessLabel: "Allow screen broadcast",
    accessHint: "Control Centre → Screen Recording → ZYRO",
    install: "iPhone / iPad: open in Safari, tap Share, then “Add to Home Screen”.",
  },
  {
    id: "windows", label: "Windows", kind: "laptop",
    capability: "Full control on Windows — after you grant screen permission, Zyro can click, type and move between windows for you.",
    accessLabel: "Allow screen control",
    accessHint: "Windows Settings → Privacy → Screen capture",
    install: "Windows: open in Chrome or Edge and click the install icon in the address bar.",
  },
  {
    id: "mac", label: "Mac", kind: "laptop",
    capability: "Full control on Mac — after you grant Screen Recording permission, Zyro can click, type and move between apps for you.",
    accessLabel: "Allow Screen Recording",
    accessHint: "System Settings → Privacy & Security → Screen Recording",
    install: "Mac: open in Chrome and click the install icon in the address bar, or use Safari → File → Add to Dock.",
  },
];

interface DemoApp {
  id: string;
  name: string;
  icon: React.ReactNode;
  tile: string;
  fg: string;
}

/* white / off-white tiles with charcoal and silver icons only */
const APPS: DemoApp[] = [
  { id: "instagram", name: "Instagram", icon: <Instagram size={25} />, tile: WHITE, fg: CHARCOAL },
  { id: "whatsapp", name: "WhatsApp", icon: <MessageCircle size={25} />, tile: SOFT_PANEL, fg: GRAPHITE },
  { id: "chrome", name: "Chrome", icon: <Chrome size={25} />, tile: WHITE, fg: CHARCOAL },
  { id: "maps", name: "Maps", icon: <MapPin size={25} />, tile: SOFT_PANEL, fg: SILVER },
  { id: "gallery", name: "Gallery", icon: <ImageIcon size={25} />, tile: WHITE, fg: GRAPHITE },
  { id: "settings", name: "Settings", icon: <Settings size={25} />, tile: SOFT_PANEL, fg: CHARCOAL },
  { id: "youtube", name: "YouTube", icon: <Youtube size={25} />, tile: WHITE, fg: CHARCOAL },
  { id: "gmail", name: "Gmail", icon: <Mail size={25} />, tile: SOFT_PANEL, fg: GRAPHITE },
  { id: "calendar", name: "Calendar", icon: <Calendar size={25} />, tile: WHITE, fg: SILVER },
  { id: "camera", name: "Camera", icon: <Camera size={25} />, tile: SOFT_PANEL, fg: CHARCOAL },
  { id: "notes", name: "Notes", icon: <NotebookPen size={25} />, tile: WHITE, fg: GRAPHITE },
  { id: "music", name: "Music", icon: <Music size={25} />, tile: SOFT_PANEL, fg: SILVER },
];

const CHIPS = [
  "Open Instagram and make a story",
  "Message Mom on WhatsApp: I reached home",
  "Search Hyderabad weather",
  "Open Maps and go to Ameerpet",
  "Take a selfie in Camera",
];

/* agent pens: charcoal, silver and white only
   (white / light silver edge the captions on the charcoal caption bar;
    charcoal / silver draw on the white home screen) */
const PEN = { charcoal: CHARCOAL, silver: SILVER, light: LIGHT_SILVER, white: WHITE };

type VoiceLang = "en-IN" | "te-IN" | "hi-IN";
const VOICE_LANGS: Array<{ code: VoiceLang; label: string }> = [
  { code: "en-IN", label: "English" },
  { code: "te-IN", label: "తెలుగు" },
  { code: "hi-IN", label: "हिंदी" },
];

/* demo pairing — a paired entry in My Devices (not a real connection) */
interface PairedDevice {
  id: string;
  name: string;
  type: DeviceId;
  battery: number;
  lastSeen: string;
}

const PAIR_STEPS: Record<DeviceId, string[]> = {
  android: [
    "Install ZYRO on your Android phone — Chrome → three-dot menu → “Install app” — or just open ZYRO there.",
    "On the phone, tap Pair a device.",
    "Enter the 6-digit code above before it expires.",
  ],
  iphone: [
    "Add ZYRO to your iPhone — Safari → Share → “Add to Home Screen” — or just open ZYRO there.",
    "On the iPhone, tap Pair a device.",
    "Enter the 6-digit code above before it expires.",
  ],
  windows: [
    "Open ZYRO on your Windows PC in Chrome or Edge (install icon in the address bar to install it).",
    "On the PC, click Pair a device.",
    "Enter the 6-digit code above before it expires.",
  ],
  mac: [
    "Open ZYRO on your Mac in Chrome (install icon in the address bar) or Safari → File → Add to Dock.",
    "On the Mac, click Pair a device.",
    "Enter the 6-digit code above before it expires.",
  ],
};

interface SpeechResultEvent {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; length: number; [index: number]: { transcript: string } }>;
}
interface SpeechRec {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechResultEvent) => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface LogEntry { id: string; time: string; text: string; }
interface Caption { text: string; color: string; key: number; }
interface Step { n: number; total: number; label: string; }

function nowTime() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}
function fmtClock(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/* ---------------- records API (shared activity log) ---------------- */

async function api(action: string, args: Record<string, unknown>) {
  const res = await fetch("actions", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, args }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.error) throw new Error(json.error || `Request failed (${res.status})`);
  return json.data;
}

/* ---------------- small components ---------------- */

function Toggle({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} aria-label={label} onClick={onClick}
      className="cut-sm press relative h-7 w-[52px] shrink-0"
      style={{
        background: on ? "var(--primary-bg)" : "var(--line)",
        border: "1px solid var(--line-strong)",
        boxShadow: "inset 0 1px 4px rgba(17,17,17,.18)",
      }}
    >
      <span
        className="absolute top-[3px] h-[22px] w-[22px] shadow"
        style={{
          left: on ? "27px" : "3px",
          background: on ? "var(--primary-ink)" : WHITE,
          border: `1px solid ${PLATINUM}`,
          clipPath: "polygon(5px 0,100% 0,100% calc(100% - 5px),calc(100% - 5px) 100%,0 100%,0 5px)",
          transition: "left .14s cubic-bezier(.2,.9,.3,1.3)",
        }}
      />
    </button>
  );
}

/* Final selected official ZYRO app icon: black square, only a flat matte
   silver Z centered, thin flat silver border, no text. Shown exactly as
   provided — no recolor, no 3D shine, no added effects. Crisp rounded
   app-icon corners; its own thin silver border keeps it visible on both
   the white (light) and near-black (dark) header and footer. */
function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <img
      src={appIconUrl}
      alt="ZYRO app icon"
      width={size}
      height={size}
      draggable={false}
      className="block shrink-0 select-none"
      style={{
        width: size,
        height: size,
        aspectRatio: "1 / 1",
        objectFit: "cover",
        borderRadius: Math.round(size * 0.22),
        background: CHARCOAL,
        boxShadow: "none",
      }}
    />
  );
}

function Waveform({ active, color = SILVER }: { active: boolean; color?: string }) {
  const heights = [10, 16, 22, 14, 19, 11];
  return (
    <span className="flex h-[22px] items-center gap-[3px]" aria-hidden="true">
      {heights.map((h, i) => (
        <span
          key={i}
          className={active ? "wave-bar w-[3px]" : "wave-idle w-[3px]"}
          style={{
            height: h,
            background: active ? color : "var(--muted)",
            opacity: active ? 1 : 0.45,
            animationDelay: `${i * 0.09}s`,
          }}
        />
      ))}
    </span>
  );
}

function HudStat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="flex flex-col leading-none">
      <span className="label-caps" style={{ color: "var(--on-header-muted)" }}>{label}</span>
      <span className="font-hud mt-1 text-[13px] font-bold tabular-nums" style={{ color: "var(--on-header)" }}>{children}</span>
    </span>
  );
}

/* ---------------- in-app demo screens ---------------- */

function AppScreen({ appId, typed, flash }: { appId: string; typed: string; flash: boolean }) {
  const app = APPS.find((a) => a.id === appId);
  if (appId === "instagram") {
    return (
      <div className="screen-in absolute inset-0 flex flex-col" style={{ background: WHITE, color: CHARCOAL }}>
        <div className="flex items-center justify-between px-4 pt-12">
          <span className="text-sm font-semibold">Your story</span>
          <span className="px-2.5 py-1 text-[11px] font-bold tracking-widest" style={{ background: SOFT_PANEL, color: GRAPHITE, border: `1px solid ${PLATINUM}` }}>Aa · MUSIC · FX</span>
        </div>
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <div className="flex h-24 w-24 items-center justify-center border-2 border-dashed" style={{ borderColor: SILVER, background: OFF_WHITE, clipPath: "polygon(16px 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%,0 16px)" }}>
            <Camera size={34} />
          </div>
          <p className="font-display text-2xl font-bold italic">Good morning!</p>
          <p className="px-3 py-1 text-xs font-medium" style={{ background: CHARCOAL, color: WHITE }}>Hyderabad · 32° Sunny</p>
        </div>
        <div className="px-4 pb-16">
          <div className="flex items-center gap-2">
            <span className="min-w-0 flex-1 truncate border px-4 py-2.5 text-sm" style={{ borderColor: PLATINUM, background: OFF_WHITE }}>
              {typed || "Add a caption…"}
              {typed && <span className="caret-blink">|</span>}
            </span>
            <span className="cut-sm px-4 py-2.5 text-sm font-bold" style={{ background: CHARCOAL, color: WHITE }}>Share</span>
          </div>
        </div>
      </div>
    );
  }
  if (appId === "whatsapp") {
    return (
      <div className="screen-in absolute inset-0 flex flex-col" style={{ background: OFF_WHITE }}>
        <div className="flex items-center gap-3 px-4 pb-3 pt-12" style={{ background: CHARCOAL, color: WHITE }}>
          <span className="cut-sm flex h-9 w-9 items-center justify-center font-bold" style={{ background: WHITE, color: CHARCOAL }}>M</span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold">Mom</span>
            <span className="block text-[11px]" style={{ color: LIGHT_SILVER }}>online</span>
          </span>
        </div>
        <div className="flex flex-1 flex-col gap-2 px-4 py-4">
          <p className="max-w-[75%] self-start rounded-lg rounded-tl-none px-3 py-2 text-sm shadow-sm" style={{ background: WHITE, color: CHARCOAL, border: `1px solid ${PLATINUM}` }}>Did you reach?</p>
          {typed && (
            <p className="max-w-[80%] self-end rounded-lg rounded-tr-none px-3 py-2 text-sm shadow-sm [overflow-wrap:anywhere]" style={{ background: CHARCOAL, color: WHITE }}>
              {typed}<span className="caret-blink">|</span>
            </p>
          )}
        </div>
        <div className="px-4 pb-16">
          <div className="flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm shadow-sm" style={{ background: WHITE, color: SECONDARY, border: `1px solid ${PLATINUM}` }}>
            <span className="flex-1 truncate">{typed ? "Ready to send" : "Message"}</span>
            <Send size={16} style={{ color: CHARCOAL }} />
          </div>
        </div>
      </div>
    );
  }
  if (appId === "chrome") {
    return (
      <div className="screen-in absolute inset-0 flex flex-col" style={{ background: WHITE, color: CHARCOAL }}>
        <div className="px-4 pt-12">
          <div className="flex items-center gap-2 border px-4 py-2.5 shadow-sm" style={{ borderColor: PLATINUM, background: OFF_WHITE }}>
            <Search size={16} className="shrink-0" style={{ color: SECONDARY }} />
            <span className="truncate text-sm">{typed || "Search Google"}{typed && <span className="caret-blink">|</span>}</span>
          </div>
        </div>
        <div className="flex-1 overflow-hidden px-4 py-4">
          <div className="cut p-5 shadow-lg" style={{ background: CHARCOAL, color: WHITE, border: `1px solid ${SILVER}` }}>
            <p className="flex items-center gap-2 text-sm font-medium"><Sun size={18} style={{ color: LIGHT_SILVER }} /> Hyderabad</p>
            <p className="font-display text-6xl font-bold leading-none">32°</p>
            <p className="mt-1 text-sm" style={{ color: LIGHT_SILVER }}>Sunny · Feels like 34° · H 35° L 24°</p>
            <div className="mt-4 flex justify-between gap-1 text-center text-xs">
              {["Now 32°", "1 PM 33°", "2 PM 34°", "3 PM 34°", "4 PM 33°"].map((h) => (
                <span key={h} className="px-2 py-1.5" style={{ background: "rgba(255,255,255,.16)" }}>{h}</span>
              ))}
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed" style={{ color: SECONDARY }}>
            Clear skies through the afternoon, light breeze from the west. A good day to be out before 5 PM.
          </p>
        </div>
      </div>
    );
  }
  if (appId === "maps") {
    return (
      <div className="screen-in absolute inset-0 flex flex-col" style={{ background: OFF_WHITE, color: CHARCOAL }}>
        <div className="px-4 pt-12">
          <div className="flex items-center gap-2 px-4 py-2.5 shadow" style={{ background: WHITE, border: `1px solid ${PLATINUM}` }}>
            <MapPin size={16} className="shrink-0" style={{ color: CHARCOAL }} />
            <span className="truncate text-sm font-medium">{typed || "Where to?"}{typed && <span className="caret-blink">|</span>}</span>
          </div>
        </div>
        <div className="flex-1 overflow-hidden px-4 py-4">
          <div className="cut p-5 shadow" style={{ background: WHITE, border: `1px solid ${PLATINUM}` }}>
            <p className="font-display flex items-center gap-2 text-xl font-bold"><Navigation size={20} style={{ color: CHARCOAL }} /> Ameerpet</p>
            <p className="mt-1 text-sm" style={{ color: SECONDARY }}>18 min · 6.4 km · Light traffic</p>
            <ol className="mt-4 space-y-3 text-sm">
              {["Head north on the main road", "Turn right at the metro station", "Continue straight for 2 km", "Arrive at Ameerpet, on your left"].map((s, i) => (
                <li key={s} className="flex gap-3">
                  <span className="cut-sm flex h-6 w-6 shrink-0 items-center justify-center text-xs font-bold" style={{ background: SOFT_PANEL, color: CHARCOAL, border: `1px solid ${PLATINUM}` }}>{i + 1}</span>
                  <span>{s}</span>
                </li>
              ))}
            </ol>
            <span className="cut-btn mt-5 inline-block px-5 py-2.5 text-sm font-bold" style={{ background: CHARCOAL, color: WHITE, border: `1px solid ${SILVER}` }}>Start</span>
          </div>
        </div>
      </div>
    );
  }
  if (appId === "camera") {
    return (
      <div className="screen-in absolute inset-0 flex flex-col" style={{ background: CHARCOAL }}>
        <div className="relative flex-1" style={{ background: `radial-gradient(ellipse at 50% 38%, ${WHITE} 0%, ${OFF_WHITE} 36%, ${PLATINUM} 72%, ${LIGHT_SILVER} 100%)` }}>
          <div className="absolute left-1/2 top-[38%] h-44 w-36 -translate-x-1/2 -translate-y-1/2 rounded-[50%] border-2 border-dashed" style={{ borderColor: CHARCOAL }} />
          <p className="absolute left-1/2 top-[12%] -translate-x-1/2 whitespace-nowrap px-3 py-1 text-xs font-medium" style={{ background: "rgba(17,17,17,.85)", color: WHITE }}>Face detected — smile</p>
          {flash && <div className="flash-pop absolute inset-0" style={{ background: WHITE }} />}
        </div>
        <div className="flex items-center justify-center gap-8 pb-16 pt-4">
          <span className="h-10 w-10" style={{ background: "rgba(255,255,255,.22)" }} />
          <span className="flex h-16 w-16 items-center justify-center rounded-full border-4" style={{ borderColor: WHITE }}>
            <span className="h-12 w-12 rounded-full" style={{ background: WHITE }} />
          </span>
          <span className="flex h-10 w-10 items-center justify-center" style={{ background: "rgba(255,255,255,.22)", color: WHITE }}><Camera size={18} /></span>
        </div>
      </div>
    );
  }
  if (appId === "youtube") {
    return (
      <div className="screen-in absolute inset-0 flex flex-col" style={{ background: WHITE, color: CHARCOAL }}>
        <p className="font-display px-4 pt-12 text-xl font-bold">YouTube</p>
        <div className="flex-1 space-y-4 overflow-hidden px-4 py-4">
          {[
            [SOFT_PANEL, CHARCOAL, "Morning raga — live session"],
            [OFF_WHITE, GRAPHITE, "Hyderabad street food walk"],
            [CHARCOAL, WHITE, "Learn photography in 10 minutes"],
          ].map(([bg, fg, title]) => (
            <div key={title}>
              <div className="cut-sm flex h-20 items-center justify-center shadow sm:h-28" style={{ background: bg, color: fg, border: `1px solid ${PLATINUM}` }}>
                <Play size={34} fill="currentColor" />
              </div>
              <p className="mt-2 text-sm font-medium">{title}</p>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (appId === "settings") {
    return (
      <div className="screen-in absolute inset-0 flex flex-col" style={{ background: OFF_WHITE, color: CHARCOAL }}>
        <p className="font-display px-4 pt-12 text-xl font-bold">Settings</p>
        <div className="flex-1 space-y-2 overflow-hidden px-4 py-4">
          {["Wi-Fi — Connected", "Bluetooth — On", "Display — Brightness 70%", "Sound — Ring volume", "Accessibility — ZYRO Controls on", "Battery — 82%"].map((row) => (
            <p key={row} className="border px-4 py-2.5 text-sm shadow-sm" style={{ borderColor: PLATINUM, background: WHITE }}>{row}</p>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="screen-in absolute inset-0 flex flex-col" style={{ background: WHITE, color: CHARCOAL }}>
      <div className="flex items-center gap-3 px-4 pt-12">
        <span className="cut-sm flex h-11 w-11 items-center justify-center shadow" style={{ background: app?.tile, color: app?.fg, border: `1px solid ${PLATINUM}` }}>{app?.icon}</span>
        <p className="font-display text-xl font-bold">{app?.name}</p>
      </div>
      <div className="flex-1 space-y-2 overflow-hidden px-4 py-5">
        {["Welcome back", "Picked for you", "Recent activity", "Suggestions"].map((row) => (
          <p key={row} className="border px-4 py-3 text-sm shadow-sm" style={{ borderColor: PLATINUM, background: OFF_WHITE }}>{row}</p>
        ))}
        {typed && <p className="px-4 py-3.5 text-sm [overflow-wrap:anywhere]" style={{ background: SOFT_PANEL, borderLeft: `3px solid ${CHARCOAL}` }}>{typed}<span className="caret-blink">|</span></p>}
      </div>
    </div>
  );
}

/* ---------------- main app ---------------- */

export default function App() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  /* premium splash: "in" → auto-dismiss / tap-to-skip → "out" (fade) → gone */
  const [splash, setSplash] = useState<"in" | "out" | null>("in");
  const [splashKey, setSplashKey] = useState(0);

  useEffect(() => {
    if (splash !== "in") return;
    const id = window.setTimeout(() => setSplash("out"), 1200);
    return () => window.clearTimeout(id);
  }, [splash, splashKey]);

  useEffect(() => {
    if (splash !== "out") return;
    const id = window.setTimeout(() => setSplash(null), 340);
    return () => window.clearTimeout(id);
  }, [splash]);

  const dismissSplash = () => {
    if (splash === "in") setSplash("out");
  };

  const replaySplash = () => {
    setSplashKey((k) => k + 1);
    setSplash("in");
  };
  /* welcome / demo-login flow: splash → welcome → main app.
     Once entered, welcome is skipped for the rest of the session
     (including after a splash replay) until sign out. Name/email are
     remembered in session state so returning shows them prefilled. */
  const [entered, setEntered] = useState(false);
  const [user, setUser] = useState<{ name: string; email: string; guest: boolean } | null>(null);
  const [nameInput, setNameInput] = useState("");
  const [emailInput, setEmailInput] = useState("");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState<string[]>(["", "", "", "", "", ""]);
  const [otpSent, setOtpSent] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authNote, setAuthNote] = useState<string | null>(null);
  const identifier = nameInput.trim();
  const isEmailId = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(identifier);
  const mobileDigits = identifier.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  const isMobileId = /^\d{10}$/.test(mobileDigits);
  const [welcomeError, setWelcomeError] = useState<string | null>(null);
  const showWelcome = splash === null && !entered;

  /* Connect Device (demo pairing): Splash → Welcome/Guest → Connect → main.
     Reopenable anytime from the header or My Devices; Skip goes to main. */
  const [connectOpen, setConnectOpen] = useState(false);
  const [pairType, setPairType] = useState<DeviceId>("android");
  const [pairCode, setPairCode] = useState<string | null>(null);
  const [codeSeconds, setCodeSeconds] = useState(0);
  const [codeCopied, setCodeCopied] = useState(false);
  const [myDevices, setMyDevices] = useState<PairedDevice[]>([]);
  const showConnect = splash === null && connectOpen;

  const [deviceId, setDeviceId] = useState<DeviceId>("android");
  const device = DEVICES.find((d) => d.id === deviceId) ?? DEVICES[0];
  const isPhone = device.kind === "phone";
  const pairInfo = DEVICES.find((d) => d.id === pairType) ?? DEVICES[0];
  const codeExpired = !!pairCode && codeSeconds <= 0;

  const [signedIn, setSignedIn] = useState(false);
  const [accessOn, setAccessOn] = useState(false);
  const [micPerm, setMicPerm] = useState(false);
  const [screenPerm, setScreenPerm] = useState(false);
  const [limit, setLimit] = useState(60);
  const [running, setRunning] = useState(false);
  const [remaining, setRemaining] = useState(60 * 60);

  const [aiState, setAiState] = useState<AiState>("Idle");
  const [latency, setLatency] = useState(28);
  const [step, setStep] = useState<Step | null>(null);

  const [screen, setScreen] = useState<string>("home");
  const [caption, setCaption] = useState<Caption | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [tapping, setTapping] = useState(false);
  const [penTarget, setPenTarget] = useState<{ x: number; y: number; color: string } | null>(null);
  const [typed, setTyped] = useState("");
  const [flash, setFlash] = useState(false);
  const [busy, setBusy] = useState(false);

  const [command, setCommand] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [sharing, setSharing] = useState(false);
  const [micLive, setMicLive] = useState(false);
  const [micMuted, setMicMuted] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<VoiceLang>("en-IN");
  const [clock, setClock] = useState(nowTime().slice(0, 5));

  const timers = useRef<number[]>([]);
  const typeTimer = useRef<number | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const shareStream = useRef<MediaStream | null>(null);
  const micStream = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRec | null>(null);
  const logSeq = useRef(0);
  const codeInputRef = useRef<HTMLInputElement | null>(null);

  const later = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    if (typeTimer.current) { window.clearInterval(typeTimer.current); typeTimer.current = null; }
  }, []);

  const addLog = useCallback((text: string, persist = true) => {
    logSeq.current += 1;
    const entry: LogEntry = { id: `local-${logSeq.current}-${Date.now()}`, time: nowTime(), text };
    setLog((prev) => [entry, ...prev].slice(0, 80));
    if (persist) {
      api("records.create", {
        collection: "activity",
        value: { text, time: entry.time },
        idempotency_key: `log-${Date.now()}-${logSeq.current}`,
      }).catch(() => { /* preview / offline: entry stays in this session only */ });
    }
  }, []);

  /* load shared activity log */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api("records.list", { collection: "activity", limit: 50 });
        if (cancelled || !data?.records) return;
        const entries: LogEntry[] = data.records
          .map((r: { id: string; value: { text?: string; time?: string } }) => ({
            id: r.id,
            time: r.value?.time ?? "",
            text: r.value?.text ?? "",
          }))
          .filter((e: LogEntry) => e.text)
          .reverse();
        if (entries.length) {
          setLog((prev) => {
            const seen = new Set(prev.map((e) => e.id));
            return [...prev, ...entries.filter((e) => !seen.has(e.id))].slice(0, 80);
          });
        }
      } catch { /* records API unavailable in preview — session log still works */ }
    })();
    return () => { cancelled = true; };
  }, []);

  /* load shared My Devices list (demo pairing entries) */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await api("records.list", { collection: "devices", limit: 50 });
        if (cancelled || !data?.records) return;
        const entries: PairedDevice[] = data.records
          .map((r: { id: string; value: { name?: string; type?: DeviceId; battery?: number; lastSeen?: string } }) => ({
            id: r.id,
            name: r.value?.name ?? "",
            type: (DEVICES.some((d) => d.id === r.value?.type) ? r.value?.type : "android") as DeviceId,
            battery: typeof r.value?.battery === "number" ? r.value.battery : 80,
            lastSeen: r.value?.lastSeen ?? "Just now",
          }))
          .filter((e: PairedDevice) => e.name)
          .reverse();
        if (entries.length) {
          setMyDevices((prev) => {
            const seen = new Set(prev.map((e) => e.id));
            return [...prev, ...entries.filter((e) => !seen.has(e.id))];
          });
        }
      } catch { /* records API unavailable in preview — session list still works */ }
    })();
    return () => { cancelled = true; };
  }, []);

  /* pairing-code 2-minute countdown */
  useEffect(() => {
    if (!connectOpen || !pairCode || codeSeconds <= 0) return;
    const id = window.setInterval(() => setCodeSeconds((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [connectOpen, pairCode, codeSeconds > 0]);

  /* re-attach the live share after a device-tab switch remounts the frame */
  useEffect(() => {
    if (sharing && videoRef.current && shareStream.current) {
      videoRef.current.srcObject = shareStream.current;
    }
  }, [sharing, deviceId]);

  /* status-bar clock */
  useEffect(() => {
    const id = window.setInterval(() => setClock(nowTime().slice(0, 5)), 20000);
    return () => window.clearInterval(id);
  }, []);

  /* live latency readout */
  useEffect(() => {
    const id = window.setInterval(() => {
      setLatency((prev) => {
        const drift = Math.round((Math.random() - 0.5) * 18);
        return Math.min(64, Math.max(14, prev + drift));
      });
    }, 1100);
    return () => window.clearInterval(id);
  }, []);

  /* session countdown */
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          window.clearInterval(id);
          setRunning(false);
          stopListening();
          clearTimers();
          setCaption({ text: "Session time is up. Thanks for using Zyro!", color: PEN.white, key: Date.now() });
          setBusy(false);
          setStep(null);
          setAiState("Idle");
          addLog("Session ended — time limit reached");
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, addLog, clearTimers]);

  useEffect(() => () => {
    clearTimers();
    try { recognitionRef.current?.stop(); } catch { /* already stopped */ }
    shareStream.current?.getTracks().forEach((t) => t.stop());
    micStream.current?.getTracks().forEach((t) => t.stop());
  }, [clearTimers]);

  /* ---------- session controls ---------- */

  const canStart = signedIn && accessOn;

  function startSession() {
    setRemaining(limit * 60);
    setRunning(true);
    setNotice(null);
    setAiState("Watching");
    setCaption({ text: `Zyro here — I'm watching your ${device.label} screen. Say it, I'll do it.`, color: PEN.white, key: Date.now() });
    addLog(`Zyro session started on ${device.label} (${limit} min limit)`);
  }

  function stopSession(reason = "Session stopped") {
    stopListening();
    clearTimers();
    setRunning(false);
    setBusy(false);
    setCaption(null);
    setCursor(null);
    setPenTarget(null);
    setTapping(false);
    setTyped("");
    setStep(null);
    setAiState("Idle");
    addLog(reason);
  }

  /* ---------- welcome / demo login (no password, no real account) ---------- */

  const API = "http://localhost:4000/api";
  async function authFetch(path: string, body: unknown) {
    const res = await fetch(API + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Something went wrong. Try again.");
    return data;
  }
  function finishLogin(name: string, email: string, token?: string) {
    if (token) localStorage.setItem("zyro_token", token);
    localStorage.setItem("zyro_user", JSON.stringify({ name, email }));
    setWelcomeError(null);
    setUser({ name, email, guest: false });
    setSignedIn(true);
    setEntered(true);
    openConnect();
    setCaption({ text: `Welcome, ${name} \u2014 say it, Zyro does it.`, color: PEN.white, key: Date.now() });
    addLog(`Signed in as ${name}`);
  }

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const t = q.get("token");
    if (t) {
      finishLogin(q.get("name") || "Zyro user", q.get("email") || "", t);
      window.history.replaceState({}, "", window.location.pathname);
      return;
    }
    try {
      const saved = JSON.parse(localStorage.getItem("zyro_user") || "null");
      if (saved && localStorage.getItem("zyro_token")) finishLogin(saved.name, saved.email);
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function continueWithDetails() {
    setWelcomeError(null); setAuthNote(null);
    if (!isEmailId && !isMobileId) { setWelcomeError("Enter a valid email or a 10-digit mobile number."); return; }
    setAuthBusy(true);
    try {
      if (isEmailId) {
        if (passwordInput.length < 6) { setWelcomeError("Password must be at least 6 characters."); return; }
        const data = await authFetch("/auth/email", { email: identifier.toLowerCase(), password: passwordInput });
        finishLogin(data.user.name, data.user.email, data.token);
      } else if (!otpSent) {
        const data = await authFetch("/auth/otp/send", { mobile: mobileDigits });
        setOtpSent(true);
        setAuthNote(data.devOtp ? `OTP sent. Local test OTP: ${data.devOtp}` : "OTP sent to your mobile number.");
      } else {
        const code = otp.join("");
        if (code.length !== 6) { setWelcomeError("Enter the 6-digit OTP."); return; }
        const data = await authFetch("/auth/otp/verify", { mobile: mobileDigits, otp: code });
        finishLogin(data.user.name, data.user.email || mobileDigits, data.token);
      }
    } catch (e) {
      setWelcomeError(e instanceof Error ? e.message : "Login failed. Is the server running on port 4000?");
    } finally { setAuthBusy(false); }
  }

  function continueAsGuest() {
    setWelcomeError(null);
    setUser({ name: "Guest", email: "", guest: true });
    setSignedIn(true);
    setEntered(true);
    openConnect();
    setCaption({ text: "Welcome, Guest — say it, Zyro does it.", color: PEN.white, key: Date.now() });
    addLog("Continued as Guest (demo login)");
  }

  function signOutToWelcome() {
    localStorage.removeItem("zyro_token"); localStorage.removeItem("zyro_user");
    if (running) stopSession("Session stopped — signed out");
    setSignedIn(false);
    setWelcomeError(null);
    setConnectOpen(false);
    setEntered(false);
    addLog("Signed out — back to welcome");
  }

  function switchDevice(id: DeviceId) {
    if (id === deviceId) return;
    clearTimers();
    setBusy(false);
    setCaption(null);
    setCursor(null);
    setPenTarget(null);
    setScreen("home");
    setTyped("");
    setStep(null);
    setAiState(running ? "Watching" : "Idle");
    setDeviceId(id);
    const d = DEVICES.find((x) => x.id === id);
    addLog(`Switched device to ${d?.label}`);
  }

  /* ---------- Connect Device (demo pairing) ---------- */

  function generatePairCode() {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setPairCode(code);
    setCodeSeconds(120);
    setCodeCopied(false);
    return code;
  }

  function openConnect() {
    setPairType(deviceId);
    generatePairCode();
    setConnectOpen(true);
    addLog("Connect Device opened — demo pairing");
  }

  function skipConnect() {
    setConnectOpen(false);
    addLog("Skipped device pairing for now");
  }

  function copyPairCode() {
    if (!pairCode || codeExpired) return;
    const el = codeInputRef.current;
    if (el) {
      el.focus();
      el.select();
      try { document.execCommand("copy"); } catch { /* selection stays for manual copy */ }
    }
    setCodeCopied(true);
    addLog("Pairing code copied");
    later(() => setCodeCopied(false), 2000);
  }

  function pairThisDevice() {
    if (!pairCode || codeExpired) return;
    const base = `My ${pairInfo.label}`;
    const taken = myDevices.filter((d) => d.name === base || d.name.startsWith(`${base} `)).length;
    const name = taken ? `${base} ${taken + 1}` : base;
    const battery = 55 + Math.floor(Math.random() * 44);
    const localId = `local-device-${Date.now()}`;
    const entry: PairedDevice = { id: localId, name, type: pairType, battery, lastSeen: "Just now" };
    setMyDevices((prev) => [entry, ...prev]);
    api("records.create", {
      collection: "devices",
      value: { name, type: pairType, battery, lastSeen: "Just now" },
      idempotency_key: `device-${localId}`,
    })
      .then((rec: { id?: string }) => {
        if (rec?.id) {
          setMyDevices((prev) => prev.map((d) => (d.id === localId ? { ...d, id: rec.id as string } : d)));
        }
      })
      .catch(() => { /* preview / offline: entry stays in this session only */ });
    setConnectOpen(false);
    if (pairType !== deviceId) switchDevice(pairType);
    setCaption({ text: `${name} paired (demo) — Online. Say it, Zyro does it.`, color: PEN.white, key: Date.now() });
    addLog(`${name} paired (demo pairing) — Online, battery ${battery}%`);
  }

  function removeDevice(entry: PairedDevice) {
    setMyDevices((prev) => prev.filter((d) => d.id !== entry.id));
    addLog(`${entry.name} removed from My Devices`);
    if (!entry.id.startsWith("local-")) {
      api("records.delete", { collection: "devices", id: entry.id }).catch(() => { /* already gone */ });
    }
  }

  /* ---------- agent sequence ---------- */

  function tilePos(appId: string) {
    const idx = Math.max(0, APPS.findIndex((a) => a.id === appId));
    const cols = isPhone ? 4 : 6;
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    return {
      x: ((col + 0.5) / cols) * 100,
      y: isPhone ? 30 + row * 15.5 : 34 + row * 24,
    };
  }

  function typeText(text: string, done?: () => void) {
    setTyped("");
    let i = 0;
    if (typeTimer.current) window.clearInterval(typeTimer.current);
    typeTimer.current = window.setInterval(() => {
      i += 1;
      setTyped(text.slice(0, i));
      if (i >= text.length) {
        if (typeTimer.current) window.clearInterval(typeTimer.current);
        typeTimer.current = null;
        done?.();
      }
    }, 45);
  }

  function say(text: string, color: string) {
    setCaption({ text, color, key: Date.now() + Math.random() });
    addLog(text);
  }

  function runCommand(raw: string) {
    const text = raw.trim();
    if (!text) return;
    setCommand("");
    setNotice(null);
    addLog(`You: “${text}”`);

    if (!canStart) {
      setNotice("Almost there — sign in and turn on app access in Setup first, then Zyro can start.");
      setCaption({ text: "Sign in and enable app access, then Zyro is all yours.", color: PEN.white, key: Date.now() });
      return;
    }
    if (!running) startSession();
    if (sharing) {
      setAiState("Watching");
      setNotice("You're sharing your real screen, so Zyro is watching that. Stop sharing to see the demo animation.");
      setCaption({ text: "I can see your real screen. (Demo taps run on the demo screen.)", color: PEN.light, key: Date.now() });
      return;
    }

    const lower = text.toLowerCase();
    let appId = "chrome";
    let plan: { open: string; act: () => void } | null = null;

    const afterOpen = (steps: Array<[number, () => void]>) => {
      steps.forEach(([ms, fn]) => later(fn, ms));
    };
    const acting = (label: string) => () => { setAiState("Acting"); setStep({ n: 3, total: 4, label }); };

    if (lower.includes("instagram") || lower.includes("insta") || lower.includes("story") || lower.includes("ఇన్‌స్టాగ్రామ్") || lower.includes("इंस्टाग्राम")) {
      appId = "instagram";
      plan = {
        open: "Opening Instagram…",
        act: () => afterOpen([
          [350, () => { acting("Creating story")(); say("Creating your story — nice light today.", PEN.white); }],
          [1050, () => { say("Adding your caption…", PEN.light); typeText("Good morning, Hyderabad!"); }],
          [2700, () => say("Story is ready. Tap Share when you like it.", PEN.silver)],
          [3700, () => finish()],
        ]),
      };
    } else if (lower.includes("whatsapp") || lower.includes("mom") || lower.includes("message") || lower.includes("sandesh") || lower.includes("వాట్సాప్") || lower.includes("व्हाट्सएप")) {
      appId = "whatsapp";
      const msg = text.includes(":") ? text.split(":").slice(1).join(":").trim() : "I reached home";
      plan = {
        open: "Opening WhatsApp…",
        act: () => afterOpen([
          [350, () => { acting("Finding chat")(); say("Found your chat with Mom.", PEN.white); }],
          [950, () => { say("Typing your message…", PEN.light); typeText(msg || "I reached home"); }],
          [950 + msg.length * 45 + 550, () => say("Message typed — I left Send for you.", PEN.silver)],
          [950 + msg.length * 45 + 1600, () => finish()],
        ]),
      };
    } else if (lower.includes("weather") || lower.includes("mausam") || lower.includes("search") || lower.includes("hyderabad") || lower.includes("వాతావరణం") || lower.includes("मौसम")) {
      appId = "chrome";
      const q = lower.includes("weather") ? "Hyderabad weather" : text.replace(/^search\s+/i, "");
      plan = {
        open: "Opening Chrome…",
        act: () => afterOpen([
          [350, () => { acting("Searching")(); say("Searching for you…", PEN.light); typeText(q); }],
          [350 + q.length * 45 + 500, () => say("32° and sunny in Hyderabad. Lovely day.", PEN.white)],
          [350 + q.length * 45 + 1700, () => finish()],
        ]),
      };
    } else if (lower.includes("map") || lower.includes("ameerpet") || lower.includes("go to") || lower.includes("direction") || lower.includes("rasta") || lower.includes("మ్యాప్") || lower.includes("मैप")) {
      appId = "maps";
      plan = {
        open: "Opening Maps…",
        act: () => afterOpen([
          [350, () => { acting("Setting destination")(); say("Setting your destination…", PEN.white); typeText("Ameerpet"); }],
          [1250, () => say("18 minutes, light traffic. Ready when you are.", PEN.light)],
          [2400, () => finish()],
        ]),
      };
    } else if (lower.includes("camera") || lower.includes("selfie") || lower.includes("photo") || lower.includes("కెమెరా") || lower.includes("कैमरा")) {
      appId = "camera";
      plan = {
        open: "Opening Camera…",
        act: () => afterOpen([
          [400, () => { acting("Framing shot")(); say("Framing your selfie — chin up, smile!", PEN.white); }],
          [1600, () => { setFlash(true); say("Got it! Lovely shot.", PEN.light); later(() => setFlash(false), 500); }],
          [2700, () => finish()],
        ]),
      };
    } else if (lower.includes("youtube") || lower.includes("video") || lower.includes("యూట్యూబ్") || lower.includes("यूट्यूब")) {
      appId = "youtube";
      plan = {
        open: "Opening YouTube…",
        act: () => afterOpen([
          [400, () => { acting("Loading picks")(); say("Here are today's picks for you.", PEN.white); }],
          [1800, () => finish()],
        ]),
      };
    } else if (lower.includes("setting") || lower.includes("సెట్టింగ్") || lower.includes("सेटिंग")) {
      appId = "settings";
      plan = {
        open: "Opening Settings…",
        act: () => afterOpen([
          [400, () => { acting("Checking controls")(); say("ZYRO Controls are on and healthy.", PEN.white); }],
          [1800, () => finish()],
        ]),
      };
    } else {
      const found = APPS.find((a) => lower.includes(a.name.toLowerCase()));
      appId = found?.id ?? "chrome";
      plan = {
        open: `Opening ${APPS.find((a) => a.id === appId)?.name}…`,
        act: () => afterOpen([
          [400, () => { acting("Working")(); say("Working on it…", PEN.light); typeText(text); }],
          [400 + text.length * 35 + 650, () => say("Done. Anything else?", PEN.white)],
          [400 + text.length * 35 + 1800, () => finish()],
        ]),
      };
    }

    function finish() {
      setBusy(false);
      setCursor(null);
      setPenTarget(null);
      setTapping(false);
      setStep({ n: 4, total: 4, label: "Done" });
      setAiState("Watching");
      later(() => setStep(null), 1600);
    }

    clearTimers();
    setBusy(true);
    setTyped("");
    setScreen("home");
    setAiState("Thinking");
    setStep({ n: 1, total: 4, label: "Understanding" });
    const pos = tilePos(appId);
    /* pen ellipse on the white home screen: charcoal or silver read clearly there;
       white and light-silver pens edge the captions on the charcoal caption bar */
    const penColor = [PEN.charcoal, PEN.silver][Math.floor(Math.random() * 2)];

    say(`Got it — “${text}”`, PEN.light);
    setCursor({ x: 50, y: 62 });
    later(() => {
      setAiState("Acting");
      setStep({ n: 2, total: 4, label: `Locating ${APPS.find((a) => a.id === appId)?.name}` });
      setCursor(pos);
    }, 450);
    later(() => {
      setPenTarget({ ...pos, color: penColor });
      say(plan!.open.replace("Opening", "Found it — opening"), penColor === PEN.charcoal ? PEN.white : PEN.light);
    }, 1150);
    later(() => setTapping(true), 1650);
    later(() => {
      setTapping(false);
      setPenTarget(null);
      setCursor(null);
      setScreen(appId);
      plan!.act();
    }, 2050);
  }

  /* ---------- real screen share & mic ---------- */

  async function shareRealScreen() {
    if (sharing) {
      shareStream.current?.getTracks().forEach((t) => t.stop());
      shareStream.current = null;
      setSharing(false);
      setScreenPerm(false);
      setAiState(running ? "Watching" : "Idle");
      addLog("Stopped sharing real screen");
      return;
    }
    try {
      if (!navigator.mediaDevices?.getDisplayMedia) throw new Error("unsupported");
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
      shareStream.current = stream;
      setSharing(true);
      setScreenPerm(true);
      setNotice(null);
      setAiState("Watching");
      addLog("Sharing real screen (live)");
      stream.getVideoTracks()[0]?.addEventListener("ended", () => {
        setSharing(false);
        shareStream.current = null;
        addLog("Real screen share ended");
      });
      later(() => { if (videoRef.current) videoRef.current.srcObject = stream; }, 60);
    } catch {
      setNotice(
        deviceId === "iphone"
          ? "iPhone Safari can't share the whole screen to a web page — that's an Apple limit. The demo screen stays on so you can still try Zyro."
          : "Screen sharing was cancelled or isn't available here. No problem — Zyro keeps the demo screen on.",
      );
      addLog("Real screen share unavailable / cancelled");
    }
  }

  async function toggleMic() {
    if (micLive) {
      const next = !micMuted;
      micStream.current?.getAudioTracks().forEach((t) => { t.enabled = !next; });
      setMicMuted(next);
      addLog(next ? "Microphone muted" : "Microphone unmuted");
      return;
    }
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStream.current = stream;
      setMicLive(true);
      setMicMuted(false);
      setMicPerm(true);
      setNotice(null);
      addLog("Microphone on (live)");
    } catch {
      setNotice("Microphone permission was denied or isn't available. You can still type commands below.");
      addLog("Microphone unavailable / denied");
    }
  }

  function stopListening() {
    const rec = recognitionRef.current;
    recognitionRef.current = null;
    setListening(false);
    if (rec) {
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try { rec.stop(); } catch { /* already stopped */ }
    }
  }

  function voiceProblem(message: string) {
    setNotice(message);
    setCaption({ text: message, color: PEN.white, key: Date.now() });
    addLog(message);
  }

  function voiceCommand() {
    if (listening) {
      stopListening();
      setCaption({ text: "Stopped listening.", color: PEN.light, key: Date.now() });
      addLog("Voice listening stopped");
      return;
    }
    const w = window as unknown as Record<string, unknown>;
    const Ctor = (w.SpeechRecognition || w.webkitSpeechRecognition) as (new () => SpeechRec) | undefined;
    if (!Ctor) {
      voiceProblem(
        deviceId === "iphone"
          ? "Voice commands need Chrome — iPhone Safari doesn't offer speech recognition to web pages. Type a command or tap a demo chip, Zyro reads just as well."
          : "Voice commands aren't supported in this browser (they work in Chrome). Type a command or tap a demo chip instead.",
      );
      return;
    }
    try {
      const rec = new Ctor();
      rec.lang = voiceLang;
      rec.interimResults = true;
      rec.continuous = false;
      recognitionRef.current = rec;
      setListening(true);
      setNotice(null);
      setAiState("Watching");
      setCaption({ text: "Listening… speak now.", color: PEN.white, key: Date.now() });
      addLog(`Listening for a voice command (${VOICE_LANGS.find((l) => l.code === voiceLang)?.label})…`);
      rec.onresult = (e) => {
        let interim = "";
        let final = "";
        for (let i = e.resultIndex; i < e.results.length; i += 1) {
          const result = e.results[i];
          if (result.isFinal) final += result[0].transcript;
          else interim += result[0].transcript;
        }
        if (interim) setCommand(interim);
        const transcript = final.trim();
        if (transcript) {
          recognitionRef.current = null;
          setListening(false);
          setCommand(transcript);
          addLog(`Heard: “${transcript}”`);
          later(() => runCommand(transcript), 450);
        }
      };
      rec.onerror = (e) => {
        if (e.error === "aborted") return;
        recognitionRef.current = null;
        setListening(false);
        const message =
          e.error === "not-allowed" || e.error === "service-not-allowed"
            ? "Microphone permission was blocked, so Zyro can't hear you. Allow the mic in your browser, or type your command below."
            : e.error === "no-speech"
              ? "I didn't hear anything — tap the mic and speak a little closer, or type it below."
              : e.error === "audio-capture"
                ? "No microphone was found on this device. Type your command below instead."
                : e.error === "network"
                  ? "The voice service needs a network connection and couldn't be reached. Typed commands still work."
                  : "I didn't catch that — try again, or type it below.";
        voiceProblem(message);
      };
      rec.onend = () => {
        if (recognitionRef.current === rec) recognitionRef.current = null;
        setListening(false);
      };
      rec.start();
    } catch {
      recognitionRef.current = null;
      setListening(false);
      voiceProblem("Voice typing couldn't start here. Type your command instead.");
    }
  }

  async function clearLog() {
    const saved = log.filter((e) => !e.id.startsWith("local-"));
    setLog([]);
    for (const e of saved) {
      try { await api("records.delete", { collection: "activity", id: e.id }); } catch { /* already gone */ }
    }
  }

  function openAppManually(app: DemoApp) {
    if (sharing) return;
    clearTimers();
    setBusy(false);
    setTyped("");
    setStep(null);
    setScreen(app.id);
    if (running) setAiState("Watching");
    setCaption({ text: `You opened ${app.name}.`, color: PEN.light, key: Date.now() });
    addLog(`Opened ${app.name} (manual tap)`);
  }

  const deviceIcon = (id: DeviceId) =>
    id === "android" || id === "iphone" ? <Smartphone size={15} />
    : id === "mac" ? <Apple size={15} />
    : <AppWindow size={15} />;

  const micActive = micLive && !micMuted;
  /* HUD state colours adapt to the white / near-black header via theme vars */
  const aiColor = aiState === "Acting" ? "var(--on-header)" : aiState === "Thinking" ? SILVER : aiState === "Watching" ? "var(--on-header-muted)" : SILVER;

  const MainHeading: "h1" | "h2" = showWelcome || showConnect ? "h2" : "h1";

  /* ---------------- render ---------------- */

  return (
    <div
      data-safe-area-inset-root
      data-theme={theme}
      className="zyro min-h-screen overflow-x-clip"
      style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)" }}
    >
      {/* ---------- premium splash / opening screen ----------
          Full-screen white (light) / black (dark), final silver-Z icon
          centered large, sharp scale-in under 1.2s, thin silver loading
          line. Auto-dismisses; tap / click / Enter / Esc skips. Flat matte
          only — no AI colors, no cyan/violet gradients, no 3D shine. */}
      {splash && (
        <div
          role="button"
          tabIndex={0}
          aria-label="ZYRO splash screen — tap to skip"
          onClick={dismissSplash}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " " || e.key === "Escape") {
              e.preventDefault();
              dismissSplash();
            }
          }}
          className={`fixed inset-0 z-[70] cursor-pointer overflow-y-auto pb-6 pt-[max(1rem,var(--safe-area-inset-top))] ${splash === "out" ? "splash-out" : ""}`}
          style={{
            background: theme === "light" ? WHITE : CHARCOAL,
            color: theme === "light" ? CHARCOAL : WHITE,
          }}
        >
          <div key={splashKey} className="flex min-h-full flex-col px-6 text-center">
            <div className="flex flex-1 flex-col items-center justify-center py-10">
              <img
                src={appIconUrl}
                alt="ZYRO app icon"
                draggable={false}
                className="splash-icon block select-none"
                style={{
                  width: "clamp(148px, 38vw, 208px)",
                  height: "clamp(148px, 38vw, 208px)",
                  aspectRatio: "1 / 1",
                  objectFit: "cover",
                  borderRadius: "22%",
                  background: CHARCOAL,
                  boxShadow: "none",
                }}
              />
              <p
                className="splash-rise font-display mt-9 font-black leading-none"
                style={{
                  fontSize: "clamp(2.4rem, 9vw, 3.6rem)",
                  letterSpacing: "0.42em",
                  paddingLeft: "0.42em",
                  animationDelay: ".18s",
                }}
              >
                ZYRO
              </p>
              <p
                className="splash-rise mt-3.5 text-[15px] font-semibold tracking-[0.14em] sm:text-base"
                style={{ color: theme === "light" ? SECONDARY : ON_DARK_MUTED, animationDelay: ".3s" }}
              >
                Say it. Zyro does it.
              </p>
              <div
                className="splash-rise mt-9 h-[2px] overflow-hidden"
                style={{
                  width: "min(220px, 60vw)",
                  background: theme === "light" ? PLATINUM : GRAPHITE,
                  animationDelay: ".38s",
                }}
                aria-hidden="true"
              >
                <div
                  className="splash-bar h-full w-full"
                  style={{ background: theme === "light" ? CHARCOAL : LIGHT_SILVER }}
                />
              </div>
              <p
                className="splash-rise label-caps mt-5"
                style={{ color: SILVER, animationDelay: ".46s" }}
              >
                Tap to skip
              </p>
            </div>
            <p
              className="splash-rise pb-2 text-[13px] font-medium leading-relaxed [overflow-wrap:anywhere]"
              style={{ color: theme === "light" ? SECONDARY : ON_DARK_MUTED, animationDelay: ".5s" }}
            >
              by <span className="font-bold" style={{ color: theme === "light" ? CHARCOAL : WHITE }}>Zyronix</span>
              {"  ·  "}
              <a
                href="mailto:zyronixlabs@gmail.com"
                onClick={(e) => e.stopPropagation()}
                className="font-semibold underline decoration-[var(--accent-line)] underline-offset-4"
                style={{ color: theme === "light" ? CHARCOAL : WHITE }}
              >
                zyronixlabs@gmail.com
              </a>
              <span className="mt-1 block text-xs" style={{ color: SILVER }}>
                Roots:{" "}
                <a
                  href="https://github.com/TONDEPUVENKATESH/zyro"
                  target="_blank"
                  rel="noopener"
                  onClick={(e) => e.stopPropagation()}
                  className="font-semibold underline underline-offset-4 [overflow-wrap:anywhere]"
                  style={{ color: theme === "light" ? SECONDARY : ON_DARK_MUTED }}
                >
                  GitHub - TONDEPUVENKATESH/zyro: ZYRO by Zyronix
                </a>
              </span>
            </p>
          </div>
        </div>
      )}

      {/* ---------- welcome / demo-login screen ----------
          Shown after the splash, before the main app. White in light
          mode, black in dark mode, final silver-Z icon top center,
          sharp cut-corner card. Demo login only — no password field,
          no real account. Guest entry is never blocked. */}
      {showWelcome && (
        <div
          className="fixed inset-0 z-[60] overflow-y-auto pb-6 pt-[max(1rem,var(--safe-area-inset-top))]"
          style={{
            background: theme === "light" ? WHITE : CHARCOAL,
            color: theme === "light" ? CHARCOAL : WHITE,
          }}
        >
          <div className="mx-auto flex min-h-full w-full max-w-[560px] flex-col px-4 sm:px-6">
            <div className="flex items-center justify-between gap-3 pt-2">
              <span className="label-caps" style={{ color: SILVER }}>ZYRO by Zyronix</span>
              <button
                type="button"
                onClick={() => { const next = theme === "light" ? "dark" : "light"; setTheme(next); addLog(`Theme switched to ${next}`); }}
                aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
                aria-pressed={theme === "dark"}
                className="cut-btn press flex items-center gap-2 px-3.5 py-2 text-sm font-bold"
                style={{ color: "var(--ink)", border: "1px solid var(--line-strong)", background: "var(--chip-bg)" }}
              >
                {theme === "light" ? <Sun size={16} style={{ color: SILVER }} /> : <Moon size={16} style={{ color: LIGHT_SILVER }} />}
                {theme === "light" ? "Light mode" : "Dark mode"}
              </button>
            </div>

            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
              <img
                src={appIconUrl}
                alt="ZYRO app icon"
                draggable={false}
                className="splash-icon block select-none"
                style={{
                  width: "clamp(84px, 22vw, 112px)",
                  height: "clamp(84px, 22vw, 112px)",
                  aspectRatio: "1 / 1",
                  objectFit: "cover",
                  borderRadius: "22%",
                  background: CHARCOAL,
                  boxShadow: "none",
                }}
              />
              <h1
                className="splash-rise font-display mt-6 font-black leading-[1.05]"
                style={{ fontSize: "clamp(1.9rem, 7vw, 2.7rem)", animationDelay: ".08s" }}
              >
                Welcome to ZYRO
              </h1>
              <p
                className="splash-rise mt-3 max-w-[420px] text-[15px] font-medium leading-relaxed sm:text-base"
                style={{ color: theme === "light" ? SECONDARY : ON_DARK_MUTED, animationDelay: ".16s" }}
              >
                Say it. Zyro does it. One assistant for phone, laptop and Mac.
              </p>

              <div
                className="panel cut grad-edge splash-rise relative mt-7 w-full max-w-[430px] p-5 text-left sm:p-6"
                style={{ animationDelay: ".24s" }}
              >
                <label htmlFor="zyro-id" className="label-caps block" style={{ color: "var(--muted)" }}>
                  Email or mobile number
                </label>
                <input
                  id="zyro-id"
                  value={nameInput}
                  onChange={(e) => { setNameInput(e.target.value); setOtpSent(false); setOtp(["","","","","",""]); if (welcomeError) setWelcomeError(null); }}
                  onKeyDown={(e) => { if (e.key === "Enter") continueWithDetails(); }}
                  placeholder="you@example.com or 9876543210"
                  autoComplete="username"
                  inputMode="email"
                  className="cut-sm mt-2 w-full px-4 py-3 text-base outline-none"
                  style={{ background: "var(--surface-2)", color: "var(--ink)", border: "1px solid var(--line-strong)" }}
                />
                {isEmailId && (
                  <>
                    <label htmlFor="zyro-password" className="label-caps mt-4 block" style={{ color: "var(--muted)" }}>Password</label>
                    <div className="relative mt-2">
                      <input id="zyro-password" type={showPassword ? "text" : "password"} value={passwordInput}
                        onChange={(e) => setPasswordInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter") continueWithDetails(); }}
                        placeholder="Enter your password" autoComplete="current-password"
                        className="cut-sm w-full px-4 py-3 pr-12 text-base outline-none"
                        style={{ background: "var(--surface-2)", color: "var(--ink)", border: "1px solid var(--line-strong)" }} />
                      <button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2" style={{ color: "var(--muted)" }}>
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                    <p className="mt-2 text-xs" style={{ color: "var(--muted)" }}>New here? Same button creates your account.</p>
                  </>
                )}
                {isMobileId && otpSent && (
                  <>
                    <label className="label-caps mt-4 block" style={{ color: "var(--muted)" }}>Enter 6-digit OTP</label>
                    <div className="mt-2 flex gap-2">
                      {otp.map((d, i) => (
                        <input key={i} id={`zyro-otp-${i}`} value={d} inputMode="numeric" maxLength={1} autoComplete={i === 0 ? "one-time-code" : "off"}
                          onChange={(e) => { const v = e.target.value.replace(/\D/g, "").slice(-1); const next = [...otp]; next[i] = v; setOtp(next); if (v && i < 5) document.getElementById(`zyro-otp-${i + 1}`)?.focus(); }}
                          onKeyDown={(e) => { if (e.key === "Backspace" && !otp[i] && i > 0) document.getElementById(`zyro-otp-${i - 1}`)?.focus(); if (e.key === "Enter") continueWithDetails(); }}
                          className="cut-sm h-14 w-full text-center text-xl font-black outline-none"
                          style={{ background: "var(--surface-2)", color: "var(--ink)", border: "1px solid var(--line-strong)" }} />
                      ))}
                    </div>
                  </>
                )}
                {authNote && <p className="mt-3 text-sm font-semibold" style={{ color: "var(--muted)" }}>{authNote}</p>}

                {welcomeError && (
                  <p
                    role="alert"
                    className="cut-sm mt-4 px-4 py-3 text-sm font-semibold leading-relaxed [overflow-wrap:anywhere]"
                    style={{ background: "var(--notice-bg)", color: "var(--notice-ink)", border: "1px solid var(--notice-line)", borderLeft: `4px solid ${theme === "light" ? CHARCOAL : WHITE}` }}
                  >
                    {welcomeError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={continueWithDetails}
                  className="cut-btn press mt-5 flex w-full items-center justify-center gap-2 py-4 text-base font-black tracking-wide"
                  style={{ background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--accent-line)", boxShadow: "0 16px 30px -14px rgba(17,17,17,.45)" }}
                >
                  {authBusy ? "Please wait..." : isMobileId && !otpSent ? "Send OTP" : isMobileId ? "Verify OTP" : "Continue"} <ArrowRight size={17} />
                </button>
                <button
                  type="button"
                  onClick={continueAsGuest}
                  className="cut-btn press mt-2.5 flex w-full items-center justify-center gap-2 py-3.5 text-[15px] font-bold"
                  style={{ background: "var(--chip-bg)", color: "var(--ink)", border: "1px solid var(--line-strong)" }}
                >
                  Continue as Guest
                </button>
                <div className="my-4 flex items-center gap-3"><span className="h-px flex-1" style={{ background: "var(--line-strong)" }} /><span className="text-xs font-bold" style={{ color: "var(--muted)" }}>OR</span><span className="h-px flex-1" style={{ background: "var(--line-strong)" }} /></div>
                <button type="button" onClick={() => { window.location.href = "http://localhost:4000/api/auth/google"; }}
                  className="cut-btn press flex w-full items-center justify-center gap-2 py-3.5 text-[15px] font-bold"
                  style={{ background: "var(--chip-bg)", color: "var(--ink)", border: "1px solid var(--line-strong)" }}>
                  <Chrome size={18} /> Continue with Gmail
                </button>
                <button type="button" onClick={() => setWelcomeError("Apple sign-in needs an Apple Developer account. Use Gmail, email or mobile for now.")}
                  className="cut-btn press mt-2.5 flex w-full items-center justify-center gap-2 py-3.5 text-[15px] font-bold"
                  style={{ background: "var(--chip-bg)", color: "var(--ink)", border: "1px solid var(--line-strong)" }}>
                  <Apple size={18} /> Continue with Apple
                </button>

                <p className="mt-4 text-center text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
                  Real account saved in the Zyro database server.
                  <span className="mt-1 block">
                    Official contact{" "}
                    <a
                      href="mailto:zyronixlabs@gmail.com"
                      className="font-bold underline decoration-[var(--accent-line)] underline-offset-4 [overflow-wrap:anywhere]"
                      style={{ color: "var(--ink)" }}
                    >
                      zyronixlabs@gmail.com
                    </a>
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------- Connect Device screen (demo pairing) ----------
          After Welcome/Guest, before the main app; reopenable from the
          header and My Devices. White in light mode, black in dark mode,
          final silver-Z icon small at top, sharp knife-cut cards.
          Clearly labelled demo pairing — no real remote connection. */}
      {showConnect && (
        <div
          className="fixed inset-0 z-[55] overflow-y-auto pb-6 pt-[max(1rem,var(--safe-area-inset-top))]"
          style={{
            background: theme === "light" ? WHITE : CHARCOAL,
            color: theme === "light" ? CHARCOAL : WHITE,
          }}
        >
          <div className="mx-auto flex min-h-full w-full max-w-[640px] flex-col px-4 sm:px-6">
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <span className="flex items-center gap-2.5">
                <LogoMark size={34} />
                <span className="label-caps" style={{ color: SILVER }}>ZYRO by Zyronix</span>
              </span>
              <span className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={skipConnect}
                  className="cut-btn press px-3.5 py-2 text-sm font-bold"
                  style={{ color: "var(--ink)", border: "1px solid var(--line-strong)", background: "var(--chip-bg)" }}
                >
                  Skip for now
                </button>
                <button
                  type="button"
                  onClick={() => { const next = theme === "light" ? "dark" : "light"; setTheme(next); addLog(`Theme switched to ${next}`); }}
                  aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
                  aria-pressed={theme === "dark"}
                  className="cut-btn press flex items-center gap-2 px-3.5 py-2 text-sm font-bold"
                  style={{ color: "var(--ink)", border: "1px solid var(--line-strong)", background: "var(--chip-bg)" }}
                >
                  {theme === "light" ? <Sun size={16} style={{ color: SILVER }} /> : <Moon size={16} style={{ color: LIGHT_SILVER }} />}
                  {theme === "light" ? "Light mode" : "Dark mode"}
                </button>
              </span>
            </div>

            <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
              <img
                src={appIconUrl}
                alt="ZYRO app icon"
                draggable={false}
                className="splash-icon block select-none"
                style={{
                  width: 64,
                  height: 64,
                  aspectRatio: "1 / 1",
                  objectFit: "cover",
                  borderRadius: "22%",
                  background: CHARCOAL,
                  boxShadow: "none",
                }}
              />
              <h1
                className="splash-rise font-display mt-5 font-black leading-[1.05]"
                style={{ fontSize: "clamp(1.9rem, 7vw, 2.7rem)", animationDelay: ".08s" }}
              >
                Connect your device
              </h1>
              <p
                className="splash-rise mt-3 max-w-[460px] text-[15px] font-medium leading-relaxed sm:text-base"
                style={{ color: theme === "light" ? SECONDARY : ON_DARK_MUTED, animationDelay: ".16s" }}
              >
                Zyro works on phone, laptop and Mac.
              </p>
              <span
                className="splash-rise cut-sm mt-4 px-3 py-1.5 text-[11px] font-black tracking-[0.14em]"
                style={{ border: `1px solid ${SILVER}`, color: theme === "light" ? GRAPHITE : LIGHT_SILVER, animationDelay: ".2s" }}
              >
                DEMO PAIRING
              </span>

              <div
                className="panel cut grad-edge splash-rise relative mt-6 w-full p-5 text-left sm:p-6"
                style={{ animationDelay: ".24s" }}
              >
                <p className="label-caps" style={{ color: "var(--muted)" }}>Device type</p>
                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label="Choose device type to pair">
                  {DEVICES.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      aria-pressed={pairType === d.id}
                      onClick={() => {
                        if (d.id === pairType) return;
                        setPairType(d.id);
                        addLog(`Pairing device type set to ${d.label}`);
                      }}
                      className="cut-sm press flex flex-col items-center gap-2 px-2 py-4 text-sm font-black"
                      style={
                        pairType === d.id
                          ? { background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--accent-line)", boxShadow: "0 12px 24px -12px rgba(17,17,17,.45)" }
                          : { background: "var(--chip-bg)", color: "var(--ink)", border: "1px solid var(--line-strong)" }
                      }
                    >
                      {deviceIcon(d.id)}
                      {d.label}
                    </button>
                  ))}
                </div>

                <p className="label-caps mt-6" style={{ color: "var(--muted)" }}>
                  Pairing code · {pairInfo.label}
                </p>
                <div className="mt-2.5 flex items-stretch gap-2">
                  <input
                    ref={codeInputRef}
                    value={pairCode ?? "------"}
                    readOnly
                    aria-label="Pairing code"
                    onFocus={(e) => e.target.select()}
                    className="cut-sm min-w-0 flex-1 px-3 py-3 text-center font-black tabular-nums outline-none"
                    style={{
                      background: "var(--surface-2)",
                      color: codeExpired ? SILVER : "var(--ink)",
                      border: "1px solid var(--line-strong)",
                      fontSize: "clamp(1.7rem, 8vw, 2.4rem)",
                      letterSpacing: "0.32em",
                      textIndent: "0.32em",
                      textDecoration: codeExpired ? "line-through" : "none",
                    }}
                  />
                  <button
                    type="button"
                    onClick={copyPairCode}
                    disabled={!pairCode || codeExpired}
                    aria-label="Copy pairing code"
                    className="cut-btn press flex shrink-0 items-center gap-1.5 px-4 text-sm font-black disabled:opacity-40"
                    style={{ background: "var(--chip-bg)", color: "var(--ink)", border: "1px solid var(--line-strong)" }}
                  >
                    {codeCopied ? <Check size={16} /> : <Copy size={16} />}
                    {codeCopied ? "Copied" : "Copy"}
                  </button>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <p className="text-sm font-bold tabular-nums" role="status" style={{ color: codeExpired ? "var(--ink)" : "var(--muted)" }}>
                    {codeExpired ? "Code expired — generate a new one." : `Expires in ${fmtClock(codeSeconds)}`}
                  </p>
                  <button
                    type="button"
                    onClick={() => { generatePairCode(); addLog("New pairing code generated (demo)"); }}
                    className="cut-btn press flex shrink-0 items-center gap-1.5 px-3.5 py-2 text-sm font-black"
                    style={
                      codeExpired
                        ? { background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--accent-line)" }
                        : { background: "var(--chip-bg)", color: "var(--ink)", border: "1px solid var(--line-strong)" }
                    }
                  >
                    <RefreshCw size={15} /> {pairCode ? "Generate a new code" : "Generate pairing code"}
                  </button>
                </div>
                <div className="mt-2.5 h-[3px] overflow-hidden" style={{ background: "var(--line)" }} aria-hidden="true">
                  <div
                    className="h-full"
                    style={{
                      width: `${Math.max(0, Math.min(100, (codeSeconds / 120) * 100))}%`,
                      background: "var(--ink)",
                      transition: "width 1s linear",
                    }}
                  />
                </div>

                <p className="label-caps mt-6" style={{ color: "var(--muted)" }}>
                  On your {pairInfo.label}
                </p>
                <ol key={pairType} className="fade-swap mt-2.5 space-y-2.5">
                  {PAIR_STEPS[pairType].map((stepText, i) => (
                    <li key={stepText} className="flex gap-3 text-sm leading-relaxed">
                      <span
                        className="cut-sm flex h-6 w-6 shrink-0 items-center justify-center text-xs font-black"
                        style={{ background: "var(--primary-bg)", color: "var(--primary-ink)" }}
                      >
                        {i + 1}
                      </span>
                      <span className="min-w-0 [overflow-wrap:anywhere]">{stepText}</span>
                    </li>
                  ))}
                </ol>

                <button
                  type="button"
                  onClick={pairThisDevice}
                  disabled={!pairCode || codeExpired}
                  className="cut-btn press mt-6 flex w-full items-center justify-center gap-2 py-4 text-base font-black tracking-wide disabled:cursor-not-allowed disabled:opacity-50"
                  style={{ background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--accent-line)", boxShadow: "0 16px 30px -14px rgba(17,17,17,.45)" }}
                >
                  <Link2 size={17} /> {codeExpired ? "Code expired — generate a new code" : "Pair this device (demo)"}
                </button>
                <button
                  type="button"
                  onClick={skipConnect}
                  className="cut-btn press mt-2.5 flex w-full items-center justify-center gap-2 py-3.5 text-[15px] font-bold"
                  style={{ background: "var(--chip-bg)", color: "var(--ink)", border: "1px solid var(--line-strong)" }}
                >
                  Skip for now
                </button>

                <p className="mt-4 text-center text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
                  Demo pairing only — this adds the device to your My Devices list in this prototype.
                  It does not create a real remote connection to another device.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------- HUD top bar ---------- */}
      <header
        data-safe-area-sticky-top
        className="sticky z-40"
        style={{ top: "var(--safe-area-inset-top)", background: "linear-gradient(180deg,var(--header-2),var(--header))", borderBottom: "1px solid var(--line)", boxShadow: "0 14px 30px -18px rgba(17,17,17,.35)" }}
      >
        <div className="mx-auto max-w-[1400px] px-4 sm:px-6">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 py-3">
            <div className="flex items-center gap-3">
              <LogoMark size={44} />
              <div className="leading-none">
                <p className="font-display text-[22px] font-black tracking-[0.08em]" style={{ color: "var(--on-header)" }}>
                  ZYRO <span className="text-[13px] font-bold tracking-normal" style={{ color: "var(--on-header-muted)" }}>by Zyronix</span>
                </p>
                <p className="label-caps mt-1.5" style={{ color: "var(--on-header-muted)" }}>Say it · Zyro does it</p>
              </div>
            </div>

            <span
              className="cut-sm flex items-center gap-2 px-3 py-1.5 text-xs font-black tracking-[0.14em]"
              style={{
                background: running ? "var(--primary-bg)" : "var(--surface-2)",
                color: running ? "var(--primary-ink)" : "var(--on-header-muted)",
                border: "1px solid var(--line-strong)",
              }}
              role="status"
            >
              <span className={`${running ? "live-dot" : ""} h-2 w-2 rounded-full`} style={{ background: running ? "var(--primary-ink)" : SILVER }} />
              {running ? "LIVE" : "READY"}
            </span>

            <div className="hidden items-center gap-5 md:flex">
              <HudStat label="Latency">
                <span className="inline-flex items-center gap-1"><Gauge size={13} style={{ color: SILVER }} />{latency} ms</span>
              </HudStat>
              <HudStat label="Session">{running ? fmtClock(remaining) : `${limit}:00`}</HudStat>
              <HudStat label="AI state">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rotate-45" style={{ background: aiColor, border: `1px solid ${SILVER}` }} />
                  <span style={{ color: aiColor }}>{aiState}</span>
                </span>
              </HudStat>
              <span className="flex flex-col leading-none">
                <span className="label-caps" style={{ color: "var(--on-header-muted)" }}>Mic</span>
                <span className="mt-0.5"><Waveform active={micActive} color="var(--on-header)" /></span>
              </span>
            </div>

            <div className="ml-auto flex items-center gap-2">
              <span className="font-hud text-xs font-bold tabular-nums md:hidden" style={{ color: "var(--on-header-muted)" }}>{latency} ms</span>
              <button
                type="button"
                onClick={openConnect}
                aria-label="Connect a device (demo pairing)"
                className="cut-btn press flex items-center gap-1.5 px-3.5 py-2 text-sm font-black"
                style={{ background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--accent-line)", boxShadow: "0 10px 20px -10px rgba(17,17,17,.45)" }}
              >
                <Link2 size={15} /> Connect device
              </button>
              <button
                type="button"
                onClick={() => { replaySplash(); addLog("Splash replayed"); }}
                aria-label="Replay splash screen"
                className="cut-btn press flex items-center gap-1.5 px-3.5 py-2 text-sm font-bold"
                style={{ color: "var(--on-header)", border: "1px solid var(--line-strong)", background: "var(--chip-bg)" }}
              >
                <RotateCcw size={15} style={{ color: "var(--accent-text)" }} /> Replay splash
              </button>
              <a
                href="https://github.com/TONDEPUVENKATESH/zyro"
                target="_blank"
                rel="noopener"
                className="cut-btn press hidden px-3.5 py-2 text-sm font-bold lg:block"
                style={{ color: "var(--on-header)", border: "1px solid var(--line-strong)", background: "var(--chip-bg)" }}
              >
                GitHub
              </a>
              <button
                type="button"
                onClick={() => { const next = theme === "light" ? "dark" : "light"; setTheme(next); addLog(`Theme switched to ${next}`); }}
                aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
                aria-pressed={theme === "dark"}
                className="cut-btn press flex items-center gap-2 px-3.5 py-2 text-sm font-bold"
                style={{ color: "var(--on-header)", border: "1px solid var(--line-strong)", background: "var(--chip-bg)" }}
              >
                {theme === "light" ? <Sun size={16} style={{ color: SILVER }} /> : <Moon size={16} style={{ color: LIGHT_SILVER }} />}
                {theme === "light" ? "Light mode" : "Dark mode"}
              </button>
              {user && (
                <>
                  <span
                    className="cut-sm flex items-center gap-2 py-1 pl-1 pr-3"
                    style={{ background: "var(--chip-bg)", border: "1px solid var(--line-strong)" }}
                    title={user.guest ? "Guest (demo login)" : `${user.name} · ${user.email} (demo login)`}
                  >
                    <span
                      className="cut-sm flex h-7 w-7 shrink-0 items-center justify-center text-[13px] font-black"
                      style={{ background: "var(--primary-bg)", color: "var(--primary-ink)" }}
                      aria-hidden="true"
                    >
                      {(user.name.trim()[0] ?? "G").toUpperCase()}
                    </span>
                    <span className="max-w-[110px] truncate text-sm font-bold" style={{ color: "var(--on-header)" }}>
                      {user.name}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={signOutToWelcome}
                    aria-label="Sign out and switch user"
                    className="cut-btn press flex items-center gap-1.5 px-3.5 py-2 text-sm font-bold"
                    style={{ color: "var(--on-header)", border: "1px solid var(--line-strong)", background: "var(--chip-bg)" }}
                  >
                    <LogOut size={15} style={{ color: "var(--accent-text)" }} /> Sign out
                  </button>
                </>
              )}
            </div>
          </div>

          {/* device tabs */}
          <nav aria-label="Choose your device" className="flex flex-wrap items-center gap-1.5 pb-3">
            {DEVICES.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => switchDevice(d.id)}
                aria-pressed={deviceId === d.id}
                className="cut-btn press flex items-center gap-1.5 px-4 py-2 text-sm font-bold"
                style={
                  deviceId === d.id
                    ? { background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--primary-bg)", boxShadow: "0 8px 20px -8px rgba(17,17,17,.5)" }
                    : { background: "var(--chip-bg)", color: "var(--on-header-muted)", border: "1px solid var(--line)" }
                }
              >
                {deviceIcon(d.id)} {d.label}
              </button>
            ))}
            <span className="font-hud ml-auto hidden items-center gap-1.5 text-xs tabular-nums sm:flex" style={{ color: "var(--on-header-muted)" }}>
              <Activity size={13} style={{ color: aiColor }} />
              AI {aiState.toUpperCase()} · {device.label.toUpperCase()}
            </span>
          </nav>
        </div>
        <div className="h-[2px]" style={{ background: `linear-gradient(90deg,${CHARCOAL},${SILVER},transparent)` }} aria-hidden="true" />
      </header>

      {/* source strip — ZYRO's roots, visible up front */}
      <div className="mx-auto max-w-[1400px] px-4 pt-4 sm:px-6">
        <div className="panel cut-sm flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <span className="label-caps shrink-0" style={{ color: "var(--accent-text)" }}>ZYRO's roots</span>
          <a
            href="https://github.com/TONDEPUVENKATESH/zyro"
            target="_blank"
            rel="noopener"
            className="lift min-w-[240px] flex-1 text-[13px] font-bold leading-snug [overflow-wrap:anywhere]"
          >
            GitHub - TONDEPUVENKATESH/zyro: ZYRO by Zyronix{" "}
            <span style={{ color: "var(--accent-line)" }}>→</span>
          </a>
          <a
            href="https://tondepuvenkatesh.github.io/zyro/"
            target="_blank"
            rel="noopener"
            className="lift min-w-[240px] flex-1 text-[13px] font-bold leading-snug [overflow-wrap:anywhere]"
          >
            ZYRO Live · tondepuvenkatesh.github.io/zyro{" "}
            <span style={{ color: "var(--accent-line)" }}>→</span>
          </a>
        </div>
      </div>

      <main className="mx-auto grid max-w-[1400px] grid-cols-[minmax(0,1fr)] gap-5 px-4 pb-8 pt-4 sm:px-6 lg:grid-cols-[384px_minmax(0,1fr)]">
        {/* ---------- left: setup ---------- */}
        <section aria-label="Setup" className="min-w-0 space-y-5">
          <div key={deviceId} className="panel cut grad-edge fade-swap relative p-5 sm:p-6">
            <p className="label-caps" style={{ color: "var(--accent-text)" }}>Setup · {device.label}</p>
            <MainHeading className="font-display mt-2 text-[clamp(1.55rem,4vw,2.05rem)] font-black leading-[1.05]">
              Zyro on your {device.label}
            </MainHeading>
            <p className="mt-2.5 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>{device.capability}</p>

            <div className="mt-5 space-y-2.5">
              <div className="panel-sm cut-sm flex items-center gap-3 p-3.5">
                <span className="cut-sm flex h-9 w-9 shrink-0 items-center justify-center" style={signedIn ? { background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--accent-line)" } : { background: "var(--surface-2)", color: "var(--accent-text)", border: "1px solid var(--line)" }}>
                  {signedIn ? <Check size={18} /> : <Zap size={18} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{signedIn ? `Signed in as ${user?.name ?? "Guest"}` : "Welcome sign-in"}</p>
                  <p className="truncate text-xs" style={{ color: "var(--muted)" }}>
                    {signedIn
                      ? user?.guest
                        ? "Guest mode — demo login, no account"
                        : `${user?.email ?? ""} · demo login`
                      : "Demo login only — no password needed"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (signedIn) signOutToWelcome();
                    else setEntered(false);
                  }}
                  className="cut-btn press shrink-0 px-3.5 py-2 text-sm font-bold"
                  style={
                    signedIn
                      ? { background: "var(--chip-bg)", color: "var(--ink)", border: "1px solid var(--line-strong)" }
                      : { background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--accent-line)" }
                  }
                >
                  {signedIn ? "Switch user" : "Sign in"}
                </button>
              </div>

              {[
                {
                  label: device.accessLabel, hint: device.accessHint, on: accessOn,
                  toggle: () => { const n = !accessOn; setAccessOn(n); addLog(`${device.accessLabel}: ${n ? "on" : "off"}`); },
                },
                {
                  label: "Microphone", hint: "So Zyro can hear you talk", on: micPerm,
                  toggle: () => { const n = !micPerm; setMicPerm(n); addLog(`Microphone permission: ${n ? "on" : "off"}`); },
                },
                {
                  label: "Screen sharing", hint: "So Zyro can see your screen", on: screenPerm,
                  toggle: () => { const n = !screenPerm; setScreenPerm(n); addLog(`Screen sharing permission: ${n ? "on" : "off"}`); },
                },
              ].map((row) => (
                <div key={row.label} className="panel-sm cut-sm flex items-center gap-3 p-3.5">
                  <span className="cut-sm flex h-9 w-9 shrink-0 items-center justify-center" style={row.on ? { background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--accent-line)" } : { background: "var(--surface-2)", color: "var(--muted)", border: "1px solid var(--line)" }}>
                    <Check size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold [overflow-wrap:anywhere]">{row.label}</p>
                    <p className="truncate text-xs" style={{ color: "var(--muted)" }}>{row.hint}</p>
                  </div>
                  <Toggle on={row.on} onClick={row.toggle} label={row.label} />
                </div>
              ))}
            </div>

            <p className="label-caps mt-6 flex items-center gap-1.5" style={{ color: "var(--muted)" }}>
              <Clock size={13} style={{ color: "var(--accent-text)" }} /> Session limit
            </p>
            <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Session limit in minutes">
              {[10, 30, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={limit === m}
                  onClick={() => { setLimit(m); if (!running) setRemaining(m * 60); addLog(`Session limit set to ${m} minutes`); }}
                  className="cut-sm press py-2.5 text-sm font-black tabular-nums"
                  style={
                    limit === m
                      ? { background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--accent-line)", boxShadow: "0 10px 20px -10px rgba(17,17,17,.45)" }
                      : { background: "var(--chip-bg)", color: "var(--ink)", border: "1px solid var(--line)" }
                  }
                >
                  {m} MIN
                </button>
              ))}
            </div>

            {running ? (
              <button
                type="button"
                onClick={() => stopSession()}
                className="cut-btn press mt-5 flex w-full items-center justify-center gap-2 py-4 text-base font-black tracking-wide shadow-lg"
                style={{ background: GRAPHITE, color: WHITE, border: `1px solid ${SILVER}`, boxShadow: "0 16px 30px -14px rgba(17,17,17,.55)" }}
              >
                <Square size={17} fill="currentColor" /> STOP SESSION · <span className="tabular-nums">{fmtClock(remaining)}</span> LEFT
              </button>
            ) : (
              <button
                type="button"
                disabled={!canStart}
                onClick={startSession}
                className="cut-btn press mt-5 flex w-full items-center justify-center gap-2 py-4 text-base font-black tracking-wide disabled:cursor-not-allowed disabled:opacity-55"
                style={{ background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--accent-line)", boxShadow: "0 16px 30px -14px rgba(17,17,17,.45)" }}
              >
                <Play size={17} fill="currentColor" /> START WITH ZYRO
              </button>
            )}
            {!canStart && !running && (
              <p className="mt-2.5 text-center text-xs" style={{ color: "var(--muted)" }}>
                {!signedIn && !accessOn ? "Sign in and turn on app access to start." : !signedIn ? "Sign in to start." : `Turn on “${device.accessLabel}” to start.`}
              </p>
            )}
            {running && (
              <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-xs font-semibold" style={{ color: "var(--alert)" }}>
                <span className="live-dot h-2 w-2 rounded-full" style={{ background: "var(--accent-line)" }} />
                Zyro is watching{micActive ? " and listening" : ""} — interrupt or stop anytime.
              </p>
            )}
            <p className="mt-4 text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
              ZYRO by Zyronix is a working web prototype. A browser can't control other native apps directly, so the phone is a labelled demo — or share your real screen and Zyro watches that instead.
            </p>
          </div>

          {/* My Devices — demo pairing entries */}
          <div className="panel cut grad-edge relative p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-lg font-black">My Devices</h2>
              <span
                className="cut-sm px-2.5 py-1 text-[10px] font-black tracking-[0.14em]"
                style={{ border: `1px solid ${SILVER}`, color: "var(--muted)" }}
              >
                DEMO PAIRING
              </span>
              <span className="cut-sm px-2.5 py-0.5 text-xs font-black tabular-nums" style={{ background: "var(--primary-bg)", color: "var(--primary-ink)" }}>
                {myDevices.length}
              </span>
            </div>

            {myDevices.length === 0 ? (
              <p className="mt-3 text-sm" style={{ color: "var(--muted)" }}>No devices paired yet.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {myDevices.map((entry) => {
                  const info = DEVICES.find((d) => d.id === entry.type) ?? DEVICES[0];
                  return (
                    <li key={entry.id} className="panel-sm cut-sm flex items-center gap-3 p-3.5">
                      <span
                        className="cut-sm flex h-10 w-10 shrink-0 items-center justify-center"
                        style={{ background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--accent-line)" }}
                      >
                        {deviceIcon(entry.type)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 text-sm font-black">
                          <span className="live-dot h-2 w-2 shrink-0 rounded-full" style={{ background: "var(--ink)", border: `1px solid ${SILVER}` }} aria-hidden="true" />
                          <span className="truncate">{entry.name}</span>
                          <span className="shrink-0 text-xs font-bold" style={{ color: "var(--muted)" }}>Online</span>
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs tabular-nums" style={{ color: "var(--muted)" }}>
                          <span>{info.label}</span>
                          <span className="inline-flex items-center gap-1"><Battery size={13} /> {entry.battery}%</span>
                          <span>Last seen {entry.lastSeen}</span>
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (entry.type !== deviceId) switchDevice(entry.type);
                          else setNotice(`${entry.name} is already the selected device.`);
                        }}
                        aria-label={`Use ${entry.name}`}
                        className="cut-btn press shrink-0 px-3 py-2 text-[13px] font-black"
                        style={
                          deviceId === entry.type
                            ? { background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--accent-line)" }
                            : { background: "var(--chip-bg)", color: "var(--ink)", border: "1px solid var(--line-strong)" }
                        }
                      >
                        {deviceId === entry.type ? "Active" : "Use"}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeDevice(entry)}
                        aria-label={`Remove ${entry.name}`}
                        className="cut-btn press flex h-9 w-9 shrink-0 items-center justify-center"
                        style={{ background: "var(--chip-bg)", color: "var(--ink)", border: "1px solid var(--line-strong)" }}
                      >
                        <Trash2 size={15} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <button
              type="button"
              onClick={openConnect}
              className="cut-btn press mt-4 flex w-full items-center justify-center gap-2 py-3.5 text-[15px] font-black"
              style={{ background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--accent-line)", boxShadow: "0 14px 26px -14px rgba(17,17,17,.45)" }}
            >
              <Plus size={16} /> Add another device
            </button>
            <p className="mt-3 text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
              Demo pairing — paired devices show here in the prototype; no real remote connection is made.
            </p>
          </div>
        </section>

        {/* ---------- right: device + command + log ---------- */}
        <section aria-label="Device and commands" className="min-w-0 space-y-5">
          <div className="panel cut grad-edge relative p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span
                className="cut-sm px-3 py-1.5 text-[11px] font-black tracking-[0.12em]"
                style={{
                  background: sharing ? LIGHT_SILVER : "var(--primary-bg)",
                  color: sharing ? CHARCOAL : "var(--primary-ink)",
                  border: `1px solid ${SILVER}`,
                }}
              >
                {sharing ? "LIVE SHARE — YOUR REAL SCREEN" : "DEMO SCREEN"}
              </span>
              <span className="text-sm font-semibold" style={{ color: "var(--muted)" }}>{device.label}{isPhone ? "" : " · browser window"}</span>
              <span className="font-hud hidden text-xs font-bold tabular-nums sm:inline" style={{ color: "var(--accent-text)" }}>
                {aiState.toUpperCase()}
              </span>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMic}
                  aria-pressed={micActive}
                  className="cut-btn press flex items-center gap-2 px-3.5 py-2 text-sm font-bold"
                  style={{ background: "var(--chip-bg)", color: "var(--ink)", border: "1px solid var(--line-strong)" }}
                >
                  {micActive ? <Mic size={16} style={{ color: "var(--accent-text)" }} /> : <MicOff size={16} style={{ color: "var(--muted)" }} />}
                  {micLive ? (micMuted ? "Unmute mic" : "Mute mic") : "Turn mic on"}
                  <Waveform active={micActive} color="var(--accent-line)" />
                </button>
                <button
                  type="button"
                  onClick={shareRealScreen}
                  className="cut-btn press flex items-center gap-1.5 px-3.5 py-2 text-sm font-black"
                  style={{
                    background: sharing ? LIGHT_SILVER : "var(--primary-bg)",
                    color: sharing ? CHARCOAL : "var(--primary-ink)",
                    border: `1px solid ${SILVER}`,
                    boxShadow: "0 10px 20px -10px rgba(17,17,17,.45)",
                  }}
                >
                  <Monitor size={16} /> {sharing ? "Stop sharing" : "Share my real screen"}
                </button>
              </div>
            </div>

            {/* device frame — graphite metallic edge with a silver reflection, soft glass sheen */}
            <div className="flex justify-center">
              <div
                className="fade-swap shrink-0 p-[3px]"
                key={deviceId}
                style={{
                  width: isPhone ? "min(366px, 100%)" : "min(772px, 100%)",
                  maxWidth: "100%",
                  borderRadius: isPhone ? 46 : 18,
                  background: `linear-gradient(145deg,${GRAPHITE},${CHARCOAL} 32%,${LIGHT_SILVER} 54%,${CHARCOAL} 78%,${GRAPHITE})`,
                  boxShadow: "0 38px 70px -24px rgba(17,17,17,.5), 0 10px 24px -12px rgba(17,17,17,.3)",
                }}
              >
                <div
                  className={`relative overflow-hidden ${isPhone ? "aspect-[9/18.6]" : "aspect-[4/3.4] sm:aspect-[16/10.4]"}`}
                  style={{
                    background: WHITE,
                    borderRadius: isPhone ? 43 : 15,
                    border: isPhone ? `9px solid ${CHARCOAL}` : `7px solid ${GRAPHITE}`,
                  }}
                >
                  {sharing ? (
                    <video ref={videoRef} autoPlay playsInline muted className="absolute inset-0 h-full w-full object-contain" style={{ background: CHARCOAL }} aria-label="Your shared screen, live" />
                  ) : (
                    <>
                      <div
                        className="absolute inset-0"
                        style={{ background: `linear-gradient(165deg,${WHITE} 0%,${OFF_WHITE} 52%,${SOFT_PANEL} 100%)` }}
                      >
                        <div className="absolute -right-16 -top-16 h-52 w-52 rounded-full border" style={{ borderColor: "rgba(138,138,138,.4)" }} />
                        <div className="absolute -right-8 -top-8 h-52 w-52 rounded-full border" style={{ borderColor: "rgba(17,17,17,.1)" }} />
                        <div className="absolute -left-20 bottom-16 h-44 w-44 rounded-full border" style={{ borderColor: "rgba(199,199,194,.6)" }} />
                      </div>

                      {screen === "home" && (
                        <div className="absolute inset-0 flex flex-col px-5">
                          <div className={isPhone ? "pt-12" : "pt-11"}>
                            <p className={`font-display font-black leading-none ${isPhone ? "text-[clamp(1.8rem,6vw,2.6rem)]" : "text-[clamp(1.5rem,4vw,2.2rem)]"}`} style={{ color: CHARCOAL }}>{clock}</p>
                            <p className="mt-1 text-sm font-medium" style={{ color: SECONDARY }}>
                              {new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })} · Hyderabad 32° Sunny
                            </p>
                            <div className="mt-3 h-[2px] w-14" style={{ background: CHARCOAL }} aria-hidden="true" />
                          </div>
                          <div className={`grid gap-x-3 gap-y-3 sm:gap-y-4 ${isPhone ? "mt-6 grid-cols-4" : "mt-3 grid-cols-6 sm:mt-5"}`}>
                            {APPS.map((app) => (
                              <button
                                key={app.id}
                                type="button"
                                onClick={() => openAppManually(app)}
                                aria-label={`Open ${app.name}`}
                                className="press group flex flex-col items-center gap-1.5"
                              >
                                <span
                                  className="flex aspect-square w-full max-w-[52px] items-center justify-center sm:max-w-14"
                                  style={{
                                    background: app.tile,
                                    color: app.fg,
                                    border: `1px solid ${PLATINUM}`,
                                    clipPath: "polygon(11px 0,100% 0,100% calc(100% - 11px),calc(100% - 11px) 100%,0 100%,0 11px)",
                                    boxShadow: "inset 0 1px 0 rgba(255,255,255,.9), inset 0 -8px 14px rgba(17,17,17,.05)",
                                    filter: "drop-shadow(0 8px 10px rgba(17,17,17,.14))",
                                  }}
                                >
                                  {app.icon}
                                </span>
                                <span className="w-full max-w-full truncate text-center text-[11px] font-semibold" style={{ color: GRAPHITE }}>{app.name}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {screen !== "home" && <AppScreen appId={screen} typed={typed} flash={flash} />}

                      {penTarget && (
                        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                          <ellipse
                            className="pen-stroke"
                            cx={penTarget.x} cy={penTarget.y}
                            rx={isPhone ? 15 : 10} ry={isPhone ? 7.5 : 13}
                            fill="none" stroke={penTarget.color} strokeWidth="1.4" strokeLinecap="round"
                            transform={`rotate(-6 ${penTarget.x} ${penTarget.y})`}
                          />
                        </svg>
                      )}

                      {cursor && (
                        <div
                          className="cursor-glide pointer-events-none absolute z-20"
                          style={{ left: `${cursor.x}%`, top: `${cursor.y}%` }}
                          aria-hidden="true"
                        >
                          {tapping && (
                            <span className="ripple-ring absolute left-0 top-0 h-12 w-12 rounded-full border-[3px]" style={{ borderColor: CHARCOAL }} />
                          )}
                          <span
                            className="flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 rotate-45 items-center justify-center shadow-[0_8px_18px_rgba(17,17,17,.35)]"
                            style={{ background: CHARCOAL, border: `1px solid ${SILVER}` }}
                          >
                            <Zap size={14} className="-rotate-45" style={{ color: WHITE }} fill="currentColor" />
                          </span>
                        </div>
                      )}
                    </>
                  )}

                  {/* glass reflection */}
                  <div
                    className="pointer-events-none absolute inset-0 z-[25]"
                    style={{ background: "linear-gradient(118deg, rgba(255,255,255,.35) 0%, rgba(250,250,250,.1) 26%, transparent 42%)" }}
                    aria-hidden="true"
                  />

                  {/* status bar / browser chrome */}
                  {isPhone ? (
                    <div className="absolute inset-x-0 top-0 z-30 flex items-center justify-between px-6 pt-2.5 text-[11px] font-bold" style={{ color: CHARCOAL }}>
                      <span className="tabular-nums">{clock}</span>
                      <span className="absolute left-1/2 top-1.5 h-5 w-24 -translate-x-1/2 rounded-full" style={{ background: CHARCOAL }} aria-hidden="true" />
                      <span className="flex items-center gap-1.5"><Signal size={13} /><Wifi size={13} /><Battery size={16} /></span>
                    </div>
                  ) : (
                    <div className="absolute inset-x-0 top-0 z-30 flex items-center gap-2 px-3.5 py-2" style={{ background: `linear-gradient(180deg,${GRAPHITE},${CHARCOAL})` }}>
                      <span className="flex gap-1.5" aria-hidden="true">
                        <span className="h-3 w-3 rounded-full" style={{ background: SILVER }} /><span className="h-3 w-3 rounded-full" style={{ background: LIGHT_SILVER }} /><span className="h-3 w-3 rounded-full" style={{ background: WHITE }} />
                      </span>
                      <span className="font-hud ml-1 flex min-w-0 flex-1 items-center gap-1.5 truncate px-3 py-1 text-xs" style={{ background: "rgba(255,255,255,.12)", color: ON_DARK_MUTED }}>
                        ZYRO by Zyronix · {deviceId}
                      </span>
                      <Volume2 size={14} className="shrink-0" style={{ color: ON_DARK_MUTED }} />
                    </div>
                  )}

                  {/* caption bar — charcoal, pen-colored left edge */}
                  {caption && (
                    <div key={caption.key} className="caption-pop absolute inset-x-3 bottom-14 z-30 flex justify-center">
                      <p
                        className="max-w-full px-4 py-2.5 text-center text-sm font-bold leading-snug [overflow-wrap:anywhere]"
                        style={{
                          background: "rgba(17,17,17,.94)",
                          color: "#FFFFFF",
                          borderLeft: `4px solid ${caption.color}`,
                          clipPath: "polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)",
                          boxShadow: "0 12px 24px -10px rgba(17,17,17,.5)",
                        }}
                        role="status"
                      >
                        {caption.text}
                      </p>
                    </div>
                  )}

                  {/* home / back bar */}
                  <div className="absolute inset-x-0 bottom-0 z-30 flex items-center justify-center gap-5 pb-2.5 pt-1">
                    <button
                      type="button"
                      aria-label="Back"
                      onClick={() => {
                        if (screen !== "home") { setScreen("home"); setTyped(""); addLog("Went back to home screen"); }
                        else setNotice("You're already on the home screen.");
                      }}
                      className="cut-sm press flex h-9 w-9 items-center justify-center"
                      style={{ background: "rgba(17,17,17,.85)", color: WHITE }}
                    >
                      <ChevronLeft size={19} />
                    </button>
                    <button
                      type="button"
                      aria-label="Home"
                      onClick={() => {
                        clearTimers(); setBusy(false); setScreen("home"); setTyped("");
                        setCursor(null); setPenTarget(null); setCaption(null); setStep(null);
                        setAiState(running ? "Watching" : "Idle");
                        addLog("Pressed Home");
                      }}
                      className="cut-sm press flex h-9 w-12 items-center justify-center"
                      style={{ background: "rgba(17,17,17,.85)", color: WHITE }}
                    >
                      <Home size={17} />
                    </button>
                    <button
                      type="button"
                      aria-label="Clear caption"
                      onClick={() => {
                        if (caption) { setCaption(null); addLog("Caption cleared"); }
                        else setNotice("No caption on screen to clear.");
                      }}
                      className="cut-sm press flex h-9 w-9 items-center justify-center"
                      style={{ background: "rgba(17,17,17,.55)", color: WHITE }}
                    >
                      <Eraser size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* step progress */}
            <div className="mx-auto mt-5 max-w-2xl" aria-live="polite">
              {step ? (
                <div>
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="label-caps" style={{ color: "var(--accent-text)" }}>Step {step.n} / {step.total}</p>
                    <p className="truncate text-sm font-bold">{step.label}</p>
                    <p className="font-hud text-xs font-bold tabular-nums" style={{ color: "var(--accent-line)" }}>{aiState.toUpperCase()}</p>
                  </div>
                  <div className="mt-2 flex gap-1.5" role="progressbar" aria-valuenow={step.n} aria-valuemin={0} aria-valuemax={step.total} aria-label={`Step ${step.n} of ${step.total}: ${step.label}`}>
                    {Array.from({ length: step.total }).map((_, i) => (
                      <span key={i} className="h-[5px] flex-1 overflow-hidden" style={{ background: "var(--line)" }}>
                        <span
                          className="step-fill block h-full w-full"
                          style={{
                            background: "var(--ink)",
                            transform: i < step.n ? "scaleX(1)" : "scaleX(0)",
                          }}
                        />
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-3">
                  <p className="label-caps" style={{ color: "var(--muted)" }}>Agent</p>
                  <p className="text-sm font-semibold" style={{ color: "var(--muted)" }}>
                    {busy ? "Working…" : running ? "Watching your screen" : "Idle — start a session"}
                  </p>
                  <p className="font-hud text-xs font-bold tabular-nums" style={{ color: "var(--muted)" }}>{latency} ms</p>
                </div>
              )}
            </div>

            {notice && (
              <p
                role="status"
                className="cut-sm mx-auto mt-4 max-w-xl px-4 py-3 text-center text-sm font-medium leading-relaxed [overflow-wrap:anywhere]"
                style={{ background: "var(--notice-bg)", color: "var(--notice-ink)", border: "1px solid var(--notice-line)" }}
              >
                {notice}
              </p>
            )}

            {/* command bar */}
            <div className="mx-auto mt-5 max-w-2xl">
              <div className="panel-sm cut flex items-center gap-2 p-1.5 pl-5">
                <input
                  value={command}
                  onChange={(e) => setCommand(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") runCommand(command); }}
                  placeholder="Tell Zyro what to do…"
                  aria-label="Tell Zyro what to do"
                  className="min-w-0 flex-1 bg-transparent text-base outline-none"
                  style={{ color: "var(--ink)" }}
                />
                <button
                  type="button"
                  onClick={voiceCommand}
                  aria-label={listening ? "Stop listening" : "Speak a command"}
                  aria-pressed={listening}
                  className="cut-btn press flex h-11 w-11 shrink-0 items-center justify-center"
                  style={{
                    background: listening ? LIGHT_SILVER : "var(--primary-bg)",
                    color: listening ? CHARCOAL : "var(--primary-ink)",
                    border: `1px solid ${SILVER}`,
                    boxShadow: "0 10px 20px -10px rgba(17,17,17,.45)",
                  }}
                >
                  <Mic size={19} className={listening ? "animate-pulse" : ""} />
                </button>
                <button
                  type="button"
                  onClick={() => runCommand(command)}
                  disabled={!command.trim()}
                  className="cut-btn press flex h-11 shrink-0 items-center gap-1.5 px-5 font-black disabled:opacity-40"
                  style={{ background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--accent-line)", boxShadow: "0 12px 24px -12px rgba(17,17,17,.45)" }}
                >
                  <Send size={16} /> Send
                </button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="label-caps flex items-center gap-1.5" style={{ color: "var(--muted)" }}>
                  <Languages size={14} style={{ color: "var(--accent-text)" }} /> Voice
                </span>
                {VOICE_LANGS.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    aria-pressed={voiceLang === lang.code}
                    aria-label={`Voice language: ${lang.label}`}
                    onClick={() => {
                      if (lang.code === voiceLang) return;
                      if (listening) stopListening();
                      setVoiceLang(lang.code);
                      addLog(`Voice language set to ${lang.label} (${lang.code})`);
                      setNotice(`Voice language: ${lang.label}. Tap the mic and speak — try “instagram open chey”.`);
                    }}
                    className="cut-sm press px-3 py-1.5 text-[13px] font-bold"
                    style={
                      voiceLang === lang.code
                        ? { background: "var(--primary-bg)", color: "var(--primary-ink)", border: "1px solid var(--accent-line)", boxShadow: "0 8px 18px -8px rgba(17,17,17,.4)" }
                        : { background: "var(--chip-bg)", color: "var(--ink)", border: "1px solid var(--line-strong)" }
                    }
                  >
                    {lang.label}
                  </button>
                ))}
                {listening && (
                  <span className="ml-auto flex items-center gap-2 text-sm font-bold" style={{ color: "var(--alert)" }} role="status">
                    Listening — speak now <Waveform active color="var(--accent-line)" />
                  </span>
                )}
              </div>
              {busy && !listening && <p className="mt-2 text-center text-sm font-medium" style={{ color: "var(--muted)" }}>Zyro is working — watch the screen. Stop anytime.</p>}

              <div className="mt-3.5 flex flex-wrap justify-center gap-2">
                {CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => runCommand(chip)}
                    className="cut-sm press lift px-3.5 py-2 text-[13px] font-semibold"
                    style={{ background: "var(--chip-bg)", color: "var(--ink)", border: "1px solid var(--line-strong)" }}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* activity log */}
          <div className="panel cut p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <h2 className="font-display text-lg font-black">Zyro activity</h2>
              <span className="cut-sm px-2.5 py-0.5 text-xs font-black tabular-nums" style={{ background: "var(--primary-bg)", color: "var(--primary-ink)" }}>{log.length}</span>
              <button
                type="button"
                onClick={clearLog}
                disabled={log.length === 0}
                className="cut-btn press ml-auto flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-bold disabled:opacity-40"
                style={{ background: "var(--chip-bg)", color: "var(--ink)", border: "1px solid var(--line-strong)" }}
              >
                <Trash2 size={15} /> Clear log
              </button>
            </div>
            <div className="mt-3 max-h-56 overflow-y-auto pr-1">
              {log.length === 0 ? (
                <p className="py-3 text-sm" style={{ color: "var(--muted)" }}>Nothing yet — sign in and start with Zyro.</p>
              ) : (
                <ul>
                  {log.map((e) => (
                    <li key={e.id} className="flex gap-3 py-2 text-sm" style={{ borderBottom: "1px solid var(--line)" }}>
                      <span className="font-hud shrink-0 text-xs leading-5 tabular-nums" style={{ color: "var(--muted)" }}>{e.time}</span>
                      <span className="min-w-0 [overflow-wrap:anywhere]">{e.text}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* install + contact footer */}
      <footer className="mx-auto max-w-[1400px] px-4 pb-8 sm:px-6">
        <div className="graphite-panel cut grad-edge relative flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4">
          <span className="flex items-center gap-2.5">
            <LogoMark size={32} />
            <span className="font-display text-base font-black">Install ZYRO on {device.label}</span>
          </span>
          <p className="min-w-[220px] flex-1 text-sm leading-relaxed [overflow-wrap:anywhere]" style={{ color: "var(--on-footer-muted)" }}>{device.install}</p>
          <a
            href="mailto:zyronixlabs@gmail.com"
            className="cut-btn press flex items-center gap-2 px-4 py-2.5 text-sm font-bold"
            style={{ background: WHITE, color: CHARCOAL, border: `1px solid ${SILVER}` }}
          >
            <Mail size={16} /> zyronixlabs@gmail.com
          </a>
          {user && (
            <button
              type="button"
              onClick={signOutToWelcome}
              className="cut-btn press flex items-center gap-2 px-4 py-2.5 text-sm font-bold"
              style={{ background: "transparent", color: WHITE, border: `1px solid ${SILVER}` }}
            >
              <LogOut size={16} /> Sign out / Switch user
            </button>
          )}
          <span className="w-full text-xs" style={{ color: "var(--on-footer-muted)" }}>
            ZYRO by Zyronix — say it, Zyro does it. Works in the browser on PC, laptop, Mac, Android &amp; iPhone, no app store needed.
          </span>
        </div>
      </footer>
    </div>
  );
}
