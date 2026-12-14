import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider, OAuthProvider, createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile, onAuthStateChanged, type User } from 'firebase/auth';
import { getDatabase, ref, set, get, update, push, onValue, onDisconnect, runTransaction, query, orderByChild, equalTo, remove, type Unsubscribe } from 'firebase/database';

export type UserProfile = { uid: string; username: string; usernameLower: string; displayName: string; photoURL?: string; online: boolean; lastSeenAt: number };
export type RoomParticipant = { uid: string; displayName: string; username: string; joinedAt: number; firstWriter?: boolean };
export type ChatMessage = {
  id: string;
  senderUid: string;
  text: string;
  createdAt: number;
  verifiedBy?: string;
  readings?: Record<string, { transcript: string; similarity: number; matched: boolean }>;
};
export type MatchInvite = { senderUid: string; roomId: string; createdAt: number; kind: 'random' | 'friend' };
export type FriendRequest = { senderUid: string; recipientUid: string; createdAt: number };
export type FriendLink = { uid: string; threadId: string; since: number };
export type DirectMessage = { id: string; senderUid: string; text: string; createdAt: number };
export type DirectThread = {
  uidA: string;
  uidB: string;
  members: Record<string, boolean>;
  createdAt: number;
  updatedAt: number;
  lastMessage?: Omit<DirectMessage, 'id'>;
  readAt?: Record<string, number>;
  typing?: Record<string, number>;
};

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
export const firebaseReady = Object.values(config).every(Boolean);
const app = firebaseReady ? (getApps()[0] ?? initializeApp(config)) : null;
export const auth = app ? getAuth(app) : null;
export const db = app ? getDatabase(app) : null;

const dbRef = (path: string) => ref(db!, path);
export const listenAuth = (callback: (user: User | null) => void) => auth ? onAuthStateChanged(auth, callback) : () => callback(null);
export const listenValue = <T,>(path: string, callback: (value: T) => void): Unsubscribe => onValue(dbRef(path), (snap) => callback(snap.val() as T));
export const getProfile = async (uid: string) => (await get(dbRef(`profiles/${uid}`))).val() as UserProfile | null;
export const makeUsername = (name: string) => `${name.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 12) || 'player'}${Math.floor(100 + Math.random() * 899)}`;
export async function ensureProfile(user: User) {
  if (!db) throw new Error('لا يمكن الاتصال بقاعدة البيانات. تحقق من إعدادات Firebase.');
  const existing = await getProfile(user.uid);
  if (!existing) {
    let username = makeUsername(user.displayName || user.email?.split('@')[0] || 'player');
    let created = false;
    for (let attempt = 0; attempt < 8; attempt++) {
      const lower = username.toLowerCase();
      const claim = await runTransaction(dbRef(`usernames/${lower}`), (current) => current === null ? user.uid : undefined);
      if (claim.committed) {
        const profile: UserProfile = {
          uid: user.uid,
          username,
          usernameLower: lower,
          displayName: user.displayName || user.email?.split('@')[0] || 'لاعب جديد',
          ...(user.photoURL ? { photoURL: user.photoURL } : {}),
          online: true,
          lastSeenAt: Date.now(),
        };
        await set(dbRef(`profiles/${user.uid}`), profile);
        created = true;
        break;
      }
      username = makeUsername(user.displayName || 'player');
    }
    if (!created) throw new Error('تعذر إنشاء اسم مستخدم فريد. حاول مرة أخرى.');
  }
  const presence = dbRef(`presence/${user.uid}`);
  const profileRef = dbRef(`profiles/${user.uid}`);
  await onDisconnect(presence).set({ online: false, lastSeenAt: Date.now() });
  await onDisconnect(profileRef).update({ online: false, lastSeenAt: Date.now() });
  await set(presence, { online: true, lastSeenAt: Date.now() });
  const profile = await getProfile(user.uid);
  if (profile) await update(dbRef(`profiles/${user.uid}`), { online: true, lastSeenAt: Date.now() });
}
export async function setProfile(uid: string, values: Pick<UserProfile, 'displayName' | 'username'>) {
  if (!db) throw new Error('Firebase غير مهيأ.');
  const lower = values.username.trim().toLowerCase();
  if (!/^[a-z0-9_]{3,18}$/.test(lower)) throw new Error('اسم المستخدم من 3 إلى 18 حرفاً إنجليزياً أو رقماً.');
  const current = await getProfile(uid);
  if (!current) throw new Error('تعذر العثور على الملف الشخصي.');
  if (lower !== current.usernameLower) {
    const claim = await runTransaction(dbRef(`usernames/${lower}`), (value) => value === null ? uid : undefined);
    if (!claim.committed) throw new Error('اسم المستخدم مستخدم بالفعل.');
    await remove(dbRef(`usernames/${current.usernameLower}`));
  }
  await update(dbRef(`profiles/${uid}`), { displayName: values.displayName.trim(), username: lower, usernameLower: lower });
}
export async function authenticate(mode: 'google' | 'apple' | 'email', email?: string, password?: string, register = false) {
  if (!auth) throw new Error('إعداد Firebase غير مكتمل. أضف إعدادات VITE_FIREBASE إلى المشروع.');
  if (mode === 'google') return signInWithPopup(auth, new GoogleAuthProvider());
  if (mode === 'apple') return signInWithPopup(auth, new OAuthProvider('apple.com'));
  if (!email || !password) throw new Error('أدخل البريد الإلكتروني وكلمة المرور.');
  return register ? createUserWithEmailAndPassword(auth, email, password) : signInWithEmailAndPassword(auth, email, password);
}
export async function logout() {
  const user = auth?.currentUser;
  if (db && user) {
    await Promise.allSettled([
      update(dbRef(`presence/${user.uid}`), { online: false, lastSeenAt: Date.now() }),
      update(dbRef(`profiles/${user.uid}`), { online: false, lastSeenAt: Date.now() }),
      remove(dbRef(`queue/${user.uid}`)),
    ]);
  }
  if (auth) await signOut(auth);
}
export async function getPeople(): Promise<UserProfile[]> {
  if (!db) return [];
  const snap = await get(dbRef('profiles'));
  const value = snap.val() || {};
  return Object.values(value) as UserProfile[];
}
export const directThreadId = (uidA: string, uidB: string) =>
  `pair_${[uidA, uidB].sort().map((uid) => encodeURIComponent(uid)).join('~')}`;

