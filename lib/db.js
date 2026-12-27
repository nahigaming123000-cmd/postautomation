const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const admin = require('firebase-admin');

const DATABASE_URL = process.env.FIREBASE_DATABASE_URL || 'https://postautomation-6fdf7-default-rtdb.firebaseio.com';
const LOCAL_STORE_PATH = path.join(process.cwd(), '.local-rtdb.json');

function hasAdminCredentials() {
  if (process.env.FIREBASE_SERVICE_ACCOUNT) return true;
  if (process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY) return true;
  return false;
}

function initAdmin() {
  if (!hasAdminCredentials()) return null;
  if (admin.apps.length) return admin;
  let credential;
  if (process.env.FIREBASE_SERVICE_ACCOUNT) {
    const svc = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT.trim());
    if (svc.private_key) svc.private_key = svc.private_key.replace(/\\n/g, '\n');
    credential = admin.credential.cert(svc);
  } else {
    credential = admin.credential.cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n'),
    });
  }
  admin.initializeApp({ credential, databaseURL: DATABASE_URL });
  return admin;
}

// Local JSON RTDB-compatible fallback when FIREBASE_SERVICE_ACCOUNT is not configured
let localCache = null;
function loadLocalStore() {
  if (localCache) return localCache;
  try {
    if (fs.existsSync(LOCAL_STORE_PATH)) {
      localCache = JSON.parse(fs.readFileSync(LOCAL_STORE_PATH, 'utf8')) || {};
      return localCache;
    }
  } catch {}
  localCache = {};
  return localCache;
}

function saveLocalStore() {
  try {
    fs.writeFileSync(LOCAL_STORE_PATH, JSON.stringify(localCache || {}, null, 2), 'utf8');
  } catch {}
}

function getAtPath(root, refPath) {
  const parts = String(refPath || '').split('/').filter(Boolean);
  let cur = root;
  for (const p of parts) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = cur[p];
  }
  return cur;
}

function setAtPath(root, refPath, val) {
  const parts = String(refPath || '').split('/').filter(Boolean);
  if (!parts.length) return;
  let cur = root;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (cur[p] == null || typeof cur[p] !== 'object') cur[p] = {};
    cur = cur[p];
  }
  const last = parts[parts.length - 1];
  if (val === null || val === undefined) delete cur[last];
  else cur[last] = JSON.parse(JSON.stringify(val));
}

function genPushKey() {
  return '-' + Date.now().toString(36) + crypto.randomBytes(4).toString('hex');
}

function makeLocalRef(refPath) {
  return {
    async get() {
      const store = loadLocalStore();
      const val = getAtPath(store, refPath);
      const exists = val !== undefined && val !== null;
      return {
        exists: () => exists,
        val: () => (exists ? JSON.parse(JSON.stringify(val)) : null),
        forEach(cb) {
          if (exists && typeof val === 'object') {
            for (const [k, v] of Object.entries(val)) {
              cb({ key: k, val: () => v });
            }
          }
        },
      };
    },
    async set(val) {
      const store = loadLocalStore();
      setAtPath(store, refPath, val);
      saveLocalStore();
    },
    async update(updates) {
      const store = loadLocalStore();
      let cur = getAtPath(store, refPath);
      if (cur == null || typeof cur !== 'object') {
        cur = {};
        setAtPath(store, refPath, cur);
        cur = getAtPath(store, refPath);
      }
      for (const [k, v] of Object.entries(updates || {})) {
        if (k.includes('/')) {
          setAtPath(cur, k, v);
        } else if (v === null || v === undefined) {
          delete cur[k];
        } else {
          cur[k] = JSON.parse(JSON.stringify(v));
        }
      }
      saveLocalStore();
    },
    async push(val) {
      const key = genPushKey();
      const childPath = refPath ? `${refPath}/${key}` : key;
      const store = loadLocalStore();
      setAtPath(store, childPath, val);
      saveLocalStore();
      return { key };
    },
    async remove() {
      const store = loadLocalStore();
      setAtPath(store, refPath, null);
      saveLocalStore();
    },
  };
}

function rtdb() {
  const adm = initAdmin();
  if (adm) return adm.database();
  return {
    ref: (p) => makeLocalRef(p),
  };
}

async function verifyUserToken(req, firebaseWebApiKey) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) throw new Error('Missing Authorization token');

  const adm = initAdmin();
  if (adm) {
    return await adm.auth().verifyIdToken(token);
  }

  // Fallback verification against Google Identity Toolkit when Service Account is not configured
  const apiKey = process.env.FIREBASE_API_KEY || firebaseWebApiKey;
  if (!apiKey) throw new Error('Missing FIREBASE_SERVICE_ACCOUNT or FIREBASE_API_KEY');

  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), 12000);
  try {
    const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token }),
      signal: ctrl.signal,
    });
    const data = await res.json();
    const u = data?.users?.[0];
    if (!res.ok || !u?.localId) {
      throw new Error(data?.error?.message || 'Invalid Firebase ID token');
    }
    return {
      uid: u.localId,
      email: u.email || '',
      name: u.displayName || '',
      picture: u.photoUrl || '',
    };
  } finally {
    clearTimeout(id);
  }
}

module.exports = {
  DATABASE_URL,
  hasAdminCredentials,
  initAdmin,
  rtdb,
  verifyUserToken,
};
