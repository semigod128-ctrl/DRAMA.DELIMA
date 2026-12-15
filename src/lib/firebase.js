import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut
} from "firebase/auth";
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  onSnapshot,
  setDoc,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  limit,
  serverTimestamp
} from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";
import { isSafeMediaUrl, recordDiagnostic } from "../utils/selfHealing.js";
const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});
const VALID_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
const VALID_SWATCH_PATTERN = /^#[0-9a-fA-F]{6}$/;
const ALLOWED_THEMES = ["light", "dark", "system"];
const ALLOWED_REGIONS = ["All", "Pakistani", "Turkish", "Middle Eastern"];
let app = null;
let auth = null;
let db = null;
let googleProvider = null;
let initialized = false;
let profileReadyPromise = Promise.resolve();
function sanitizeId(raw) {
  const cleaned = String(raw || "").trim().replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 128);
  return VALID_ID_PATTERN.test(cleaned) ? cleaned : "";
}
function safeImageUrl(raw) {
  const trimmed = String(raw || "").trim();
  if (!trimmed) return "";
  if (isSafeMediaUrl(trimmed)) {
    return trimmed.slice(0, 500);
  }
  return "";
}
function describeAuthError(error) {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code || "") : "";
  const msg = error instanceof Error ? error.message : String(error || "");
  const lower = `${code} ${msg}`.toLowerCase();
  if (lower.includes("popup-closed-by-user") || lower.includes("cancelled-popup-request")) {
    return { silent: true, message: "" };
  }
  if (lower.includes("popup-blocked")) {
    return {
      silent: false,
      message: "Your browser blocked the Google sign-in popup. Please allow popups for this site and tap Sign in again."
    };
  }
  if (lower.includes("unauthorized-domain")) {
    const host = typeof window !== "undefined" ? window.location.hostname : "this domain";
    return {
      silent: false,
      message: `Your watchlist works locally right away. To enable Google cloud sync on ${host}, add "${host}" under Firebase Console \u2192 Authentication \u2192 Settings \u2192 Authorized domains.`
    };
  }
  if (lower.includes("operation-not-allowed")) {
    return {
      silent: false,
      message: "Google Sign-In is disabled in Firebase Auth settings. Enable the Google provider in Firebase Console to sync."
    };
  }
  if (lower.includes("network-request-failed")) {
    return {
      silent: false,
      message: "Network connection interrupted during Google sign-in. Check your connection and try again."
    };
  }
  return {
    silent: false,
    message: "Google sign-in could not complete right now. Your watchlist remains safely saved in this browser."
  };
}
function handleFirestoreError(error, operationType, path) {
  const user = auth?.currentUser ?? null;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: user?.uid ?? null,
      email: user?.email ?? null,
      emailVerified: user?.emailVerified ?? null,
      isAnonymous: user?.isAnonymous ?? null,
      tenantId: user?.tenantId ?? null,
      providerInfo: user?.providerData?.map((p) => ({
        providerId: p.providerId,
        email: p.email
      })) ?? []
    },
    operationType,
    path
  };
  recordDiagnostic(
    "sync",
    "warn",
    `Firestore ${operationType} error on ${path || "unknown"}: ${errInfo.error.slice(0, 120)}`
  );
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}
async function checkFirestoreHealth() {
  if (!initialized || !db) {
    return { ok: false, detail: "Firebase client is not initialized." };
  }
  try {
    await getDocFromServer(doc(db, "test", "connection"));
    return { ok: true, detail: "Connected to Cloud Firestore database." };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.toLowerCase().includes("permission") || message.toLowerCase().includes("missing or insufficient")) {
      return {
        ok: true,
        detail: "Cloud Firestore reachable and actively enforcing security rules."
      };
    }
    if (message.toLowerCase().includes("offline")) {
      return {
        ok: false,
        detail: "Firestore client appears offline. Local browser storage remains active."
      };
    }
    return {
      ok: true,
      detail: "Cloud Firestore endpoint reachable."
    };
  }
}
function initFirebase() {
  if (initialized) return;
  try {
    if (!firebaseConfig || !firebaseConfig.apiKey || !firebaseConfig.projectId || firebaseConfig.projectId === "remixed-project-id") {
      return;
    }
    app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
    googleProvider = new GoogleAuthProvider();
    googleProvider.addScope("profile");
    googleProvider.addScope("email");
    googleProvider.setCustomParameters({ prompt: "select_account" });
    initialized = true;
    recordDiagnostic("auth", "info", "Firebase Authentication and Firestore client ready.");
  } catch (err) {
    recordDiagnostic("auth", "warn", "Firebase initialization skipped; running in local mode.");
    console.warn("Firebase initialization skipped:", err);
  }
}
initFirebase();
function toCloudUser(user) {
  if (!user) return null;
  return {
    uid: user.uid,
    displayName: (user.displayName || "Reader").trim().slice(0, 120) || "Reader",
    email: user.email || "",
    photoURL: safeImageUrl(user.photoURL || ""),
    emailVerified: Boolean(user.emailVerified)
  };
}
function isFirebaseReady() {
  return initialized;
}
function subscribeAuth(cb) {
  if (!initialized || !auth) {
    cb(null);
    return () => {
    };
  }
  return onAuthStateChanged(auth, (user) => {
    profileReadyPromise = Promise.resolve();
    const mapped = toCloudUser(user);
    if (mapped) {
      recordDiagnostic("auth", "info", `Signed in via Google (${mapped.displayName}).`);
    }
    cb(mapped);
  });
}
async function signInWithGoogle() {
  if (!initialized || !auth || !googleProvider) {
    throw new Error("Cloud sign-in is unavailable in this configuration.");
  }
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const mapped = toCloudUser(result.user);
    if (mapped) {
      recordDiagnostic("auth", "info", "Google Sign-In popup completed successfully.");
    }
    return mapped;
  } catch (err) {
    const info = describeAuthError(err);
    if (!info.silent) {
      recordDiagnostic("auth", "warn", info.message);
    }
    throw err;
  }
}
async function signOutAccount() {
  if (!initialized || !auth) return;
  await signOut(auth);
  recordDiagnostic("auth", "info", "Signed out of Google account.");
}
async function ensureReaderProfile(defaults) {
  if (!initialized || !db || !auth?.currentUser) return null;
  const user = auth.currentUser;
  const uid = sanitizeId(user.uid);
  if (!uid) return null;
  const run = (async () => {
    const path = `users/${uid}`;
    const ref = doc(db, "users", uid);
    let snap;
    try {
      snap = await getDoc(ref);
    } catch (error) {
      handleFirestoreError(error, "get" /* GET */, path);
    }
    const displayName = (user.displayName || "Reader").trim().slice(0, 120) || "Reader";
    const photoURL = safeImageUrl(user.photoURL || "");
    const theme = ALLOWED_THEMES.includes(defaults?.theme ?? "system") ? defaults?.theme ?? "system" : "system";
    const defaultRegion = ALLOWED_REGIONS.includes(defaults?.defaultRegion ?? "All") ? defaults?.defaultRegion ?? "All" : "All";
    if (!snap.exists()) {
      try {
        await setDoc(ref, {
          uid,
          displayName,
          photoURL,
          theme,
          defaultRegion,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, "create" /* CREATE */, path);
      }
      return { theme, defaultRegion };
    }
    const existing = snap.data();
    if (existing.displayName !== displayName || existing.photoURL !== photoURL) {
      try {
        await updateDoc(ref, {
          displayName,
          photoURL,
          updatedAt: serverTimestamp()
        });
      } catch (error) {
        handleFirestoreError(error, "update" /* UPDATE */, path);
      }
    }
    return {
      theme: ALLOWED_THEMES.includes(existing.theme) ? existing.theme : "system",
      defaultRegion: ALLOWED_REGIONS.includes(existing.defaultRegion) ? existing.defaultRegion : "All"
    };
  })();
  profileReadyPromise = run.catch(() => null);
  return run;
}
async function updateCloudTheme(theme) {
  if (!initialized || !db || !auth?.currentUser) return;
  await profileReadyPromise;
  const uid = sanitizeId(auth.currentUser.uid);
  if (!uid) return;
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, "users", uid), {
      theme: ALLOWED_THEMES.includes(theme) ? theme : "system",
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, "update" /* UPDATE */, path);
  }
}
function mapDocToPartialEntry(docId, data) {
  const updatedAt = data.updatedAt;
  return {
    dramaId: String(data.dramaId || docId),
    title: String(data.title || "Untitled"),
    region: data.region,
    country: String(data.country || ""),
    year: Number(data.year || 2020),
    episodes: Number(data.episodes || 1),
    rating: Number(data.rating || 0),
    network: String(data.network || ""),
    swatch: String(data.swatch || "#233544"),
    imageUrl: String(data.imageUrl || ""),
    genres: Array.isArray(data.genres) ? data.genres : [],
    dubs: Array.isArray(data.dubs) ? data.dubs : [],
    watchStatus: data.watchStatus,
    userRating: Number(data.userRating || 0),
    episodesWatched: Number(data.episodesWatched || 0),
    notes: String(data.notes || ""),
    updatedAtMs: updatedAt && typeof updatedAt.toMillis === "function" ? updatedAt.toMillis() : Date.now()
  };
}
async function loadCloudWatchlist() {
  if (!initialized || !db || !auth?.currentUser) return [];
  await profileReadyPromise;
  const uid = sanitizeId(auth.currentUser.uid);
  if (!uid) return [];
  const colPath = `users/${uid}/watchlist`;
  try {
    const q = query(
      collection(db, "users", uid, "watchlist"),
      where("ownerId", "==", uid),
      limit(100)
    );
    const snap = await getDocs(q);
    const items = [];
    snap.forEach((docSnap) => {
      items.push(mapDocToPartialEntry(docSnap.id, docSnap.data()));
    });
    return items.sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
  } catch (error) {
    handleFirestoreError(error, "list" /* LIST */, colPath);
  }
}
function subscribeCloudWatchlist(uidRaw, onItems, onError) {
  if (!initialized || !db) return () => {
  };
  const uid = sanitizeId(uidRaw);
  if (!uid) return () => {
  };
  const q = query(
    collection(db, "users", uid, "watchlist"),
    where("ownerId", "==", uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = [];
      snap.forEach((docSnap) => {
        items.push(mapDocToPartialEntry(docSnap.id, docSnap.data()));
      });
      items.sort((a, b) => (b.updatedAtMs ?? 0) - (a.updatedAtMs ?? 0));
      onItems(items);
    },
    (err) => {
      recordDiagnostic("sync", "warn", `Live watchlist sync paused: ${err.message.slice(0, 100)}`);
      if (onError) onError(err);
    }
  );
}
async function saveCloudWatchlistItem(entry) {
  if (!initialized || !db || !auth?.currentUser) return;
  await profileReadyPromise;
  const uid = sanitizeId(auth.currentUser.uid);
  const dramaId = sanitizeId(entry.dramaId);
  if (!uid || !dramaId) return;
  const docPath = `users/${uid}/watchlist/${dramaId}`;
  const payload = {
    ownerId: uid,
    dramaId,
    title: entry.title.slice(0, 200),
    region: entry.region,
    country: entry.country.slice(0, 64),
    year: Math.max(1950, Math.min(2035, Math.floor(entry.year))),
    episodes: Math.max(1, Math.min(2e3, Math.floor(entry.episodes))),
    rating: Math.max(0, Math.min(10, Math.round(entry.rating * 100) / 100)),
    network: entry.network.slice(0, 120),
    swatch: VALID_SWATCH_PATTERN.test(entry.swatch) ? entry.swatch : "#233544",
    imageUrl: safeImageUrl(entry.imageUrl),
    genres: entry.genres.slice(0, 8).map((g) => g.slice(0, 40)),
    dubs: entry.dubs.slice(0, 4).map((d) => d.slice(0, 40)),
    watchStatus: entry.watchStatus,
    userRating: Math.max(0, Math.min(10, Math.floor(entry.userRating))),
    episodesWatched: Math.max(0, Math.min(2e3, Math.floor(entry.episodesWatched))),
    notes: entry.notes.slice(0, 500),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  try {
    await setDoc(doc(db, "users", uid, "watchlist", dramaId), payload);
  } catch (error) {
    handleFirestoreError(error, "create" /* CREATE */, docPath);
  }
}
async function updateCloudWatchlistTracking(dramaIdRaw, tracking) {
  if (!initialized || !db || !auth?.currentUser) return;
  await profileReadyPromise;
  const uid = sanitizeId(auth.currentUser.uid);
  const dramaId = sanitizeId(dramaIdRaw);
  if (!uid || !dramaId) return;
  const docPath = `users/${uid}/watchlist/${dramaId}`;
  try {
    await updateDoc(doc(db, "users", uid, "watchlist", dramaId), {
      watchStatus: tracking.watchStatus,
      userRating: Math.max(0, Math.min(10, Math.floor(tracking.userRating))),
      episodesWatched: Math.max(0, Math.min(2e3, Math.floor(tracking.episodesWatched))),
      notes: tracking.notes.trim().slice(0, 500),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, "update" /* UPDATE */, docPath);
  }
}
async function deleteCloudWatchlistItem(dramaIdRaw) {
  if (!initialized || !db || !auth?.currentUser) return;
  await profileReadyPromise;
  const uid = sanitizeId(auth.currentUser.uid);
  const dramaId = sanitizeId(dramaIdRaw);
  if (!uid || !dramaId) return;
  const docPath = `users/${uid}/watchlist/${dramaId}`;
  try {
    await deleteDoc(doc(db, "users", uid, "watchlist", dramaId));
  } catch (error) {
    handleFirestoreError(error, "delete" /* DELETE */, docPath);
  }
}
export {
  OperationType,
  checkFirestoreHealth,
  deleteCloudWatchlistItem,
  describeAuthError,
  ensureReaderProfile,
  handleFirestoreError,
  isFirebaseReady,
  loadCloudWatchlist,
  saveCloudWatchlistItem,
  signInWithGoogle,
  signOutAccount,
  subscribeAuth,
  subscribeCloudWatchlist,
  updateCloudTheme,
  updateCloudWatchlistTracking
};