export async function sendFriendRequest(from: UserProfile, to: UserProfile) {
  if (!db || from.uid === to.uid) throw new Error('لا يمكن إرسال طلب صداقة لهذا الحساب.');
  const existing = await get(dbRef(`friendships/${from.uid}/${to.uid}`));
  if (existing.exists()) return;
  const pending = await get(dbRef(`friendRequestsOutbox/${from.uid}/${to.uid}`));
  if (pending.exists()) return;
  const request: FriendRequest = { senderUid: from.uid, recipientUid: to.uid, createdAt: Date.now() };
  await set(dbRef(`friendRequests/${to.uid}/${from.uid}`), request);
  try {
    await set(dbRef(`friendRequestsOutbox/${from.uid}/${to.uid}`), request);
  } catch (error) {
    await remove(dbRef(`friendRequests/${to.uid}/${from.uid}`));
    throw error;
  }
}

export async function acceptFriendRequest(request: FriendRequest, profile: UserProfile) {
  if (!db || request.recipientUid !== profile.uid) throw new Error('هذا الطلب ليس موجهاً إليك.');
  const threadId = directThreadId(profile.uid, request.senderUid);
  const since = Date.now();
  const link = (uid: string): FriendLink => ({ uid, threadId, since });

  await update(dbRef('friendships'), {
    [`${profile.uid}/${request.senderUid}`]: link(request.senderUid),
    [`${request.senderUid}/${profile.uid}`]: link(profile.uid),
  });

  const [uidA, uidB] = [profile.uid, request.senderUid].sort();
  const threadRef = dbRef(`threads/${threadId}`);
  try {
    await set(threadRef, {
      uidA,
      uidB,
      members: { [uidA]: true, [uidB]: true },
      createdAt: since,
      updatedAt: since,
    } satisfies DirectThread);
  } catch (error) {
    const existing = await get(threadRef);
    if (!existing.exists()) throw error;
  }
  await Promise.all([
    remove(dbRef(`friendRequests/${profile.uid}/${request.senderUid}`)),
    remove(dbRef(`friendRequestsOutbox/${request.senderUid}/${profile.uid}`)),
  ]);
  return threadId;
}

