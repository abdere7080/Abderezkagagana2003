import { useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCheck,
  ChevronDown,
  CircleHelp,
  FileText,
  Headphones,
  MessageCircle,
  Mic2,
  MoreHorizontal,
  Phone,
  Play,
  Search,
  Send,
  Settings2,
  Smile,
  Sparkles,
  Video,
  Volume2,
  X,
} from "lucide-react";

type Person = {
  id: string;
  name: string;
  preview: string;
  time: string;
  unread?: number;
  online?: boolean;
  initials: string;
  tone: string;
};

const people: Person[] = [
  { id: "sara", name: "سارة العتيبي", preview: "أرسلت لك رسالة صوتية", time: "الآن", unread: 2, online: true, initials: "س", tone: "#bb8e75" },
  { id: "omar", name: "عمر الحربي", preview: "كان المكان هادئًا جدًا...", time: "١٠:٤٨", online: true, initials: "ع", tone: "#728b9b" },
  { id: "noura", name: "نورة السالم", preview: "وصلت البيت، شكرًا على اليوم", time: "١٠:٢٢", initials: "ن", tone: "#a17f96" },
  { id: "yousef", name: "يوسف القحطاني", preview: "تسجيل صوتي · 0:18", time: "أمس", initials: "ي", tone: "#9a8b69" },
  { id: "lama", name: "لمى فهد", preview: "هذا الكتاب أعجبني كثيرًا", time: "أمس", initials: "ل", tone: "#718d7e" },
  { id: "khalid", name: "خالد منصور", preview: "أراك في نهاية الأسبوع", time: "الثلاثاء", initials: "خ", tone: "#9b7771" },
  { id: "reem", name: "ريم الدوسري", preview: "قرأت رسالتك، جميلة جدًا", time: "الإثنين", initials: "ر", tone: "#7b829d" },
];

const waveform = [5, 10, 7, 14, 9, 17, 11, 7, 13, 19, 9, 15, 7, 12, 18, 8, 13, 6, 10, 16, 8, 12, 5, 9, 14, 7, 11, 5];

function Avatar({ person, size = "normal" }: { person: Person; size?: "normal" | "small" | "large" }) {
  return (
    <span className={`mp-avatar mp-avatar-${size}`} style={{ background: person.tone }} aria-label={person.name}>
      {person.initials}
      {person.online && <i className="mp-online-dot" />}
    </span>
  );
}

function VoiceBubble({
  outgoing = false,
  person,
  duration,
  time,
  playing,
  onToggle,
}: {
  outgoing?: boolean;
  person: Person;
  duration: string;
  time: string;
  playing: boolean;
  onToggle: () => void;
}) {
  return (
    <article className={`mp-message mp-voice ${outgoing ? "mp-outgoing" : "mp-incoming"}`}>
      {!outgoing && <Avatar person={person} size="small" />}
      <div className="mp-voice-content">
        <button className="mp-play" aria-label={playing ? "إيقاف الرسالة الصوتية" : "تشغيل الرسالة الصوتية"} onClick={onToggle}>
          {playing ? <Volume2 size={16} /> : <Play size={15} fill="currentColor" />}
        </button>
        <div className="mp-wave-wrap">
          <div className="mp-wave" aria-label="موجة صوتية">
            {waveform.map((height, index) => <i key={index} style={{ height: `${height}px` }} />)}
          </div>
          <div className="mp-voice-meta"><span>{duration}</span><time>{time}</time></div>
        </div>
        {outgoing && <Avatar person={{ ...person, initials: "أ", tone: "#677f9d" }} size="small" />}
      </div>
    </article>
  );
}

