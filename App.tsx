import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Route, Switch, Router as WouterRouter, Link, useLocation, useRoute } from 'wouter';
import { getHealthCheckQueryKey, setAuthTokenGetter, useHealthCheck, useVerifyVoice } from '@workspace/api-client-react';
import { onValue, ref } from 'firebase/database';
import type { User } from 'firebase/auth';
import { ArrowLeft, ArrowRight, AudioLines, Check, ChevronLeft, CircleHelp, Compass, Headphones, LoaderCircle, LogOut, Mic, MicOff, Plus, Search, Settings, ShieldCheck, Sparkles, Users, Volume2, X } from 'lucide-react';
import { SiApple } from 'react-icons/si';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import landscape from './assets/mopoly-landscape.png';
import { acceptInvite, acceptFriendRequest, authenticate, ensureProfile, findRandomMatch, firebaseReady, getProfile, leaveRoom, listenAuth, listenValue, logout, sendFriendInvite, sendFriendRequest, sendMessage, setProfile, subscribeFriendRequests, subscribeFriendships, subscribeOutgoingFriendRequests, subscribeMessages, subscribeRoom, subscribeRoomTyping, setRoomTyping, verifyMessage, auth, type ChatMessage, type FriendLink, type FriendRequest, type MatchInvite, type UserProfile } from './lib/firebase';
import { db } from './lib/firebase';
import { MessengerPage } from '@/pages/messenger';
import { MessengerScreen, type MessengerContact, type MessengerMessage } from '@/components/messenger-screen';

const queryClient = new QueryClient();
const avatarColors = ['#d99173', '#779a85', '#d5a949', '#8797a0'];
function Avatar({ name, online = false, size = 'md' }: { name: string; online?: boolean; size?: 'sm' | 'md' | 'lg' }) {
  return <span className={`avatar avatar-${size}`} style={{ backgroundColor: avatarColors[(name?.charCodeAt(0) || 0) % avatarColors.length] }} aria-label={name}>
    {name?.slice(0, 1) || '؟'}{online && <i className="online-dot" />}
  </span>;
}
function Brand({ light = false }: { light?: boolean }) {
  return <Link href="/" className={`brand ${light ? 'brand-light' : ''}`} aria-label="موپولي، الصفحة الرئيسية"><span className="brand-mark">م</span><span className="wordmark">mopoly</span></Link>;
}
function Notice({ children, onClose }: { children: string; onClose: () => void }) {
  return <div className="notice" role="alert"><span>{children}</span><button aria-label="إغلاق التنبيه" onClick={onClose}><X size={17} /></button></div>;
}
function useProfileSession() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfileState] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => listenAuth(async (current) => {
    setUser(current);
    if (!current) { setProfileState(null); setLoading(false); return; }
    setLoading(true);
    try { await ensureProfile(current); setProfileState(await getProfile(current.uid)); }
    catch (error) { console.error(error); setProfileState(null); }
    finally { setLoading(false); }
  }), []);
  return { user, profile, setProfileState, loading };
}
function AppContent() {
  const session = useProfileSession();
  setAuthTokenGetter(() => auth ? auth.currentUser?.getIdToken() ?? null : null);
  useHealthCheck({ query: { queryKey: getHealthCheckQueryKey(), retry: false } });
  return <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
    <ErrorBoundary><Switch>
      <Route path="/"><Welcome {...session} /></Route>
      <Route path="/app"><MessengerPage {...session} /></Route>
      <Route path="/chat/:threadId"><MessengerPage {...session} /></Route>
      <Route path="/requests"><MessengerPage {...session} /></Route>
      <Route path="/explore"><Home {...session} /></Route>
      <Route path="/room/:roomId"><Room {...session} /></Route>
      <Route path="/settings"><SettingsPage {...session} /></Route>
      <Route component={NotFound} />
    </Switch></ErrorBoundary>
  </WouterRouter>;
}
function App() {
  return <QueryClientProvider client={queryClient}><TooltipProvider><AppContent /><Toaster /></TooltipProvider></QueryClientProvider>;
}