export async function declineFriendRequest(request: FriendRequest, profile: UserProfile) {
  if (!db || request.recipientUid !== profile.uid) return;
  await Promise.all([
    remove(dbRef(`friendRequests/${profile.uid}/${request.senderUid}`)),
    remove(dbRef(`friendRequestsOutbox/${request.senderUid}/${profile.uid}`)),
  ]);
}

export async function sendFriendInvite(from: UserProfile, to: UserProfile) {
  const roomId = push(dbRef('rooms')).key;
  if (!roomId || !db) throw new Error('تعذر إنشاء الغرفة.');
  const now = Date.now();
  await set(dbRef(`rooms/${roomId}/participants/${from.uid}`), {
    uid: from.uid,
    displayName: from.displayName,
    username: from.username,
    joinedAt: now,
    firstWriter: true,
  } satisfies RoomParticipant);
  const invite: MatchInvite = { senderUid: from.uid, roomId, createdAt: now, kind: 'friend' };
  await set(dbRef(`invites/${to.uid}/${roomId}`), invite);
  return roomId;
}
export async function acceptInvite(inviteId: string, invite: MatchInvite, profile: UserProfile) {
  if (!db) throw new Error('Firebase غير مهيأ.');
  await set(dbRef(`rooms/${invite.roomId}/participants/${profile.uid}`), {
    uid: profile.uid,
    displayName: profile.displayName,
    username: profile.username,
    joinedAt: Date.now(),
    firstWriter: false,
  } satisfies RoomParticipant);
  await remove(dbRef(`invites/${profile.uid}/${inviteId}`));
  await remove(dbRef(`queue/${profile.uid}`));
  return invite.roomId;
}
export async function findRandomMatch(profile: UserProfile) {
  if (!db) throw new Error('Firebase غير مهيأ.');
  const ownQueue = dbRef(`queue/${profile.uid}`);
  await remove(ownQueue);
  await onDisconnect(ownQueue).remove();
  await set(ownQueue, { uid: profile.uid, queuedAt: Date.now() });
  const [queueSnap, people] = await Promise.all([get(dbRef('queue')), getPeople()]);
  const queued = queueSnap.val() || {};
  const candidates = people
    .filter((person) => person.uid !== profile.uid && person.online && queued[person.uid]?.uid === person.uid)
    .sort(() => Math.random() - 0.5);

  for (const partner of candidates) {
    const roomId = push(dbRef('rooms')).key;
    if (!roomId) continue;
    const now = Date.now();
    const offerRef = dbRef(`queue/${partner.uid}/offer`);
    const claim = await runTransaction(offerRef, (current) => {
      if (current && now - Number(current.createdAt || 0) < 60_000) return;
      return { senderUid: profile.uid, roomId, createdAt: now };
    }, { applyLocally: false });
    if (!claim.committed) continue;

    try {
      await set(dbRef(`rooms/${roomId}/participants/${profile.uid}`), {
        uid: profile.uid,
        displayName: profile.displayName,
        username: profile.username,
        joinedAt: now,
        firstWriter: true,
      } satisfies RoomParticipant);
      await set(dbRef(`invites/${partner.uid}/${roomId}`), {
        senderUid: profile.uid,
        roomId,
        createdAt: now,
        kind: 'random',
      } satisfies MatchInvite);
      await remove(ownQueue);
      return roomId;
    } catch (error) {
      await Promise.allSettled([
        remove(offerRef),
        remove(dbRef(`rooms/${roomId}/participants/${profile.uid}`)),
        remove(dbRef(`invites/${partner.uid}/${roomId}`)),
      ]);
      throw error;
    }
  }

  return null;
}
export async function cancelRandomSearch(uid: string) {
  if (!db) return;
  await remove(dbRef(`queue/${uid}`));
}
export async function leaveRoom(roomId: string, uid: string) {
  if (!db) return;
  await remove(dbRef(`rooms/${roomId}/participants/${uid}`));
  await remove(dbRef(`queue/${uid}`));
}
export const subscribeRoom = (roomId: string, cb: (value: any) => void) =>
  listenValue<Record<string, RoomParticipant>>(`rooms/${roomId}/participants`, (participants) => {
    const members = participants || {};
    const firstWriter = Object.values(members).find((member) => member.firstWriter)?.uid;
    const wallpaper = [...roomId].reduce((total, character) => total + character.charCodeAt(0), 0) % 3;
    cb({ participants: members, firstWriter, wallpaper });
  });
