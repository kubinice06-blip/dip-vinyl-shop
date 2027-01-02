// 登入與會員自己的資料（Firebase）。載好了交給 live.js；這一支慢或載不到，畫面照樣先用這台裝置記得的
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getFirestore, collection, getDocs, doc, getDoc, setDoc, increment, writeBatch, arrayUnion, arrayRemove, runTransaction } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';

const app = initializeApp({ apiKey: 'AIzaSyBpR5XKKHwT_eQoShtBPtFNRXz4ymzPWQg', authDomain: 'price-manager-e8846.firebaseapp.com', projectId: 'price-manager-e8846', storageBucket: 'price-manager-e8846.firebasestorage.app', messagingSenderId: '570133498387', appId: '1:570133498387:web:8835b8d2373797e91d0de6' });
const db = getFirestore(app), auth = getAuth(app), google = new GoogleAuthProvider(), ref = uid => doc(db, 'users', uid), data = s => (s.exists() ? s.data() : {});

window.SHELF.live.boot({
  db, fs: { doc, getDoc, getDocs, collection, increment, writeBatch, arrayUnion, arrayRemove, runTransaction },
  watch: f => onAuthStateChanged(auth, f), signIn: () => signInWithPopup(auth, google), signOut: () => signOut(auth),
  user: async uid => { const s = await getDoc(ref(uid)); if (s.metadata.fromCache) throw new Error('offline'); return data(s); },      // 斷線時套件會拿這台排隊中的那幾個欄位當答案，那不算讀到
  // 會員基本資料，後台「會員管理」用。跟首頁 upsertUserProfile 同一組欄位
  profile: (u, had) => setDoc(ref(u.uid), { uid: u.uid, email: u.email || '', displayName: u.displayName || '', photoURL: u.photoURL || '', lastSeenAt: Date.now(), ...(had && had.createdAt ? {} : had ? { createdAt: Date.now() } : {}) }, { merge: true }).catch(() => {}),
  app: (uid, k) => setDoc(ref(uid), { shelfApp: k }, { merge: true }),      // 平常用哪個聽
});