function Welcome({ user, profile, loading }: ReturnType<typeof useProfileSession>) {
  const [, setLocation] = useLocation();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [emailOpen, setEmailOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  useEffect(() => { if (user && profile) setLocation('/app'); }, [user, profile, setLocation]);
  async function login(provider: 'google' | 'apple' | 'email') {
    setBusy(provider); setError('');
    try {
      const credential = await authenticate(provider, email, password, mode === 'register');
      if (mode === 'register' && provider === 'email' && credential.user) {
        const { updateProfile } = await import('firebase/auth');
        await updateProfile(credential.user, { displayName: email.split('@')[0] });
      }
    } catch (e: any) {
      const code = e?.code || '';
      setError(code.includes('operation-not-allowed') ? 'طريقة الدخول هذه غير مفعّلة بعد في إعدادات Firebase.' :
        code.includes('popup-closed') ? 'أُغلقت نافذة تسجيل الدخول قبل اكتمالها.' :
        code.includes('invalid-credential') || code.includes('wrong-password') ? 'البريد أو كلمة المرور غير صحيحة.' :
        code.includes('email-already-in-use') ? 'هذا البريد مسجل مسبقاً. جرّب تسجيل الدخول.' :
        code.includes('weak-password') ? 'اختر كلمة مرور من ٦ أحرف على الأقل.' : e?.message || 'تعذر تسجيل الدخول الآن.');
    } finally { setBusy(''); }
  }
  return <main className="welcome" dir="rtl">
    <div className="welcome-landscape" style={{ backgroundImage: `url(${landscape})` }} aria-hidden="true" />
    <div className="welcome-tint" />
    <header className="welcome-nav"><Brand light /><span className="welcome-nav-note">مكان صغير، حكايات كثيرة</span></header>
    <section className="welcome-content fade-up">
      <div className="welcome-copy">
        <div className="eyebrow"><span className="eyebrow-dot" /> تعارف بصوتك، لا بصورتك</div>
        <h1>كلمة منك،<br /><em>وصوتٌ من صديق.</em></h1>
        <p>في موپولي، كل رسالة لعبة صغيرة. اكتب لصديقك جملة، وهو يقرأها بصوته. بعدها يأتي دورك.</p>
        <div className="welcome-stats"><span><Users size={16} /> أشخاص من كل مكان</span><span><ShieldCheck size={16} /> لا نحفظ تسجيلك في موپولي</span></div>
      </div>
      <div className="auth-card">
        <div className="auth-card-heading"><span className="auth-sun">✳</span><div><h2>أهلاً بك في موپولي</h2><p>قريباً ستجد من يشاركك الحكاية</p></div></div>
        {!firebaseReady && <div className="config-note">أضف إعدادات Firebase للمشروع لبدء تسجيل الدخول.</div>}
        {!!error && <Notice onClose={() => setError('')}>{error}</Notice>}
        <button className="provider-button" onClick={() => login('google')} disabled={!!busy || !firebaseReady} data-testid="button-google"><span className="provider-g">G</span><span>المتابعة باستخدام Google</span>{busy === 'google' && <LoaderCircle className="spin" size={17} />}</button>
        <button className="provider-button" onClick={() => login('apple')} disabled={!!busy || !firebaseReady} data-testid="button-apple"><SiApple size={17} /><span>المتابعة باستخدام Apple</span>{busy === 'apple' && <LoaderCircle className="spin" size={17} />}</button>
        <div className="auth-divider"><span>أو بالبريد الإلكتروني</span></div>
        {!emailOpen ? <button className="email-trigger" onClick={() => setEmailOpen(true)} data-testid="button-email-open">المتابعة بالبريد الإلكتروني <ChevronLeft size={17} /></button> :
          <form className="email-form" onSubmit={(event) => { event.preventDefault(); login('email'); }}>
            <div className="auth-tabs"><button type="button" className={mode === 'login' ? 'selected' : ''} onClick={() => setMode('login')}>دخول</button><button type="button" className={mode === 'register' ? 'selected' : ''} onClick={() => setMode('register')}>حساب جديد</button></div>
            <label>البريد الإلكتروني<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="name@example.com" data-testid="input-email" /></label>
            <label>كلمة المرور<input type="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required placeholder="٦ أحرف على الأقل" data-testid="input-password" /></label>
            <button className="button-primary auth-submit" type="submit" disabled={!!busy || !firebaseReady}>{busy === 'email' ? <LoaderCircle className="spin" size={18} /> : mode === 'register' ? 'إنشاء الحساب' : 'تسجيل الدخول'}<ArrowLeft size={17} /></button>
          </form>}
        <p className="legal-note">بالمتابعة، أنت توافق على أن تكون لطيفاً مع الآخرين.</p>
      </div>
    </section>
    <footer className="welcome-footer"><span>محادثة على مهل، وصوت على طبيعته.</span><span>صُنع للمسافات التي تقصر بالكلام</span></footer>
  </main>;
}

function AppShell({ profile, children }: { profile: UserProfile; children: ReactNode }) {
  return <div className="app-shell" dir="rtl">
    <header className="app-header"><Brand /><nav className="top-links"><Link href="/app" className="top-link"><AudioLines size={16} /> محادثاتي</Link><Link href="/explore" className="top-link active"><Compass size={16} /> اكتشف</Link><Link href="/requests" className="top-link"><Users size={16} /> الطلبات</Link><Link href="/settings" className="top-link"><Settings size={16} /> حسابي</Link></nav>
      <Link href="/settings" className="header-profile"><Avatar name={profile.displayName} online /><span>{profile.displayName}</span><ChevronLeft size={15} /></Link>
    </header>{children}
    <footer className="app-footer"><span>موپولي <span className="footer-dot">•</span> مساحة آمنة للكلام الجميل</span><Link href="/settings">الملف الشخصي <ArrowLeft size={13} /></Link></footer>
  </div>;
}
function Home({ user, profile, loading }: ReturnType<typeof useProfileSession>) {
  const [, setLocation] = useLocation();
  const [people, setPeople] = useState<UserProfile[]>([]);
  const [friendships, setFriendships] = useState<Record<string, FriendLink>>({});
  const [friendRequests, setFriendRequests] = useState<Record<string, FriendRequest>>({});
  const [outgoingRequests, setOutgoingRequests] = useState<Record<string, FriendRequest>>({});
  const [search, setSearch] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [invites, setInvites] = useState<Record<string, MatchInvite>>({});
  const [showInvites, setShowInvites] = useState(false);
  const [queueing, setQueueing] = useState(false);
  useEffect(() => { if (!loading && !user) setLocation('/'); }, [loading, user, setLocation]);
  useEffect(() => {
    if (!profile) return;
    return listenValue<Record<string, UserProfile>>('profiles', (data) => setPeople(Object.values(data || {})));
  }, [profile]);
  useEffect(() => {
    if (!profile || !db) return;
    return onValue(ref(db, `invites/${profile.uid}`), (snap) => setInvites(snap.val() || {}));
  }, [profile]);
  useEffect(() => {
    if (!profile) return;
    const stopFriends = subscribeFriendships(profile.uid, setFriendships);
    const stopIncoming = subscribeFriendRequests(profile.uid, setFriendRequests);
    const stopOutgoing = subscribeOutgoingFriendRequests(profile.uid, setOutgoingRequests);
    return () => { stopFriends(); stopIncoming(); stopOutgoing(); };
  }, [profile]);
  const filtered = useMemo(() => people.filter((person) => person.uid !== profile?.uid && `${person.username} ${person.displayName}`.toLowerCase().includes(search.trim().toLowerCase().replace(/^@/, ''))), [people, search, profile]);
  if (loading || !profile) return <div className="page-loading" dir="rtl"><div className="loading-mark">م</div><span>نجهّز مكانك...</span></div>;
  async function invite(person: UserProfile) {
    setBusy(person.uid); setError('');
    try { await sendFriendInvite(profile!, person); setError(`أرسلنا دعوة إلى ${person.displayName}.`); }
    catch (e: any) { setError(e?.message || 'تعذر إرسال الدعوة.'); }
    finally { setBusy(''); }
  }
  async function randomMatch() {
    setQueueing(true); setError('');
    setLocation('/app?searching=1');
    window.setTimeout(() => setQueueing(false), 500);
  }
  async function addFriend(person: UserProfile) {
    setBusy(person.uid); setError('');
    try {
      const existing = friendships[person.uid];
      if (existing) {
        setLocation(`/chat/${existing.threadId}`);
      } else if (friendRequests[person.uid]) {
        const threadId = await acceptFriendRequest(friendRequests[person.uid], profile!);
        setLocation(`/chat/${threadId}`);
      } else if (outgoingRequests[person.uid]) {
        setError(`طلب الصداقة إلى ${person.displayName} بانتظار القبول.`);
      } else {
        await sendFriendRequest(profile!, person);
        setError(`أرسلنا طلب صداقة إلى ${person.displayName}.`);
      }
    } catch (e: any) { setError(e?.message || 'تعذر تحديث طلب الصداقة.'); }
    finally { setBusy(''); }
  }
  async function accept(id: string, inviteItem: MatchInvite) {
    try { const room = await acceptInvite(id, inviteItem, profile!); setLocation(`/room/${room}`); }
    catch (e: any) { setError(e?.message || 'تعذر فتح الغرفة.'); }
  }
  return <AppShell profile={profile}><main className="home-page">
    <section className="home-welcome fade-up"><div><span className="welcome-kicker">مساحتك اليوم</span><h1>يا هلا، {profile.displayName}<span className="title-period">.</span></h1><p>اختر شخصاً تعرفه، أو اترك الصدفة تختار لك.</p></div><div className="online-card"><span className="online-pip" /><div><strong>أنت متصل الآن</strong><small>جاهز لجولة صوتية؟</small></div><span className="status-sun">✳</span></div></section>
    {!!error && <Notice onClose={() => setError('')}>{error}</Notice>}
    <section className="match-card fade-up-delay">
      <div className="match-art"><div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="match-bubble bubble-a"><AudioLines size={20} /></div><div className="match-bubble bubble-b"><span>م</span></div><div className="match-star">✳</div><div className="match-caption">صوتٌ جديد<br />وحكايةٌ جديدة</div></div>
      <div className="match-copy"><span className="eyebrow dark-eyebrow"><Sparkles size={15} /> جولة عشوائية</span><h2>من سيكون<br />صوتك التالي؟</h2><p>نوصلك بشخص متصل الآن. اكتب جملة، واستمع لها بصوته.</p><button className="button-primary" onClick={randomMatch} disabled={queueing} data-testid="button-random-match">{queueing ? <><LoaderCircle className="spin" size={18} /> نبحث عن رفيق...</> : <>ابحث عن رفيق <ArrowLeft size={17} /></>}</button><span className="tiny-note"><ShieldCheck size={14} /> بلا صور، بلا ضغط — فقط صوتك</span></div>
    </section>
    <section className="people-section">
       <div className="section-heading"><div><span className="welcome-kicker">الناس هنا</span><h2>ابدأ مع شخص تعرفه</h2></div><div className="section-heading-actions"><button className="add-person-button" onClick={() => searchInput.current?.focus()} aria-label="أضف صديقاً بالبحث عن اسمه" data-testid="button-add-friend"><Plus size={16} /> أضف صديقاً</button><Link href="/requests" className="add-person-button" data-testid="link-friend-requests-explore"><Users size={15} /> الطلبات{Object.keys(friendRequests).length > 0 ? ` (${Object.keys(friendRequests).length})` : ''}</Link><span className="people-count">{filtered.length} حساب</span></div></div>
       <div className="search-box"><Search size={18} /><input ref={searchInput} type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث بالاسم أو اسم المستخدم" aria-label="البحث عن أشخاص" data-testid="input-people-search" /><kbd dir="ltr">@</kbd></div>
      <div className="people-list">{filtered.length ? filtered.map((person, index) => {
        const friend = friendships[person.uid];
        const incomingRequest = friendRequests[person.uid];
        const outgoingRequest = outgoingRequests[person.uid];
        return <article className="person-row" key={person.uid} style={{ animationDelay: `${index * 45}ms` }} data-testid={`person-${person.uid}`}>
          <Avatar name={person.displayName} online={person.online} />
          <div className="person-info"><strong>{person.displayName}</strong><span dir="ltr">@{person.username}</span></div>
          <span className={`person-online ${person.online ? '' : 'person-offline'}`}>{person.online ? 'متصل' : 'غير متصل'}</span>
          <button className="invite-button" onClick={() => void addFriend(person)} disabled={!!busy} data-testid={`button-friend-${person.uid}`}>
            {busy === person.uid ? <LoaderCircle className="spin" size={16} /> : friend ? <>محادثة <ArrowLeft size={15} /></> : incomingRequest ? <>قبول الصداقة <Check size={15} /></> : outgoingRequest ? 'بانتظار القبول' : <>طلب صداقة <Plus size={14} /></>}
          </button>
          <button className="play-invite-button" onClick={() => void invite(person)} disabled={!person.online || !!busy} aria-label={`اطلب اللعب مع ${person.displayName}`} title={person.online ? 'اطلب اللعب' : 'المستخدم غير متصل'} data-testid={`button-invite-${person.uid}`}>{busy === person.uid ? <LoaderCircle className="spin" size={15} /> : <AudioLines size={15} />}</button>
        </article>;
      }) :
        <div className="empty-people"><div className="empty-symbol"><Users size={23} /></div><strong>{search ? 'لم نعثر على حساب بهذا الاسم' : 'لا توجد حسابات أخرى بعد'}</strong><span>{search ? 'تأكد من كتابة الاسم أو اسم المستخدم كما يظهر في الملف الشخصي.' : 'شارك اسم مستخدمك مع صديق لتبدأوا.'}</span></div>}</div>
    </section>
    <div className="invite-floating-wrap"><button className="invite-inbox" onClick={() => setShowInvites(!showInvites)} data-testid="button-invites"><AudioLines size={17} /> الدعوات <span>{Object.keys(invites).length}</span></button>
      {showInvites && <div className="invite-popover"><div className="popover-heading"><strong>دعوات اللعب</strong><button onClick={() => setShowInvites(false)} aria-label="إغلاق"><X size={16} /></button></div>{Object.keys(invites).length ? Object.entries(invites).map(([id, item]) => <div className="invite-item" key={id}><div className="invite-icon"><Headphones size={17} /></div><div><strong>{item.kind === 'random' ? 'رفيق عشوائي' : 'دعوة صديق'}</strong><span>يريد بدء جولة صوتية معك</span></div><button className="accept-button" onClick={() => accept(id, item)} aria-label="قبول الدعوة"><ArrowLeft size={17} /></button></div>) : <div className="invite-empty">لا توجد دعوات جديدة الآن.</div>}</div>}</div>
  </main></AppShell>;
}

function Room({ user, profile, loading }: ReturnType<typeof useProfileSession>) {
  const [, params] = useRoute('/room/:roomId');
  const [, setLocation] = useLocation();
  const roomId = params?.roomId || '';
  const [roomData, setRoomData] = useState<any>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [recording, setRecording] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [error, setError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [roomTyping, setRoomTypingState] = useState<Record<string, number>>({});
  const [clockNow, setClockNow] = useState(Date.now());
  const verify = useVerifyVoice();
  useEffect(() => { if (!loading && !user) setLocation('/'); }, [loading, user, setLocation]);
  useEffect(() => {
    if (!roomId) return;
    const stopRoom = subscribeRoom(roomId, setRoomData);
    const stopMessages = subscribeMessages(roomId, setMessages);
    const stopTyping = subscribeRoomTyping(roomId, setRoomTypingState);
    return () => { stopRoom(); stopMessages(); stopTyping(); };
  }, [roomId]);
  const members = Object.values(roomData?.participants || {}) as any[];
  const partner = members.find((member) => member.uid !== user?.uid);
  const roomReady = members.length > 1;
  const lastMessage = messages[messages.length - 1];
  const myTurnToWrite = roomReady && (!lastMessage ? roomData?.firstWriter === user?.uid : lastMessage.senderUid !== user?.uid && !!lastMessage.verifiedBy);
  const myTurnToRead = roomReady && !!lastMessage && lastMessage.senderUid !== user?.uid && !lastMessage.verifiedBy;
  useEffect(() => { if (roomData && (!roomData.participants?.[user?.uid || ''])) setLocation('/app'); }, [roomData, user, setLocation]);
  useEffect(() => {
    if (!roomId || !profile) return;
    void setRoomTyping(roomId, profile.uid, !!draft.trim()).catch(() => undefined);
    if (!draft.trim()) return;
    const timer = window.setTimeout(() => { void setRoomTyping(roomId, profile.uid, false).catch(() => undefined); }, 2200);
    return () => window.clearTimeout(timer);
  }, [roomId, profile, draft]);
  useEffect(() => {
    if (!roomId || !profile) return;
    return () => { void setRoomTyping(roomId, profile.uid, false).catch(() => undefined); };
  }, [roomId, profile]);
  useEffect(() => {
    const timer = window.setInterval(() => setClockNow(Date.now()), 1200);
    return () => window.clearInterval(timer);
  }, []);
  async function postMessage(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim() || !profile) return;
    try { await sendMessage(roomId, profile.uid, draft); setDraft(''); }
    catch (e: any) { setError(e?.message || 'تعذر إرسال الرسالة.'); }
  }
  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia) { setError('متصفحك لا يدعم التسجيل الصوتي. جرّب متصفحاً أحدث.'); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: BlobPart[] = [];
      const recorder = new MediaRecorder(stream);
      setRecording(true); setAudioBlob(null);
      recorder.ondataavailable = (event) => { if (event.data.size) chunks.push(event.data); };
      recorder.onstop = () => { setAudioBlob(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' })); stream.getTracks().forEach((track) => track.stop()); setRecording(false); };
      recorder.start();
      window.setTimeout(() => { if (recorder.state === 'recording') recorder.stop(); }, 60000);
      (window as any).__mopolyRecorder = recorder;
    } catch (e: any) { setError(e?.name === 'NotAllowedError' ? 'اسمح باستخدام الميكروفون من إعدادات المتصفح حتى نسمع قراءتك.' : 'تعذر تشغيل الميكروفون. تحقق من توصيله ثم حاول مجدداً.'); }
  }
  function stopRecording() { const recorder = (window as any).__mopolyRecorder as MediaRecorder | undefined; if (recorder?.state === 'recording') recorder.stop(); }
  async function submitRecording() {
    if (!audioBlob || !lastMessage || !profile) return;
    setVerifying(true); setError('');
    try {
      const file = new File([audioBlob], 'mopoly-voice.webm', { type: audioBlob.type || 'audio/webm' });
      const result = await verify.mutateAsync({ data: { audio: file, expectedText: lastMessage.text } });
      await verifyMessage(roomId, lastMessage.id, profile.uid, { transcript: result.transcript, similarity: result.similarity, matched: result.matched });
      setAudioBlob(null);
    } catch (e: any) { setError(e?.message || 'لم نتمكن من التحقق من الصوت. حاول التسجيل مرة أخرى.'); }
    finally { setVerifying(false); }
  }
  async function skipPartner() {
    if (profile) {
      await leaveRoom(roomId, profile.uid);
      setLocation('/app?searching=1');
    } else setLocation('/app');
  }
  if (loading || !profile || !roomData) return <div className="page-loading" dir="rtl"><div className="loading-mark">م</div><span>نفتح مكان الحكاية...</span></div>;
  const roomPerson: UserProfile = partner ? {
    uid: partner.uid, username: partner.username, usernameLower: partner.username.toLowerCase(),
    displayName: partner.displayName, online: true, lastSeenAt: partner.joinedAt,
  } : { uid: 'waiting', username: 'friend', usernameLower: 'friend', displayName: 'رفيق عشوائي', online: false, lastSeenAt: 0 };
  const roomContact: MessengerContact = { profile: roomPerson, threadId: roomId, preview: 'جولة صوتية', updatedAt: Date.now(), unread: false };
  const displayMessages: MessengerMessage[] = messages.map((message) => {
    const reading = message.readings ? Object.values(message.readings)[0] : undefined;
    return {
      ...message,
      read: !!message.verifiedBy,
      transcript: reading?.transcript,
      similarity: reading?.similarity,
      verified: !!message.verifiedBy,
    };
  });
  const partnerTyping = !!partner && !!roomTyping[partner.uid] && clockNow - roomTyping[partner.uid] < 4500;
  return <MessengerScreen
    profile={profile}
    contacts={[]}
    selectedContact={roomContact}
    messages={displayMessages}
    requests={[]}
    mode="room"
    roomWallpaper={roomData?.wallpaper || 0}
    isTyping={partnerTyping}
    roomTurn={myTurnToWrite ? 'write' : myTurnToRead ? 'read' : 'waiting'}
    draft={draft}
    onDraftChange={setDraft}
    onSelectThread={() => setLocation('/app')}
    onSend={postMessage}
    onAcceptRequest={() => undefined}
    onDeclineRequest={() => undefined}
    onStartRandom={() => setLocation('/app?searching=1')}
    onCancelSearch={() => setLocation('/app')}
    onSkipPartner={() => void skipPartner()}
    onStartRecording={() => void startRecording()}
    onStopRecording={stopRecording}
    onVerifyRecording={() => void submitRecording()}
    recording={recording}
    hasRecording={!!audioBlob}
    verifying={verifying}
    error={error}
    onDismissError={() => setError('')}
    onSignOut={() => { void logout().then(() => setLocation('/')); }}
  />;
}

function SettingsPage({ user, profile, setProfileState, loading }: ReturnType<typeof useProfileSession>) {
  const [, setLocation] = useLocation();
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [username, setUsername] = useState(profile?.username || '');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (!loading && !user) setLocation('/'); }, [loading, user, setLocation]);
  useEffect(() => { if (profile) { setDisplayName(profile.displayName); setUsername(profile.username); } }, [profile]);
  if (loading || !profile) return <div className="page-loading" dir="rtl"><div className="loading-mark">م</div><span>نحمّل ملفك الشخصي...</span></div>;
  async function save(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError(''); setNotice('');
    try { await setProfile(profile!.uid, { displayName, username }); setProfileState(await getProfile(profile!.uid)); setNotice('حُفظت تغييراتك بنجاح.'); }
    catch (e: any) { setError(e?.message || 'تعذر حفظ التغييرات.'); }
    finally { setSaving(false); }
  }
  return <AppShell profile={profile}><main className="settings-page"><div className="settings-back"><Link href="/app"><ArrowRight size={16} /> العودة للاستكشاف</Link></div><div className="settings-heading"><span className="welcome-kicker">مساحتك الخاصة</span><h1>ملفك الشخصي</h1><p>عدّل الاسم الذي يراه رفقاؤك في موپولي.</p></div>
    <div className="settings-card"><div className="settings-avatar"><Avatar name={profile.displayName} online size="lg" /><div><strong>{profile.displayName}</strong><span>عضو في موپولي</span></div></div>
      {!!notice && <div className="success-message"><Check size={17} /> {notice}</div>}{!!error && <Notice onClose={() => setError('')}>{error}</Notice>}
      <form className="settings-form" onSubmit={save}><label>الاسم الظاهر<input value={displayName} onChange={(e) => setDisplayName(e.target.value)} required maxLength={36} data-testid="input-display-name" /></label><label>اسم المستخدم<div className="username-input"><span dir="ltr">@</span><input dir="ltr" value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} maxLength={18} pattern="[A-Za-z0-9_]+" data-testid="input-username" /></div><small>أحرف إنجليزية وأرقام وشرطة سفلية فقط.</small></label><div className="settings-actions"><button className="button-primary" disabled={saving} data-testid="button-save-profile">{saving ? <><LoaderCircle className="spin" size={17} /> جارٍ الحفظ</> : <>حفظ التغييرات <Check size={16} /></>}</button></div></form></div>
    <div className="settings-privacy"><ShieldCheck size={19} /><div><strong>خصوصيتك أولاً</strong><span>لا نعرض بريدك الإلكتروني لأحد. اسم المستخدم والاسم الظاهر فقط يظهران للآخرين.</span></div></div>
    <button className="signout-button" onClick={async () => { await logout(); setLocation('/'); }} data-testid="button-sign-out"><LogOut size={17} /> تسجيل الخروج</button>
  </main></AppShell>;
}
export default App;
