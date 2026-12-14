import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'wouter';
import {
  ArrowDownLeft, ArrowLeft, ArrowRight, AudioLines, CheckCheck, Check, ChevronDown,
  Compass, Headphones, LoaderCircle, MessageCircle, Mic, MicOff,
  MoreHorizontal, Phone, Plus, Search, Send, Settings, ShieldCheck, Smile,
  Sparkles, Users, Video, X,
} from 'lucide-react';
import type { DirectMessage, FriendRequest, UserProfile } from '@/lib/firebase';
import './messenger-screen.css';

export type MessengerContact = {
  profile: UserProfile;
  threadId: string;
  preview: string;
  updatedAt: number;
  unread: boolean;
};

export type MessengerRequestItem = {
  profile: UserProfile;
  request: FriendRequest;
};

export type MessengerMessage = DirectMessage & {
  read?: boolean;
  transcript?: string;
  similarity?: number;
  verified?: boolean;
};

type Props = {
  profile: UserProfile;
  contacts: MessengerContact[];
  selectedContact?: MessengerContact | null;
  messages: MessengerMessage[];
  requests: MessengerRequestItem[];
  mode: 'inbox' | 'direct' | 'room' | 'requests';
  isTyping?: boolean;
  isSearching?: boolean;
  roomTurn?: 'write' | 'read' | 'waiting';
  roomWallpaper?: number;
  draft: string;
  onDraftChange: (value: string) => void;
  onSelectThread: (threadId: string) => void;
  onSend: (event: FormEvent) => void;
  onAcceptRequest: (request: FriendRequest) => void;
  onDeclineRequest: (request: FriendRequest) => void;
  onStartRandom: () => void;
  onCancelSearch: () => void;
  onSkipPartner: () => void;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onVerifyRecording: () => void;
  recording: boolean;
  hasRecording: boolean;
  verifying: boolean;
  error?: string;
  onDismissError: () => void;
  onSignOut: () => void;
};

function Avatar({ profile, size = 'normal' }: { profile?: UserProfile | null; size?: 'small' | 'normal' | 'large' }) {
  const name = profile?.displayName || 'موپولي';
  return <span className={`messenger-avatar messenger-avatar-${size}`} aria-label={name}>
    {profile?.photoURL ? <img src={profile.photoURL} alt="" /> : name.slice(0, 1)}
    {profile?.online && <i className="messenger-online-dot" />}
  </span>;
}

function clock(value?: number) {
  if (!value) return '';
  return new Intl.DateTimeFormat('ar', { hour: '2-digit', minute: '2-digit' }).format(value);
}