export const subscribeMessages = (roomId: string, cb: (messages: ChatMessage[]) => void) => listenValue<Record<string, Omit<ChatMessage, 'id'>>>(`messages/${roomId}`, (data) => cb(Object.entries(data || {}).map(([id, message]) => ({ ...message, id })).sort((a, b) => a.createdAt - b.createdAt)));
export async function sendMessage(roomId: string, senderUid: string, text: string) {
  if (!db) throw new Error('Firebase غير مهيأ.');
  const target = push(dbRef(`messages/${roomId}`));
  await set(target, { senderUid, text: text.trim(), createdAt: Date.now() });
}
export async function verifyMessage(roomId: string, messageId: string, uid: string, result: { transcript: string; similarity: number; matched: boolean }) {
  if (!db) throw new Error('Firebase غير مهيأ.');
  await set(dbRef(`messages/${roomId}/${messageId}/readings/${uid}`), result);
  if (result.matched) {
    await set(dbRef(`messages/${roomId}/${messageId}/verifiedBy`), uid);
  }
}

export const subscribeFriendships = (uid: string, cb: (friends: Record<string, FriendLink>) => void) =>
  listenValue<Record<string, FriendLink>>(`friendships/${uid}`, (value) => cb(value || {}));
export const subscribeFriendRequests = (uid: string, cb: (requests: Record<string, FriendRequest>) => void) =>
  listenValue<Record<string, FriendRequest>>(`friendRequests/${uid}`, (value) => cb(value || {}));
export const subscribeOutgoingFriendRequests = (uid: string, cb: (requests: Record<string, FriendRequest>) => void) =>
  listenValue<Record<string, FriendRequest>>(`friendRequestsOutbox/${uid}`, (value) => cb(value || {}));
export const subscribeDirectThread = (threadId: string, cb: (thread: DirectThread | null) => void) =>
  listenValue<DirectThread | null>(`threads/${threadId}`, cb);
export const subscribeDirectMessages = (threadId: string, cb: (messages: DirectMessage[]) => void) =>
  listenValue<Record<string, Omit<DirectMessage, 'id'>>>(`threads/${threadId}/messages`, (data) =>
    cb(Object.entries(data || {}).map(([id, message]) => ({ ...message, id })).sort((a, b) => a.createdAt - b.createdAt)),
  );
export const subscribeRoomTyping = (roomId: string, cb: (typing: Record<string, number>) => void) =>
  listenValue<Record<string, number>>(`rooms/${roomId}/typing`, (value) => cb(value || {}));
export const subscribeDirectTyping = (threadId: string, cb: (typing: Record<string, number>) => void) =>
  listenValue<Record<string, number>>(`threads/${threadId}/typing`, (value) => cb(value || {}));

export async function sendDirectMessage(threadId: string, senderUid: string, text: string) {
  if (!db || !text.trim()) return;
  const createdAt = Date.now();
  const messageRef = push(dbRef(`threads/${threadId}/messages`));
  const message: Omit<DirectMessage, 'id'> = { senderUid, text: text.trim(), createdAt };
  await set(messageRef, message);
  await Promise.all([
    set(dbRef(`threads/${threadId}/lastMessage`), message),
    set(dbRef(`threads/${threadId}/updatedAt`), createdAt),
  ]);
  await setDirectTyping(threadId, senderUid, false);
}

export async function markDirectThreadRead(threadId: string, uid: string) {
  if (!db) return;
  await set(dbRef(`threads/${threadId}/readAt/${uid}`), Date.now());
}

export async function setDirectTyping(threadId: string, uid: string, active: boolean) {
  if (!db) return;
  const typingRef = dbRef(`threads/${threadId}/typing/${uid}`);
  if (active) {
    await onDisconnect(typingRef).remove();
    await set(typingRef, Date.now());
  } else {
    await remove(typingRef);
  }
}

export async function setRoomTyping(roomId: string, uid: string, active: boolean) {
  if (!db) return;
  const typingRef = dbRef(`rooms/${roomId}/typing/${uid}`);
  if (active) {
    await onDisconnect(typingRef).remove();
    await set(typingRef, Date.now());
  } else {
    await remove(typingRef);
  }
}
