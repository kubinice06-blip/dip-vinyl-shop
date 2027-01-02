// 登入與會員自己的資料（Firebase）。載好了交給 live.js；這一支慢或載不到，畫面照樣先用這台裝置記得的
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getFirestore, collection, getDocs, doc, getDoc, setDoc, increment, writeBatch, arrayUnion, arrayRemove, runTransaction } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';

const app = initializeApp({ apiKey: 'AIzaSyBpR5XKKHwT_eQoShtBPtFNRXz4ymzPWQg', authDomain: 'price-manager-e8846.firebaseapp.com', projectId: 'price-manager-e8846', storageBucket: 'price-manager-e8846.firebasestorage.app', messagingSenderId: '570133498387', appId: '1:570133498387:web:8835b8d2373797e91d0de6' });
const db = getFirestore(app), auth = getAuth(app), google = new GoogleAuthProvider(), ref = uid => doc(db, 'users', uid), data = s => (s.exists() ? s.data() : {});

window.SHELF.live.boot({
  db, fs: { doc, getDoc, getDocs, collection, increment, writeBatch, arrayUnion, arrayRemove },
  watch: f => onAuthStateChanged(auth, f), signIn: () => signInWithPopup(auth, google), signOut: () => signOut(auth),
  user: async uid => data(await getDoc(ref(uid))),
  // 會員基本資料，後台「會員管理」用。跟首頁 upsertUserProfile 同一組欄位
  profile: (u, had) => setDoc(ref(u.uid), { uid: u.uid, email: u.email || '', displayName: u.displayName || '', photoURL: u.photoURL || '', lastSeenAt: Date.now(), ...(had && had.createdAt ? {} : had ? { createdAt: Date.now() } : {}) }, { merge: true }).catch(() => {}),
  // 用掉一張：ticket 給那張券，不給就是新手禮。兩台同時抽也只扣一次
  spend: (uid, ticket) => runTransaction(db, async t => {
    const u = data(await t.get(ref(uid))); let up;
    if (ticket) { const a = (u.specialDraws || []).slice(); let i = a.findIndex(x => x.tier === ticket.tier && x.grantedAt === ticket.grantedAt); if (i < 0) i = a.findIndex(x => x.tier === ticket.tier); if (i >= 0) a.splice(i, 1); up = { specialDraws: a }; } else up = { welcomeHallClaimed: true, welcomeHallClaimedAt: Date.now() };
    t.set(ref(uid), up, { merge: true }); return { ...u, ...up };
  }),
});