export function Reference() {
  const [activeId, setActiveId] = useState("sara");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  const [playing, setPlaying] = useState<string | null>(null);
  const [activeNav, setActiveNav] = useState("Chat");
  const [utilityMessage, setUtilityMessage] = useState("");
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [showMore, setShowMore] = useState(false);

  const filteredPeople = useMemo(
    () => people.filter((person) => person.name.includes(search.trim()) || person.preview.includes(search.trim())),
    [search],
  );
  const activePerson = people.find((person) => person.id === activeId) ?? people[0];

  const sendMessage = () => {
    const next = draft.trim();
    if (!next) return;
    setMessages((current) => [...current, next]);
    setDraft("");
    setUtilityMessage("");
  };

  const togglePlay = (id: string) => setPlaying((current) => current === id ? null : id);

  return (
    <div className={`mp-app ${mobileChatOpen ? "mp-mobile-chat-open" : ""}`} dir="ltr">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&display=swap');
        .mp-app {
          --mp-rail: #C5D9FF;
          --mp-list: #15191F;
          --mp-panel: #000000;
          --mp-out: #B5D0FF;
          --mp-in: #292D33;
          --mp-muted: #858b96;
          --mp-line: rgba(255,255,255,.075);
          width: 100%; min-height: 100dvh; display: flex; overflow: hidden;
          background: #101318; color: #eff1f5;
          font-family: 'IBM Plex Sans Arabic','DM Sans',sans-serif;
          -webkit-font-smoothing: antialiased;
        }
        .mp-app *, .mp-app *::before, .mp-app *::after { box-sizing: border-box; }
        .mp-app button, .mp-app input { font: inherit; }
        .mp-app button { border: 0; cursor: pointer; }
        .mp-rail {
          width: 82px; flex: 0 0 82px; min-height: 100dvh; background: var(--mp-rail);
          display: flex; flex-direction: column; align-items: center; padding: 22px 10px 17px; gap: 13px;
        }
        .mp-brand {
          display: grid; place-items: center; width: 42px; height: 42px; margin-bottom: 31px;
          color: #182333; background: rgba(255,255,255,.58); border-radius: 14px 14px 14px 5px;
          font-weight: 700; font-size: 23px; direction: rtl;
        }
        .mp-nav-button {
          width: 62px; min-height: 65px; background: transparent; color: #526580; border-radius: 14px;
          display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
          transition: background .18s ease, color .18s ease, transform .18s ease;
        }
        .mp-nav-button:hover { transform: translateY(-2px); }
        .mp-nav-button.is-active { color: #17253c; background: rgba(255,255,255,.48); }
        .mp-nav-button span { font-family: 'DM Sans',sans-serif; font-size: 10px; font-weight: 600; }
        .mp-rail-spacer { flex: 1; }
        .mp-rail-profile { width: 34px; height: 34px; border-radius: 12px; display: grid; place-items: center; background: #7188a7; color: #f3f6fb; font-size: 14px; font-weight: 700; }
        .mp-conversations {
          width: 326px; flex: 0 0 326px; min-height: 100dvh; display: flex; flex-direction: column;
          color: #f1f2f5; background: var(--mp-list); border-right: 1px solid rgba(255,255,255,.045);
        }
        .mp-list-head { padding: 27px 21px 15px; }
        .mp-list-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 21px; }
        .mp-list-title { color: #f5f6f8; font-size: 21px; font-weight: 600; letter-spacing: -.03em; }
        .mp-head-tools { display: flex; align-items: center; gap: 5px; }
        .mp-quiet-icon, .mp-head-icon { color: #9ca3af; background: transparent; width: 31px; height: 31px; border-radius: 9px; display: grid; place-items: center; transition: background .18s,color .18s; }
        .mp-quiet-icon:hover, .mp-head-icon:hover { color: #fff; background: rgba(255,255,255,.09); }
        .mp-search { height: 40px; display: flex; align-items: center; gap: 9px; padding: 0 12px; color: #8d949e; border: 1px solid rgba(255,255,255,.07); border-radius: 10px; background: #1d2128; }
        .mp-search input { min-width: 0; width: 100%; color: #e6e8ec; background: transparent; border: 0; outline: 0; font-size: 12px; direction: rtl; }
        .mp-search input::placeholder { color: #858b95; }
        .mp-list-caption { padding: 13px 22px 7px; display: flex; align-items: center; justify-content: space-between; color: #747b86; font-size: 10px; font-weight: 600; }
        .mp-list-caption span:last-child { color: #69717c; font-family: 'DM Sans',sans-serif; }
        .mp-person-list { padding: 0 9px 16px; overflow-y: auto; }
        .mp-person-row {
          width: 100%; display: flex; align-items: center; gap: 11px; padding: 11px 11px;
          background: transparent; color: inherit; text-align: left; border-radius: 12px;
          transition: background .16s,color .16s; direction: ltr;
        }
        .mp-person-row:hover:not(.is-selected) { background: rgba(255,255,255,.045); }
        .mp-person-row.is-selected { background: var(--mp-out); color: #172337; }
        .mp-avatar { position: relative; flex: 0 0 auto; display: inline-grid; place-items: center; border-radius: 14px 14px 14px 5px; color: #f7f4f0; font-weight: 600; direction: rtl; }
        .mp-avatar-normal { width: 44px; height: 44px; font-size: 17px; }
        .mp-avatar-small { width: 30px; height: 30px; border: 2px solid #000; font-size: 12px; }
        .mp-avatar-large { width: 44px; height: 44px; font-size: 17px; }
        .mp-online-dot { position: absolute; width: 10px; height: 10px; left: -2px; bottom: -1px; border: 2px solid #15191f; border-radius: 50%; background: #76c69a; }
        .mp-person-row.is-selected .mp-online-dot { border-color: var(--mp-out); }
        .mp-person-details { min-width: 0; flex: 1; direction: rtl; text-align: right; }
        .mp-person-firstline { display: flex; justify-content: space-between; align-items: center; gap: 6px; }
        .mp-person-name { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-weight: 600; }
        .mp-person-time { flex: 0 0 auto; color: #777e89; font-size: 9px; font-family: 'DM Sans',sans-serif; direction: ltr; }
        .is-selected .mp-person-time { color: #546783; }
        .mp-person-bottom { margin-top: 5px; display: flex; align-items: center; justify-content: space-between; gap: 6px; }
        .mp-person-preview { overflow: hidden; color: #858b95; text-overflow: ellipsis; white-space: nowrap; font-size: 10px; font-weight: 400; }
        .is-selected .mp-person-preview { color: #42536d; }
        .mp-unread { display: inline-grid; place-items: center; min-width: 18px; height: 18px; padding: 0 5px; border-radius: 10px; color: #111923; background: #b5d0ff; font: 600 9px 'DM Sans',sans-serif; }
        .mp-selected-unread { background: #243b5e; color: #eaf1ff; }
        .mp-list-footer { display: flex; align-items: center; gap: 9px; margin-top: auto; padding: 15px 19px; border-top: 1px solid var(--mp-line); color: #8d949d; font-size: 10px; }
        .mp-footer-label { flex: 1; }
        .mp-chat-shell { min-width: 0; flex: 1; min-height: 100dvh; padding: 13px; background: #0d1014; }
        .mp-chat {
          height: calc(100dvh - 26px); min-height: 620px; display: flex; flex-direction: column; overflow: hidden;
          background: var(--mp-panel); border-radius: 19px; border: 1px solid rgba(255,255,255,.065);
        }
        .mp-chat-header { min-height: 74px; display: flex; align-items: center; gap: 12px; padding: 0 24px; border-bottom: 1px solid rgba(255,255,255,.075); }
        .mp-header-info { display: flex; align-items: center; gap: 11px; min-width: 0; flex: 1; }
        .mp-header-copy { display: flex; flex-direction: column; gap: 4px; direction: rtl; text-align: right; }
        .mp-header-copy strong { color: #f0f1f4; font-size: 13px; font-weight: 600; }
        .mp-header-copy span { display: flex; align-items: center; gap: 6px; color: #878e98; font-size: 9px; }
        .mp-status-dot { display: inline-block; width: 6px; height: 6px; border-radius: 50%; background: #64c58b; }
        .mp-header-actions { display: flex; align-items: center; gap: 8px; color: #a6abb4; }
        .mp-header-actions .mp-head-icon { width: 34px; height: 34px; }
        .mp-header-divider { height: 25px; width: 1px; background: rgba(255,255,255,.1); margin: 0 4px; }
        .mp-mobile-back { display: none; width: 32px; height: 32px; color: #aeb4be; background: transparent; }
        .mp-message-area { position: relative; flex: 1; overflow-y: auto; display: flex; flex-direction: column; padding: 24px clamp(18px,4vw,62px) 14px; }
        .mp-date-separator { display: flex; align-items: center; justify-content: center; gap: 12px; margin: 2px 0 25px; color: #c5d9ff; font-size: 10px; font-weight: 500; }
        .mp-date-separator::before, .mp-date-separator::after { content: ""; width: 34px; height: 1px; background: rgba(181,208,255,.25); }
        .mp-message-stack { display: flex; flex-direction: column; gap: 17px; }
        .mp-message { width: fit-content; max-width: min(76%, 500px); display: flex; align-items: flex-end; gap: 8px; }
        .mp-incoming { align-self: flex-start; }
        .mp-outgoing { align-self: flex-end; }
        .mp-text-message { padding: 11px 15px 9px; border-radius: 15px; }
        .mp-text-message.mp-incoming { border-top-left-radius: 4px; background: var(--mp-in); color: #eceef2; }
        .mp-text-message.mp-outgoing { border-top-right-radius: 4px; background: var(--mp-out); color: #172337; }
        .mp-message-copy { margin: 0; direction: rtl; text-align: right; font-size: 13px; line-height: 1.9; overflow-wrap: anywhere; }
        .mp-message-foot { display: flex; align-items: center; justify-content: flex-end; gap: 5px; margin-top: 4px; color: #868d98; font: 9px 'DM Sans',sans-serif; }
        .mp-outgoing .mp-message-foot { color: #526782; }
        .mp-checks { display: inline-flex; align-items: center; color: #718cba; }
        .mp-incoming .mp-checks { display: none; }
        .mp-voice { gap: 8px; padding: 8px 10px; }
        .mp-voice.mp-incoming { background: var(--mp-in); border-radius: 15px 15px 15px 4px; }
        .mp-voice.mp-outgoing { background: var(--mp-out); border-radius: 15px 15px 4px 15px; }
        .mp-voice-content { min-width: 220px; display: flex; align-items: center; gap: 10px; }
        .mp-play { width: 32px; height: 32px; flex: 0 0 auto; display: grid; place-items: center; color: #e8ecf3; background: rgba(255,255,255,.11); border-radius: 50%; transition: transform .15s,background .15s; }
        .mp-play:hover { transform: scale(1.06); background: rgba(255,255,255,.18); }
        .mp-outgoing .mp-play { color: #1c2d47; background: rgba(30,54,85,.12); }
        .mp-wave-wrap { flex: 1; min-width: 0; }
        .mp-wave { height: 22px; display: flex; align-items: center; justify-content: space-between; gap: 3px; }
        .mp-wave i { flex: 1; max-width: 3px; min-height: 4px; border-radius: 3px; background: #8d929b; opacity: .92; }
        .mp-outgoing .mp-wave i { background: #617a9e; }
        .mp-voice-meta { display: flex; align-items: center; justify-content: space-between; margin-top: 2px; color: #9da3ac; font: 9px 'DM Sans',sans-serif; direction: ltr; }
        .mp-outgoing .mp-voice-meta { color: #556b89; }
        .mp-typing { display: flex; align-items: center; gap: 9px; align-self: flex-start; margin: 8px 0 0 1px; }
        .mp-typing-pill { height: 30px; display: flex; align-items: center; gap: 4px; padding: 0 12px; background: #20242a; border-radius: 12px 12px 12px 4px; }
        .mp-typing-pill i { width: 4px; height: 4px; display: block; border-radius: 50%; background: #a1a7b1; animation: mp-type 1.2s ease-in-out infinite; }
        .mp-typing-pill i:nth-child(2) { animation-delay: .16s; } .mp-typing-pill i:nth-child(3) { animation-delay: .32s; }
        @keyframes mp-type { 0%,60%,100% { transform: translateY(0); opacity: .45; } 30% { transform: translateY(-4px); opacity: 1; } }
        .mp-typing-label { color: #737b86; font-size: 9px; direction: rtl; }
        .mp-user-added { animation: mp-in .25s ease both; }
        @keyframes mp-in { from { opacity: 0; transform: translateY(7px); } to { opacity: 1; transform: translateY(0); } }
        .mp-compose-area { padding: 8px clamp(18px,4vw,62px) 18px; }
        .mp-composer { min-height: 54px; display: flex; align-items: center; gap: 11px; padding: 8px 10px 8px 14px; border: 1px solid rgba(255,255,255,.035); border-radius: 13px; background: #1B1D22; }
        .mp-composer button { flex: 0 0 auto; display: grid; place-items: center; color: #9298a2; background: transparent; width: 31px; height: 31px; border-radius: 8px; transition: color .16s,background .16s; }
        .mp-composer button:hover { color: #f0f2f6; background: rgba(255,255,255,.08); }
        .mp-composer input { flex: 1; min-width: 0; outline: 0; border: 0; color: #ecedf0; background: transparent; direction: rtl; text-align: right; font-size: 12px; }
        .mp-composer input::placeholder { color: #7d838e; }
        .mp-composer .mp-send { width: 35px; height: 35px; color: #18253a; border-radius: 10px; background: var(--mp-out); }
        .mp-composer .mp-send:hover { color: #111a29; background: #c8dcff; }
        .mp-compose-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding-top: 10px; }
        .mp-utilities { display: flex; gap: 7px; flex-wrap: wrap; }
        .mp-utility {
          min-height: 29px; display: inline-flex; align-items: center; gap: 6px; padding: 0 10px;
          color: #969ca6; background: #1b1d22; border: 1px solid rgba(255,255,255,.035) !important;
          border-radius: 8px; font-size: 9px; transition: color .17s,background .17s,border-color .17s;
        }
        .mp-utility:hover, .mp-utility.is-pressed { color: #d6e3fa; background: #242a34; border-color: rgba(181,208,255,.22) !important; }
        .mp-compose-hint { color: #555c66; font-size: 9px; direction: rtl; }
        .mp-toast { position: absolute; z-index: 2; left: 50%; bottom: 79px; transform: translateX(-50%); padding: 9px 14px; border: 1px solid rgba(181,208,255,.18); border-radius: 9px; background: #202733; color: #dbe6f8; font-size: 10px; box-shadow: 0 8px 22px rgba(0,0,0,.3); white-space: nowrap; }
        .mp-empty-search { margin: 28px 13px; color: #818894; text-align: center; font-size: 11px; line-height: 1.8; }
        .mp-utility-pop { position: relative; }
        .mp-more-menu { position: absolute; z-index: 5; top: 39px; right: 0; min-width: 150px; padding: 5px; border: 1px solid rgba(255,255,255,.08); border-radius: 10px; background: #1d2128; box-shadow: 0 12px 30px rgba(0,0,0,.35); }
        .mp-more-menu button { width: 100%; display: flex; gap: 8px; align-items: center; padding: 9px; text-align: right; color: #b9bec7; background: transparent; border-radius: 6px; font-size: 10px; }
        .mp-more-menu button:hover { background: rgba(255,255,255,.07); color: #fff; }
        @media (max-width: 980px) {
          .mp-conversations { width: 290px; flex-basis: 290px; }
          .mp-rail { width: 72px; flex-basis: 72px; }
          .mp-person-row { padding: 10px 8px; }
          .mp-message-area { padding-left: 27px; padding-right: 27px; }
          .mp-compose-area { padding-left: 27px; padding-right: 27px; }
        }
        @media (max-width: 700px) {
          .mp-app { position: relative; min-height: 100dvh; }
          .mp-rail { width: 62px; flex-basis: 62px; padding: 16px 5px 12px; gap: 7px; }
          .mp-brand { width: 37px; height: 37px; margin-bottom: 22px; font-size: 20px; }
          .mp-nav-button { width: 52px; min-height: 58px; }
          .mp-nav-button span { font-size: 9px; }
          .mp-rail-profile { width: 31px; height: 31px; }
          .mp-conversations { width: calc(100% - 62px); flex: 1; min-height: 100dvh; }
          .mp-list-head { padding: 21px 17px 13px; }
          .mp-list-title { font-size: 20px; }
          .mp-person-list { padding: 0 8px 14px; }
          .mp-chat-shell { position: absolute; inset: 0 0 0 62px; z-index: 4; padding: 0; background: #000; transform: translateX(102%); transition: transform .25s ease; }
          .mp-app.mp-mobile-chat-open .mp-chat-shell { transform: translateX(0); }
          .mp-chat { height: 100dvh; min-height: 0; border: 0; border-radius: 0; }
          .mp-chat-header { min-height: 67px; padding: 0 14px; gap: 8px; }
          .mp-mobile-back { display: grid; place-items: center; }
          .mp-header-info { gap: 8px; }
          .mp-avatar-large { width: 38px; height: 38px; }
          .mp-header-actions { gap: 2px; }
          .mp-header-actions .mp-head-icon { width: 30px; height: 30px; }
          .mp-header-divider { display: none; }
          .mp-message-area { padding: 21px 15px 12px; }
          .mp-message { max-width: 88%; }
          .mp-message-copy { font-size: 12px; }
          .mp-voice-content { min-width: 188px; }
          .mp-compose-area { padding: 8px 12px 12px; }
          .mp-compose-foot { align-items: flex-start; }
          .mp-utilities { gap: 5px; }
          .mp-utility { min-height: 28px; padding: 0 8px; font-size: 8px; }
          .mp-compose-hint { display: none; }
          .mp-toast { bottom: 83px; max-width: calc(100% - 24px); overflow: hidden; text-overflow: ellipsis; }
        }
        @media (max-width: 390px) {
          .mp-rail { width: 54px; flex-basis: 54px; }
          .mp-nav-button { width: 46px; }
          .mp-conversations { width: calc(100% - 54px); }
          .mp-chat-shell { left: 54px; }
          .mp-list-head { padding-left: 12px; padding-right: 12px; }
          .mp-utilities { gap: 4px; }
          .mp-utility { padding: 0 6px; }
        }
      `}</style>

      <div className={`mp-app-inner ${mobileChatOpen ? "mp-mobile-chat-open" : ""}`} style={{ display: "contents" }}>
        <nav className="mp-rail" aria-label="التنقل الرئيسي">
          <div className="mp-brand" aria-label="Mopoly">م</div>
          <button className={`mp-nav-button ${activeNav === "Chat" ? "is-active" : ""}`} onClick={() => setActiveNav("Chat")} aria-label="Chat">
            <MessageCircle size={19} strokeWidth={1.8} /><span>Chat</span>
          </button>
          <button className={`mp-nav-button ${activeNav === "Video" ? "is-active" : ""}`} onClick={() => { setActiveNav("Video"); setUtilityMessage("مكالمات الفيديو ستكون متاحة قريبًا"); }} aria-label="Video">
            <Video size={19} strokeWidth={1.8} /><span>Video</span>
          </button>
          <button className={`mp-nav-button ${activeNav === "Tasks" ? "is-active" : ""}`} onClick={() => { setActiveNav("Tasks"); setUtilityMessage("لا توجد مهام جديدة الآن"); }} aria-label="Tasks">
            <FileText size={19} strokeWidth={1.8} /><span>Tasks</span>
          </button>
          <div className="mp-rail-spacer" />
          <button className="mp-nav-button" onClick={() => setUtilityMessage("إعدادات الحساب")} aria-label="الإعدادات"><Settings2 size={18} /><span>More</span></button>
          <div className="mp-rail-profile" aria-label="ملفك الشخصي">أ</div>
        </nav>

        <aside className="mp-conversations" aria-label="قائمة المحادثات">
          <div className="mp-list-head">
            <div className="mp-list-top">
              <strong className="mp-list-title" dir="rtl">المحادثات</strong>
              <div className="mp-head-tools">
                <button className="mp-quiet-icon" onClick={() => setUtilityMessage("محادثة جديدة")} aria-label="محادثة جديدة"><MessageCircle size={17} /></button>
                <button className="mp-quiet-icon" onClick={() => setUtilityMessage("خيارات المحادثات")} aria-label="المزيد"><MoreHorizontal size={19} /></button>
              </div>
            </div>
            <label className="mp-search">
              <Search size={15} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث في محادثاتك" aria-label="ابحث في محادثاتك" />
              {search && <button className="mp-quiet-icon" onClick={() => setSearch("")} aria-label="مسح البحث"><X size={13} /></button>}
            </label>
          </div>
          <div className="mp-list-caption" dir="rtl"><span>الأحدث</span><span>كل الرسائل</span></div>
          <div className="mp-person-list">
            {filteredPeople.length ? filteredPeople.map((person) => (
              <button key={person.id} className={`mp-person-row ${activeId === person.id ? "is-selected" : ""}`} onClick={() => { setActiveId(person.id); setMobileChatOpen(true); setMessages([]); }}>
                <Avatar person={person} />
                <span className="mp-person-details">
                  <span className="mp-person-firstline"><span className="mp-person-name">{person.name}</span><time className="mp-person-time">{person.time}</time></span>
                  <span className="mp-person-bottom"><span className="mp-person-preview">{person.preview}</span>{person.unread && <span className={`mp-unread ${activeId === person.id ? "mp-selected-unread" : ""}`}>{person.unread}</span>}</span>
                </span>
              </button>
            )) : <p className="mp-empty-search" dir="rtl">لا توجد محادثات تطابق هذا البحث.<br />جرّب اسمًا آخر.</p>}
          </div>
          <div className="mp-list-footer" dir="rtl">
            <CircleHelp size={16} /><span className="mp-footer-label">مساعدة موپولي</span><ChevronDown size={14} />
          </div>
        </aside>

        <main className="mp-chat-shell">
          <section className="mp-chat" aria-label={`محادثة ${activePerson.name}`}>
            <header className="mp-chat-header">
              <button className="mp-mobile-back" aria-label="العودة للمحادثات" onClick={() => setMobileChatOpen(false)}><ArrowLeft size={19} /></button>
              <div className="mp-header-info">
                <Avatar person={activePerson} size="large" />
                <div className="mp-header-copy">
                  <strong>{activePerson.name}</strong>
                  <span><i className="mp-status-dot" /> متصلة الآن</span>
                </div>
              </div>
              <div className="mp-header-actions">
                <button className="mp-head-icon" aria-label="اتصال صوتي" onClick={() => setUtilityMessage("بدء اتصال صوتي")}><Phone size={17} /></button>
                <button className="mp-head-icon" aria-label="اتصال فيديو" onClick={() => setUtilityMessage("بدء اتصال فيديو")}><Video size={18} /></button>
                <span className="mp-header-divider" />
                <div className="mp-utility-pop">
                  <button className="mp-head-icon" aria-label="خيارات المحادثة" onClick={() => setShowMore((value) => !value)}><MoreHorizontal size={20} /></button>
                  {showMore && <div className="mp-more-menu">
                    <button onClick={() => { setUtilityMessage("تم كتم إشعارات المحادثة"); setShowMore(false); }}><Volume2 size={14} /> كتم الإشعارات</button>
                    <button onClick={() => { setUtilityMessage("تم تثبيت المحادثة"); setShowMore(false); }}><Headphones size={14} /> تثبيت المحادثة</button>
                    <button onClick={() => { setUtilityMessage("إعدادات المحادثة"); setShowMore(false); }}><Settings2 size={14} /> إعدادات المحادثة</button>
                  </div>}
                </div>
              </div>
            </header>
            <div className="mp-message-area">
              <div className="mp-date-separator" dir="rtl"><span>اليوم، ١٧ أكتوبر</span></div>
              <div className="mp-message-stack">
                <article className="mp-message mp-text-message mp-incoming">
                  <p className="mp-message-copy">أهلًا! كيف كان يومك؟ مررت بمقهى صغير يذكّرني بحديثنا عن الأماكن الهادئة.</p>
                  <div className="mp-message-foot"><time>١٠:٤٢ ص</time></div>
                </article>
                <article className="mp-message mp-text-message mp-outgoing">
                  <p className="mp-message-copy">يا له من توقيت جميل. كان يومي طويلًا، لكنني أخيرًا أخذت وقتًا لنفسي.</p>
                  <div className="mp-message-foot"><time>١٠:٤٤ ص</time><span className="mp-checks"><CheckCheck size={13} /></span></div>
                </article>
                <VoiceBubble person={activePerson} duration="0:18" time="١٠:٤٦ ص" playing={playing === "incoming-voice"} onToggle={() => togglePlay("incoming-voice")} />
                <article className="mp-message mp-text-message mp-incoming">
                  <p className="mp-message-copy">صوت المكان كان أجمل من الصور. سأرسل لك العنوان إذا أحببت.</p>
                  <div className="mp-message-foot"><time>١٠:٤٧ ص</time></div>
                </article>
                <VoiceBubble outgoing person={activePerson} duration="0:12" time="١٠:٤٨ ص" playing={playing === "outgoing-voice"} onToggle={() => togglePlay("outgoing-voice")} />
                {messages.map((message, index) => (
                  <article className="mp-message mp-text-message mp-outgoing mp-user-added" key={`${index}-${message}`}>
                    <p className="mp-message-copy">{message}</p>
                    <div className="mp-message-foot"><time>الآن</time><span className="mp-checks"><Check size={13} /></span></div>
                  </article>
                ))}
                <div className="mp-typing"><div className="mp-typing-pill" aria-label="سارة تكتب"><i /><i /><i /></div><span className="mp-typing-label">{activePerson.name} تكتب الآن</span></div>
              </div>
              {utilityMessage && <div className="mp-toast" role="status">{utilityMessage}<button aria-label="إغلاق" onClick={() => setUtilityMessage("")} style={{ marginLeft: 10, color: "inherit", background: "transparent" }}><X size={12} /></button></div>}
            </div>
            <footer className="mp-compose-area">
              <form className="mp-composer" onSubmit={(event) => { event.preventDefault(); sendMessage(); }}>
                <button type="button" aria-label="اختيار رمز" onClick={() => setUtilityMessage("لوحة الرموز ستكون متاحة قريبًا")}><Smile size={18} /></button>
                <input value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="اكتب رسالة..." aria-label="اكتب رسالة" dir="rtl" />
                <button type="button" aria-label="رسالة صوتية" onClick={() => setUtilityMessage("اضغط مطولًا لتسجيل رسالة صوتية")}><Mic2 size={17} /></button>
                <button className="mp-send" type="submit" aria-label="إرسال الرسالة"><Send size={16} /></button>
              </form>
              <div className="mp-compose-foot">
                <div className="mp-utilities">
                  <button className={`mp-utility ${utilityMessage.startsWith("تم توسيع") ? "is-pressed" : ""}`} onClick={() => setUtilityMessage("تم توسيع مساحة الكتابة")}><ArrowRight size={12} /> Expand Text</button>
                  <button className={`mp-utility ${utilityMessage.startsWith("تم فحص") ? "is-pressed" : ""}`} onClick={() => setUtilityMessage("تم فحص النص — لا توجد أخطاء")}><Check size={12} /> Grammar Check</button>
                  <button className="mp-utility" onClick={() => setUtilityMessage("مساعد Mopoly جاهز لمساعدتك")}><Sparkles size={12} /> Chat GPT</button>
                </div>
                <span className="mp-compose-hint">اضغط Enter للإرسال</span>
              </div>
            </footer>
          </section>
        </main>
      </div>
    </div>
  );
}