export function MessengerScreen({
  profile, contacts, selectedContact, messages, requests, mode, isTyping = false, isSearching = false,
  roomTurn = 'waiting', roomWallpaper = 0, draft, onDraftChange, onSelectThread, onSend, onAcceptRequest, onDeclineRequest,
  onStartRandom, onCancelSearch, onSkipPartner, onStartRecording, onStopRecording, onVerifyRecording,
  recording, hasRecording, verifying, error, onDismissError, onSignOut,
}: Props) {
  const [conversationSearch, setConversationSearch] = useState('');
  const [composerExpanded, setComposerExpanded] = useState(false);
  const [utilityNotice, setUtilityNotice] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const visibleContacts = useMemo(
    () => contacts.filter(({ profile: person }) => `${person.displayName} ${person.username}`.toLowerCase().includes(conversationSearch.trim().toLowerCase().replace(/^@/, ''))),
    [contacts, conversationSearch],
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isTyping]);

  function submit(event: FormEvent) {
    onSend(event);
  }

  function showUtility(label: string) {
    setUtilityNotice(`${label} غير متاحة في هذه النسخة.`);
    window.setTimeout(() => setUtilityNotice(''), 2400);
  }

  const activePerson = selectedContact?.profile;
  const isActive = mode === 'direct' || mode === 'room' || mode === 'requests';
  const title = mode === 'requests' ? 'طلبات الصداقة' : 'المحادثات';

  return <main className={`messenger-app ${isActive ? 'messenger-has-active' : ''}`} dir="ltr">
    <aside className="messenger-rail" aria-label="التنقل الرئيسي">
      <Link className="messenger-brand" href="/app" aria-label="Mopoly"><span>م</span></Link>
      <nav className="messenger-rail-nav">
        <Link href="/app" className={`rail-link ${mode !== 'requests' ? 'rail-link-active' : ''}`} data-testid="link-chat"><MessageCircle size={19} /><small>Chat</small></Link>
        <Link href="/explore" className="rail-link" data-testid="link-video"><Video size={19} /><small>Video</small></Link>
        <Link href="/requests" className={`rail-link ${mode === 'requests' ? 'rail-link-active' : ''}`} data-testid="link-tasks"><Users size={19} /><small>Tasks</small>{requests.length > 0 && <i className="rail-badge">{requests.length}</i>}</Link>
      </nav>
      <div className="messenger-rail-bottom">
        <Link className="rail-profile" href="/settings" aria-label="إعدادات الحساب"><Avatar profile={profile} size="small" /></Link>
        <button className="rail-link rail-signout" onClick={onSignOut} aria-label="تسجيل الخروج" data-testid="button-messenger-sign-out"><ArrowDownLeft size={18} /></button>
      </div>
    </aside>

    <aside className="conversation-sidebar" dir="rtl">
      <div className="conversation-sidebar-header">
        <div><span className="conversation-eyebrow">MOPOLY</span><h1>{title}</h1></div>
        <Link href="/explore" className="new-chat-button" aria-label="أضف صديقاً" data-testid="link-add-friend"><Plus size={19} /></Link>
      </div>
      <label className="conversation-search"><Search size={16} /><input value={conversationSearch} onChange={(event) => setConversationSearch(event.target.value)} placeholder="ابحث في المحادثات" aria-label="ابحث في المحادثات" data-testid="input-conversation-search" /></label>
      <Link href="/requests" className={`request-shortcut ${requests.length ? 'request-shortcut-pending' : ''}`} data-testid="link-friend-requests">
        <span className="request-shortcut-icon"><Users size={17} /></span><span><strong>طلبات الصداقة</strong><small>{requests.length ? `${requests.length} طلب جديد` : 'اعثر على أصدقاء جدد'}</small></span>
        {requests.length > 0 ? <i>{requests.length}</i> : <ChevronDown size={16} />}
      </Link>
      <div className="conversation-list-heading"><span>الرسائل</span><span>{contacts.length}</span></div>
      <div className="conversation-list">
        {visibleContacts.map((contact) => <button
          className={`conversation-row ${selectedContact?.threadId === contact.threadId ? 'conversation-row-selected' : ''}`}
          key={contact.threadId}
          onClick={() => onSelectThread(contact.threadId)}
          data-testid={`button-open-thread-${contact.profile.uid}`}
        >
          <Avatar profile={contact.profile} />
          <span className="conversation-row-copy"><strong>{contact.profile.displayName}</strong><small>{contact.preview || `@${contact.profile.username}`}</small></span>
          <span className="conversation-row-meta"><time>{clock(contact.updatedAt)}</time>{contact.unread && <i className="unread-count">1</i>}</span>
        </button>)}
        {visibleContacts.length === 0 && <div className="conversation-empty"><MessageCircle size={22} /><strong>{contacts.length ? 'لا توجد نتائج' : 'لا توجد محادثات بعد'}</strong><span>{contacts.length ? 'جرّب اسماً آخر.' : 'أضف صديقاً لتبدأ محادثة محفوظة.'}</span></div>}
      </div>
      <Link href="/explore" className="sidebar-find-people"><Compass size={16} /> ابحث عن أشخاص</Link>
    </aside>

    <section className="messenger-main" data-wallpaper={roomWallpaper} dir="rtl">
      {mode === 'requests' ? <div className="requests-view">
        <header className="messenger-chat-header"><Link href="/app" className="mobile-back" aria-label="قائمة المحادثات"><ArrowRight size={19} /></Link><div className="messenger-header-person"><span className="header-avatar-icon"><Users size={18} /></span><div><strong>طلبات الصداقة</strong><small>{requests.length} طلب بانتظارك</small></div></div></header>
        <div className="requests-content">
          <span className="requests-overline">اتصالات جديدة</span><h2>من تريد أن تضيف؟</h2><p>عند قبول الطلب ستظهر محادثة دائمة بينكما.</p>
          {requests.length ? requests.map(({ profile: sender, request }) => <article className="friend-request-card" key={sender.uid} data-testid={`friend-request-${sender.uid}`}>
            <Avatar profile={sender} /><div className="friend-request-copy"><strong>{sender.displayName}</strong><span dir="ltr">@{sender.username}</span><small>أرسل طلب صداقة · {clock(request.createdAt)}</small></div>
            <button className="request-accept" onClick={() => onAcceptRequest(request)} data-testid={`button-accept-friend-${sender.uid}`}>قبول</button>
            <button className="request-decline" onClick={() => onDeclineRequest(request)} aria-label={`رفض طلب ${sender.displayName}`} data-testid={`button-decline-friend-${sender.uid}`}><X size={17} /></button>
          </article>) : <div className="requests-empty"><Users size={25} /><strong>لا توجد طلبات جديدة</strong><span>ابحث عن شخص تعرفه وأرسل له طلب صداقة.</span><Link href="/explore">اكتشف الأشخاص <ArrowLeft size={15} /></Link></div>}
        </div>
      </div> : selectedContact ? <>
        <header className="messenger-chat-header">
          <Link href="/app" className="mobile-back" aria-label="قائمة المحادثات"><ArrowRight size={19} /></Link>
          <div className="messenger-header-person"><Avatar profile={activePerson} /><div><strong>{activePerson?.displayName || 'رفيق جديد'}</strong><small><i className={activePerson?.online ? 'header-status-online' : 'header-status-offline'} />{activePerson?.online ? 'متصل الآن' : 'غير متصل'}</small></div></div>
          <div className="messenger-header-actions">{mode === 'room' ? <button onClick={onSkipPartner} aria-label="تخطى هذا الرفيق" title="ابحث عن شخص آخر" data-testid="button-skip-partner"><ArrowLeft size={17} /></button> : <button aria-label="مكالمة صوتية" title="الصوت الدائم غير مفعّل حالياً"><Phone size={17} /></button>}<button aria-label="خيارات المحادثة"><MoreHorizontal size={19} /></button></div>
        </header>
        {mode === 'room' && <div className="room-round-banner"><span className="room-round-indicator" /> جولة صوتية <span>·</span> اكتب رسالة، ثم اقرأها بصوتك</div>}
        <div className="conversation-day-divider"><span>اليوم</span></div>
        <div className="messenger-messages" aria-live="polite" data-testid="list-chat-messages">
          {messages.length === 0 && <div className="chat-first-message"><span className="first-message-icon"><Sparkles size={19} /></span><strong>ابدأ المحادثة</strong><span>{mode === 'room' ? 'اكتب جملة قصيرة لتبدأ جولة القراءة.' : 'أرسل أول رسالة إلى صديقك.'}</span></div>}
          {messages.map((message) => {
            const own = message.senderUid === profile.uid;
            return <article className={`chat-message-row ${own ? 'chat-message-own' : 'chat-message-other'}`} key={message.id} data-testid={`message-${message.id}`}>
              {!own && <Avatar profile={activePerson} size="small" />}
              <div className="chat-message-content">
                <div className={`chat-bubble ${own ? 'chat-bubble-own' : 'chat-bubble-other'}`}><p>{message.text}</p></div>
                {message.transcript && <div className={`chat-voice-proof ${message.verified ? 'chat-voice-proof-success' : ''}`}><span><AudioLines size={14} /> قراءة صوتية</span><strong>«{message.transcript}»</strong><small>{Math.round((message.similarity || 0) * 100)}٪ تطابق{message.verified ? ' · تم التحقق' : ''}</small></div>}
                <div className={`chat-message-meta ${own ? 'chat-message-meta-own' : ''}`}><time>{clock(message.createdAt)}</time>{own && (message.read ? <CheckCheck size={13} className="read-check" /> : <Check size={13} />)}</div>
              </div>
              {own && <Avatar profile={profile} size="small" />}
            </article>;
          })}
          {isTyping && <div className="chat-typing-row"><Avatar profile={activePerson} size="small" /><div className="chat-typing-bubble"><i /><i /><i /></div><span>{activePerson?.displayName || 'رفيقك'} يكتب الآن</span></div>}
          <div ref={messagesEndRef} />
        </div>
        {error && <div className="messenger-error" role="alert"><span>{error}</span><button onClick={onDismissError} aria-label="إغلاق التنبيه"><X size={15} /></button></div>}
        <div className="messenger-composer-area">
          {mode === 'room' && roomTurn === 'read' ? <div className="room-read-controls">
            <div className="room-read-copy"><span><Headphones size={15} /> دورك في القراءة</span><strong>اقرأ رسالة صديقك بصوت واضح</strong><small>سنقارن التسجيل بالنص قبل تبديل الأدوار.</small></div>
            {!recording && !hasRecording && <button className="record-action" onClick={onStartRecording} data-testid="button-record"><Mic size={17} /> ابدأ التسجيل</button>}
            {recording && <button className="record-action record-action-live" onClick={onStopRecording} data-testid="button-stop-record"><MicOff size={17} /> إيقاف التسجيل</button>}
            {hasRecording && <button className="record-action record-action-verify" onClick={onVerifyRecording} disabled={verifying} data-testid="button-verify-voice">{verifying ? <LoaderCircle size={16} className="messenger-spin" /> : <ShieldCheck size={16} />}{verifying ? 'جارٍ التحقق' : 'تحقق من القراءة'}</button>}
          </div> : mode === 'room' && roomTurn === 'waiting' ? <div className="room-waiting"><LoaderCircle size={18} className="messenger-spin" /><span>بانتظار دور صديقك في الكتابة أو القراءة</span></div> : <>
            <form className={`messenger-composer ${composerExpanded ? 'messenger-composer-expanded' : ''}`} onSubmit={submit}>
              <button type="button" className="composer-icon-button" onClick={() => { setEmojiOpen((value) => !value); composerRef.current?.focus(); }} aria-label="رمز تعبيري"><Smile size={18} /></button>
              <textarea ref={composerRef} value={draft} onChange={(event) => onDraftChange(event.target.value)} placeholder={mode === 'room' ? 'اكتب رسالة ليقرأها صديقك بصوته...' : 'اكتب رسالة...'} rows={composerExpanded ? 3 : 1} maxLength={280} aria-label="اكتب رسالة" data-testid="input-chat-message" />
              <button type="submit" className="composer-send-button" disabled={!draft.trim()} aria-label="إرسال الرسالة" data-testid="button-send-chat-message"><Send size={17} /></button>
            </form>
            {emojiOpen && <div className="emoji-hint">يمكنك كتابة النص الذي تريد إرساله مباشرةً.</div>}
            <div className="composer-tools">
              <button onClick={() => setComposerExpanded((expanded) => !expanded)} data-testid="button-expand-text"><ArrowLeft size={13} /> {composerExpanded ? 'تصغير النص' : 'Expand Text'}</button>
              <button onClick={() => showUtility('Grammar Check')} data-testid="button-grammar-check">Grammar Check</button>
              <button onClick={() => showUtility('Chat GPT')} data-testid="button-chat-gpt">Chat GPT</button>
              {utilityNotice && <span role="status">{utilityNotice}</span>}
            </div>
          </>}
        </div>
      </> : <div className="messenger-empty-state">
        <div className="empty-orbit"><span /><MessageCircle size={26} /></div>
        <span className="empty-state-kicker">MOPOLY · MESSAGES</span><h2>محادثاتك تبدأ من هنا</h2><p>اختر صديقاً من القائمة، أو تعرّف على شخص جديد في جولة عشوائية.</p>
        <div className="empty-state-actions"><Link href="/explore" className="empty-primary"><Search size={16} /> ابحث عن صديق</Link><button className="empty-secondary" onClick={onStartRandom}><Compass size={16} /> ابدأ بحثاً عشوائياً</button></div>
      </div>}
    </section>

    {isSearching && <div className="random-search-overlay" role="status" aria-live="polite">
      <div className="random-search-card"><button className="random-search-close" onClick={onCancelSearch} aria-label="إلغاء البحث"><X size={18} /></button><div className="random-search-orbit"><span /><span /><span /><Users size={24} /></div><span className="random-search-kicker">MOPOLY · VIDEO</span><h2>نبحث لك عن رفيق</h2><p>نوصلك بشخص يبحث عن محادثة الآن.</p><div className="random-search-progress"><i /><span>جارٍ البحث عن شخص...</span></div><button className="random-search-cancel" onClick={onCancelSearch}>إلغاء البحث</button></div>
    </div>}
  </main>;
}
