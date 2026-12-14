import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useLocation, useRoute } from 'wouter';
import { acceptInvite, acceptFriendRequest, cancelRandomSearch, declineFriendRequest, findRandomMatch, listenValue, logout, markDirectThreadRead, sendDirectMessage, setDirectTyping, subscribeDirectMessages, subscribeDirectThread, subscribeFriendRequests, subscribeFriendships, db, type DirectMessage, type DirectThread, type FriendLink, type FriendRequest, type MatchInvite, type UserProfile } from '@/lib/firebase';
import { MessengerScreen, type MessengerContact, type MessengerMessage, type MessengerRequestItem } from '@/components/messenger-screen';
import type { User } from 'firebase/auth';

type Session = {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
};

type ThreadSnapshot = DirectThread | null;

function wallpaperForThread(threadId?: string) {
  return [...(threadId || '')].reduce((total, character) => total + character.charCodeAt(0), 0) % 3;
}

export function MessengerPage({ user, profile, loading }: Session) {
  const [, params] = useRoute('/chat/:threadId');
  const [, setLocation] = useLocation();
  const selectedThreadId = params?.threadId;
  const [friendships, setFriendships] = useState<Record<string, FriendLink>>({});
  const [friendshipsLoaded, setFriendshipsLoaded] = useState(false);
  const [friendProfiles, setFriendProfiles] = useState<Record<string, UserProfile>>({});
  const [threadSnapshots, setThreadSnapshots] = useState<Record<string, ThreadSnapshot>>({});
  const [incoming, setIncoming] = useState<Record<string, FriendRequest>>({});
  const [requestProfiles, setRequestProfiles] = useState<Record<string, UserProfile>>({});
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [typing, setTyping] = useState<Record<string, number>>({});
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [isSearching, setIsSearching] = useState(() => new URLSearchParams(window.location.search).get('searching') === '1');
  const [clockNow, setClockNow] = useState(Date.now());
  const searchStarted = useRef(false);
  const acceptedInvite = useRef('');

  useEffect(() => {
    if (!loading && !user) setLocation('/');
  }, [loading, user, setLocation]);

  useEffect(() => {
    if (!profile) return;
    setFriendshipsLoaded(false);
    const stopFriends = subscribeFriendships(profile.uid, (value) => {
      setFriendships(value);
      setFriendshipsLoaded(true);
    });
    const stopIncoming = subscribeFriendRequests(profile.uid, setIncoming);
    return () => { stopFriends(); stopIncoming(); };
  }, [profile]);

  useEffect(() => {
    if (!profile) return;
    const friendIds = Object.keys(friendships);
    const requestIds = Object.keys(incoming);
    const stops: Array<() => void> = [];

    for (const uid of friendIds) {
      stops.push(listenValue<UserProfile | null>(`profiles/${uid}`, (person) => {
        setFriendProfiles((current) => {
          const next = { ...current };
          if (person) next[uid] = person;
          else delete next[uid];
          return next;
        });
      }));
      const threadId = friendships[uid].threadId;
      stops.push(subscribeDirectThread(threadId, (thread) => {
        setThreadSnapshots((current) => ({ ...current, [threadId]: thread }));
      }));
    }
    for (const uid of requestIds) {
      stops.push(listenValue<UserProfile | null>(`profiles/${uid}`, (person) => {
        setRequestProfiles((current) => {
          const next = { ...current };
          if (person) next[uid] = person;
          else delete next[uid];
          return next;
        });
      }));
    }
    return () => stops.forEach((stop) => stop());
  }, [profile, friendships, incoming]);

  const contacts = useMemo<MessengerContact[]>(() => Object.entries(friendships)
    .map(([uid, link]) => {
      const person = friendProfiles[uid];
      if (!person) return null;
      const thread = threadSnapshots[link.threadId];
      const lastMessage = thread?.lastMessage;
      const readAt = thread?.readAt?.[profile?.uid || ''] || 0;
      return {
        profile: person,
        threadId: link.threadId,
        preview: lastMessage?.text || '',
        updatedAt: thread?.updatedAt || lastMessage?.createdAt || link.since,
        unread: !!lastMessage && lastMessage.senderUid !== profile?.uid && lastMessage.createdAt > readAt,
      };
    })
    .filter((contact): contact is MessengerContact => !!contact)
    .sort((a, b) => b.updatedAt - a.updatedAt), [friendships, friendProfiles, threadSnapshots, profile?.uid]);

  const selectedContact = contacts.find((contact) => contact.threadId === selectedThreadId) || null;
  const requestItems = useMemo<MessengerRequestItem[]>(() => Object.entries(incoming)
    .map(([uid, request]) => requestProfiles[uid] ? ({ profile: requestProfiles[uid], request }) : null)
    .filter((item): item is MessengerRequestItem => !!item), [incoming, requestProfiles]);

  useEffect(() => {
    if (!selectedThreadId || !profile) {
      setMessages([]);
      setTyping({});
      setDraft('');
      return;
    }
    const stopMessages = subscribeDirectMessages(selectedThreadId, setMessages);
    const stopTyping = subscribeDirectThread(selectedThreadId, (thread) => setTyping(thread?.typing || {}));
    return () => { stopMessages(); stopTyping(); };
  }, [selectedThreadId, profile]);

  useEffect(() => {
    if (!selectedThreadId || !profile || !messages.length) return;
    void markDirectThreadRead(selectedThreadId, profile.uid).catch((cause) => setError(cause?.message || 'تعذر تحديث حالة القراءة.'));
  }, [selectedThreadId, profile, messages.length]);

  useEffect(() => {
    if (!selectedThreadId || !profile) return;
    const typingNow = !!draft.trim();
    void setDirectTyping(selectedThreadId, profile.uid, typingNow).catch(() => undefined);
    if (!typingNow) return;
    const timer = window.setTimeout(() => {
      void setDirectTyping(selectedThreadId, profile.uid, false).catch(() => undefined);
    }, 2200);
    return () => window.clearTimeout(timer);
  }, [selectedThreadId, profile, draft]);

  useEffect(() => {
    if (!selectedThreadId || !profile) return;
    return () => { void setDirectTyping(selectedThreadId, profile.uid, false).catch(() => undefined); };
  }, [selectedThreadId, profile]);

  useEffect(() => {
    if (!selectedThreadId) return;
    const timer = window.setInterval(() => setClockNow(Date.now()), 1200);
    return () => window.clearInterval(timer);
  }, [selectedThreadId]);

  const selectedThread = selectedThreadId ? threadSnapshots[selectedThreadId] : null;
  const partnerUid = selectedContact?.profile.uid;
  const isTyping = !!partnerUid && !!typing[partnerUid] && clockNow - typing[partnerUid] < 4500;
  const viewMode = useRoute('/requests')[0] ? 'requests' : selectedThreadId ? 'direct' : 'inbox';

  useEffect(() => {
    if (!isSearching || !profile || !db) return;
    return listenValue<Record<string, MatchInvite>>(`invites/${profile.uid}`, (invites) => {
      const entry = Object.entries(invites || {}).find(([id, invite]) => invite.kind === 'random' && id !== acceptedInvite.current);
      if (!entry) return;
      const [id, invite] = entry;
      acceptedInvite.current = id;
      void acceptInvite(id, invite, profile).then((roomId) => {
        setIsSearching(false);
        setLocation(`/room/${roomId}`);
      }).catch((cause) => {
        acceptedInvite.current = '';
        setError(cause?.message || 'تعذر فتح الغرفة العشوائية.');
      });
    });
  }, [isSearching, profile, setLocation]);

  useEffect(() => {
    if (!isSearching || !profile || searchStarted.current) return;
    searchStarted.current = true;
    void findRandomMatch(profile).then((roomId) => {
      if (roomId) {
        setIsSearching(false);
        setLocation(`/room/${roomId}`);
      }
    }).catch((cause) => {
      setIsSearching(false);
      setError(cause?.message || 'تعذر بدء البحث العشوائي.');
    });
  }, [isSearching, profile, setLocation]);

  async function cancelSearch() {
    try {
      if (profile) await cancelRandomSearch(profile.uid);
      setIsSearching(false);
      searchStarted.current = false;
      acceptedInvite.current = '';
      setLocation('/app');
    } catch (cause: any) {
      setError(cause?.message || 'تعذر إيقاف البحث الآن.');
    }
  }

  function startRandomSearch() {
    if (isSearching) return;
    setError('');
    searchStarted.current = false;
    acceptedInvite.current = '';
    setIsSearching(true);
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!profile || !selectedThreadId || !draft.trim()) return;
    try {
      await sendDirectMessage(selectedThreadId, profile.uid, draft);
      setDraft('');
      setError('');
    } catch (cause: any) {
      setError(cause?.message || 'تعذر إرسال الرسالة.');
    }
  }

  async function answerRequest(request: FriendRequest, accept: boolean) {
    if (!profile) return;
    setError('');
    try {
      if (accept) {
        const threadId = await acceptFriendRequest(request, profile);
        setLocation(`/chat/${threadId}`);
      } else {
        await declineFriendRequest(request, profile);
      }
    } catch (cause: any) {
      setError(cause?.message || 'تعذر تحديث طلب الصداقة.');
    }
  }

  const displayMessages = useMemo<MessengerMessage[]>(() => messages.map((message) => ({
    ...message,
    read: (selectedThread?.readAt?.[partnerUid || ''] || 0) >= message.createdAt,
  })), [messages, selectedThread, partnerUid]);

  if (loading || !profile) return <div className="page-loading" dir="rtl"><div className="loading-mark">م</div><span>نجهّز محادثاتك...</span></div>;
  if (selectedThreadId && friendshipsLoaded && !selectedContact) {
    return <div className="page-loading" dir="rtl"><div className="loading-mark">م</div><span>لم نعثر على هذه المحادثة.</span><button onClick={() => setLocation('/app')}>العودة للمحادثات</button></div>;
  }

  return <MessengerScreen
    profile={profile}
    contacts={contacts}
    selectedContact={selectedContact}
    messages={displayMessages}
    requests={requestItems}
    mode={viewMode}
    roomWallpaper={wallpaperForThread(selectedThreadId)}
    isTyping={isTyping}
    isSearching={isSearching}
    draft={draft}
    onDraftChange={setDraft}
    onSelectThread={(threadId) => setLocation(`/chat/${threadId}`)}
    onSend={send}
    onAcceptRequest={(request) => void answerRequest(request, true)}
    onDeclineRequest={(request) => void answerRequest(request, false)}
    onStartRandom={startRandomSearch}
    onCancelSearch={() => void cancelSearch()}
    onSkipPartner={() => undefined}
    onStartRecording={() => undefined}
    onStopRecording={() => undefined}
    onVerifyRecording={() => undefined}
    recording={false}
    hasRecording={false}
    verifying={false}
    error={error}
    onDismissError={() => setError('')}
    onSignOut={() => { void logout().then(() => setLocation('/')); }}
  />;
}
