import * as SQLite from 'expo-sqlite';
import { getDeviceUserId } from './reviewStorage';
import { auth } from '../firebaseConfig';

async function getOwnerId() {
  try {
    if (auth && auth.currentUser && auth.currentUser.uid) return auth.currentUser.uid;
  } catch (e) {
    // ignore
  }
  return await getDeviceUserId();
}
import * as reviewStorage from './reviewStorage';
import * as localStorage from './storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Debug: ensure `expo-sqlite` is available at runtime
console.log('storage/database.js - SQLite module:', typeof SQLite, 'openDatabase:', typeof SQLite?.openDatabase);

const useSQLite = SQLite && typeof SQLite.openDatabase === 'function';
let db = null;
if (useSQLite) {
  db = SQLite.openDatabase('innovation.db');
} else {
  console.warn('expo-sqlite is not available in this runtime. Native module missing. Falling back to AsyncStorage-based implementation.');
}

export const FAVORITES_KEY = 'FAVORITES_OBJ_V1';

async function addFavoriteFallback(review) {
  console.log('addFavoriteFallback called for reviewId', review.id);
  const raw = await AsyncStorage.getItem(FAVORITES_KEY);
  const list = raw ? JSON.parse(raw) : [];
  const userId = await getOwnerId();
  // migrate legacy entries without userId to current device user
  let mutated = false;
  for (const it of list) {
    if (!it.userId) { it.userId = userId; mutated = true; }
  }
  if (mutated) await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(list));

  const deviceId = await getDeviceUserId();
  // If there are existing entries for this review that belong to the deviceId (guest) or have no userId,
  // attribute them to the current owner (signed-in user) so they appear in this user's favorites.
  for (const it of list) {
    if (String(it.reviewId) === String(review.id) && (!it.userId || String(it.userId) === String(deviceId))) {
      it.userId = userId;
      mutated = true;
    }
  }
  if (mutated) await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(list));

  if (list.some(f => String(f.reviewId) === String(review.id) && String(f.userId) === String(userId))) return { already: true };
  // Spread review first then set userId explicitly so review.userId doesn't overwrite owner id
  const fav = { reviewId: review.id, ...review, userId, createdAt: review.createdAt || Date.now() };
  list.unshift(fav);
  console.log('addFavoriteFallback storing favorite for user', userId, 'fav.userId:', fav.userId, 'review.userId:', review.userId);
  await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
  const rawAfter = await AsyncStorage.getItem(FAVORITES_KEY);
  console.log('addFavoriteFallback post-save raw:', rawAfter);
  return fav;
}

async function getFavoritesFallback() {
  const raw = await AsyncStorage.getItem(FAVORITES_KEY);
  console.log('getFavoritesFallback raw:', raw);
  const list = raw ? JSON.parse(raw) : [];
  const userId = await getOwnerId();
  // migrate legacy entries without userId to current device user
  let mutated = false;
  for (const it of list) {
    if (!it.userId) { it.userId = userId; mutated = true; }
  }
  if (mutated) await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
  const filtered = list.filter(f => String(f.userId) === String(userId));
  console.log('getFavoritesFallback returning', filtered.length, 'favorites for user', userId, 'allCount', list.length);
  // for debug: print small summary of favs
  console.log('getFavoritesFallback summary:', list.map(f => ({ reviewId: f.reviewId, userId: f.userId })));
  return filtered;
}

export async function migrateFavoritesFallbackToOwner() {
  const raw = await AsyncStorage.getItem(FAVORITES_KEY);
  const list = raw ? JSON.parse(raw) : [];
  console.log('migrateFavoritesFallbackToOwner raw before:', raw);
  if (!list.length) return 0;
  const ownerId = await getOwnerId();
  const deviceId = await getDeviceUserId();
  let mutated = false;
  let migratedCount = 0;
  for (const it of list) {
    // migrate entries with no userId or with the device id to the signed-in owner
    if (!it.userId || String(it.userId) === String(deviceId)) {
      if (String(it.userId) !== String(ownerId)) {
        it.userId = ownerId;
        mutated = true;
        migratedCount++;
      }
    }
  }
  if (mutated) {
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(list));
    const rawAfter = await AsyncStorage.getItem(FAVORITES_KEY);
    console.log('migrateFavoritesFallbackToOwner migrated', migratedCount, 'favorites to', ownerId, 'raw after:', rawAfter);
  }
  return list.filter(f => String(f.userId) === String(ownerId)).length;
}

// Migrate reviews stored in AsyncStorage (per-country 'reviews:...') that belong to the device id
// to the signed-in owner (when a user logs in). Returns number of migrated reviews.
export async function migrateReviewsFallbackToOwner() {
  const keys = await AsyncStorage.getAllKeys();
  const reviewKeys = keys.filter(k => k && k.startsWith('reviews:'));
  if (!reviewKeys.length) return 0;
  const raw = await AsyncStorage.multiGet(reviewKeys);
  const ownerId = await getOwnerId();
  const deviceId = await getDeviceUserId();
  let migrated = 0;
  for (const [key, val] of raw) {
    const list = val ? JSON.parse(val) : [];
    let mutated = false;
    for (const it of list) {
      if (!it.userId || String(it.userId) === String(deviceId)) {
        if (String(it.userId) !== String(ownerId)) {
          it.userId = ownerId;
          mutated = true;
          migrated++;
        }
      }
    }
    if (mutated) {
      await AsyncStorage.setItem(key, JSON.stringify(list));
    }
  }
  if (migrated) console.log('migrateReviewsFallbackToOwner migrated', migrated, 'reviews to', ownerId);
  return migrated;
}

// For SQLite: migrate reviews that belong to the device id (guest) to the signed-in owner.
export const migrateReviewsToDevice = async () => {
  if (!useSQLite) return;
  try {
    const ownerId = await getOwnerId();
    const deviceId = await getDeviceUserId();
    if (!ownerId || !deviceId || String(ownerId) === String(deviceId)) return;
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql('UPDATE reviews SET userId = ? WHERE userId = ?', [ownerId, deviceId],
          (_, result) => { console.log('migrateReviewsToDevice updated reviews for owner', ownerId); resolve(true); },
          (_, error) => reject(error)
        );
      }, reject);
    });
  } catch (e) {
    console.error('Failed to migrate reviews to owner id', e);
  }
};

async function removeFavoriteByReviewIdFallback(reviewId) {
  const raw = await AsyncStorage.getItem(FAVORITES_KEY);
  const list = raw ? JSON.parse(raw) : [];
  const userId = await getOwnerId();
  const nextAll = list.filter(f => !(String(f.reviewId) === String(reviewId) && String(f.userId) === String(userId)));
  await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(nextAll));
  return nextAll.filter(f => String(f.userId) === String(userId));
}

async function isFavoritedFallback(reviewId) {
  const raw = await AsyncStorage.getItem(FAVORITES_KEY);
  const list = raw ? JSON.parse(raw) : [];
  const userId = await getOwnerId();
  return list.some(f => String(f.reviewId) === String(reviewId) && String(f.userId) === String(userId));
}

export const initDatabase = async () => {
  if (!useSQLite) return Promise.resolve();
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      // Create reviews table
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS reviews (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          countryId TEXT NOT NULL,
          userId TEXT,
          userName TEXT,
          uniRating INTEGER,
          countryRating INTEGER,
          title TEXT,
          text TEXT,
          createdAt INTEGER,
          updatedAt INTEGER
        );`,
        [],
        () => console.log('Reviews table created'),
        (_, error) => reject(error)
      );

      // Create favorites table
      tx.executeSql(
        `CREATE TABLE IF NOT EXISTS favorites (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          reviewId INTEGER,
          userId TEXT,
          countryId TEXT NOT NULL,
          userName TEXT,
          uniRating INTEGER,
          countryRating INTEGER,
          title TEXT,
          text TEXT,
          createdAt INTEGER
        );`,
        [],
        () => console.log('Favorites table created'),
        (_, error) => reject(error)
      );

      // Migration: add missing columns (idempotent)
      tx.executeSql('PRAGMA table_info(reviews);', [], (_, result) => {
        const cols = result.rows._array.map(c => c.name);
        if (!cols.includes('userId')) {
          tx.executeSql('ALTER TABLE reviews ADD COLUMN userId TEXT;', []);
        }
        if (!cols.includes('updatedAt')) {
          tx.executeSql('ALTER TABLE reviews ADD COLUMN updatedAt INTEGER;', []);
        }
      });

      // Ensure favorites has userId column so favorites can be per-user
      tx.executeSql('PRAGMA table_info(favorites);', [], (_, favRes) => {
        const fcols = favRes.rows._array.map(c => c.name);
        if (!fcols.includes('userId')) {
          tx.executeSql('ALTER TABLE favorites ADD COLUMN userId TEXT;', []);
        }
      });
    }, reject, resolve);
  });
};

// After DB init, migrate any existing favorites to device user id (only for SQLite)
export const migrateFavoritesToDevice = async () => {
  if (!useSQLite) return;
  try {
    const ownerId = await getOwnerId();
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'UPDATE favorites SET userId = ? WHERE userId IS NULL',
          [ownerId],
          () => resolve(true),
          (_, error) => reject(error)
        );
      }, reject);
    });
  } catch (e) {
    console.error('Failed to migrate favorites to owner id', e);
  }
};

export const createReview = async (countryId, payload) => {
  if (!useSQLite) return reviewStorage.createReview(countryId, payload);
  const userId = await getOwnerId();
  const createdAt = Date.now();
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'INSERT INTO reviews (countryId, userId, userName, uniRating, countryRating, title, text, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          String(countryId).toUpperCase(),
          userId,
          payload.userName || 'User',
          Number(payload.uniRating) || 0,
          Number(payload.countryRating) || 0,
          String(payload.title || '').trim(),
          String(payload.text || '').trim(),
          createdAt,
          createdAt,
        ],
        (_, result) => {
          const item = {
            id: result.insertId,
            countryId: String(countryId).toUpperCase(),
            userId,
            userName: payload.userName || 'User',
            uniRating: Number(payload.uniRating) || 0,
            countryRating: Number(payload.countryRating) || 0,
            title: String(payload.title || '').trim(),
            text: String(payload.text || '').trim(),
            createdAt,
            updatedAt: createdAt,
          };
          resolve(item);
        },
        (_, error) => reject(error)
      );
    }, reject);
  });
};

export const getReviews = async (countryId, sort = 'newest') => {
  if (!useSQLite) return reviewStorage.getReviews(countryId, sort);
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM reviews WHERE countryId = ?',
        [String(countryId).toUpperCase()],
          (_, result) => {
          const items = result.rows._array;

          // normalize and ensure numeric timestamps
          items.forEach((it) => {
            it.createdAt = Number(it.createdAt) || 0;
            it.updatedAt = Number(it.updatedAt) || it.createdAt || 0;
          });

          if (sort === 'best') items.sort((a, b) => (b.uniRating || 0) - (a.uniRating || 0));
          else items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

          const avgUni = items.length ? items.reduce((a, b) => a + (b.uniRating || 0), 0) / items.length : 0;
          const avgCountry = items.length ? items.reduce((a, b) => a + (b.countryRating || 0), 0) / items.length : 0;

          resolve({
            items,
            total: items.length,
            avgUni: Math.round(avgUni * 10) / 10,
            avgCountry: Math.round(avgCountry * 10) / 10,
          });
        },
        (_, error) => reject(error)
      );
    }, reject);
  });
};

export const getAllMyReviews = async () => {
  const ownerId = await getOwnerId();
  if (!useSQLite) {
    // aggregate all per-country lists from AsyncStorage and filter by owner
    const keys = await AsyncStorage.getAllKeys();
    const reviewKeys = keys.filter(k => k && k.startsWith('reviews:'));
    const raw = await AsyncStorage.multiGet(reviewKeys);
    const all = raw.reduce((acc, [_k, val]) => {
      const arr = val ? JSON.parse(val) : [];
      return acc.concat(arr || []);
    }, []);
    // keep only reviews created by this owner
    const mine = all.filter(r => String(r.userId) === String(ownerId));
    // sort by createdAt desc
    mine.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return mine;
  }
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM reviews WHERE userId = ? ORDER BY createdAt DESC',
        [ownerId],
        (_, result) => {
          console.log('getAllMyReviews (SQLite) returning', result.rows._array.length, 'reviews for owner', ownerId);
          resolve(result.rows._array);
        },
        (_, error) => reject(error)
      );
    }, reject);
  });
};

export const deleteReview = async (countryId, id) => {
  if (!useSQLite) return reviewStorage.deleteReview(countryId, id);
  const userId = await getOwnerId();
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT userId FROM reviews WHERE id = ? AND countryId = ?',
        [id, String(countryId).toUpperCase()],
        (_, result) => {
          const row = result.rows._array[0];
          if (!row) return resolve();
          if (row.userId !== userId) return reject(new Error('Du kan kun slette dit eget review.'));

          tx.executeSql(
            'DELETE FROM reviews WHERE id = ?',
            [id],
            (_, r) => resolve(r),
            (_, error) => reject(error)
          );
        },
        (_, error) => reject(error)
      );
    }, reject);
  });
};

export const addFavorite = async (review) => {
  if (!useSQLite) return addFavoriteFallback(review);
  const userId = await getOwnerId();
  console.log('addFavorite for user', userId, 'reviewId', review.id);
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      // avoid duplicates per user by reviewId
      tx.executeSql(
        'SELECT COUNT(*) as count FROM favorites WHERE reviewId = ? AND userId = ?',
        [review.id, userId],
        (_, result) => {
          const exists = result.rows._array[0].count > 0;
          if (exists) return resolve({ already: true });

          tx.executeSql(
            'INSERT INTO favorites (reviewId, userId, countryId, userName, uniRating, countryRating, title, text, createdAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
              review.id,
              userId,
              review.countryId,
              review.userName,
              review.uniRating,
              review.countryRating,
              review.title,
              review.text,
              review.createdAt || Date.now(),
            ],
            (_, result2) => resolve(result2),
            (_, error) => reject(error)
          );
        },
        (_, error) => reject(error)
      );
    }, reject);
  });
};

export const removeFavoriteByReviewId = async (reviewId) => {
  if (!useSQLite) return removeFavoriteByReviewIdFallback(reviewId);
  const userId = await getOwnerId();
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'DELETE FROM favorites WHERE reviewId = ? AND userId = ?',
        [reviewId, userId],
        (_, result) => resolve(result),
        (_, error) => reject(error)
      );
    }, reject);
  });
};

export const removeAllFavoritesByReviewId = async (reviewId) => {
  if (!useSQLite) {
    const raw = await AsyncStorage.getItem(FAVORITES_KEY);
    const list = raw ? JSON.parse(raw) : [];
    const next = list.filter(f => String(f.reviewId) !== String(reviewId));
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
    return next;
  }
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'DELETE FROM favorites WHERE reviewId = ?',
        [reviewId],
        (_, result) => resolve(result),
        (_, error) => reject(error)
      );
    }, reject);
  });
};

export const getFavorites = async () => {
  if (!useSQLite) return getFavoritesFallback();
  const userId = await getOwnerId();
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM favorites WHERE userId = ? ORDER BY createdAt DESC',
        [userId],
        (_, result) => resolve(result.rows._array),
        (_, error) => reject(error)
      );
    }, reject);
  });
};

export const removeFavorite = async (id) => {
  if (!useSQLite) {
    // fallback: accept either favorite table id or reviewId (but only for current user)
    const list = await getFavoritesFallback();
    const userId = await getOwnerId();
    console.log('removeFavorite (fallback) called for id', id, 'userId', userId, 'existingCount', list.length);
    const next = list.filter(f => String(f.userId) === String(userId) && String(f.id || f.reviewId) !== String(id));
    // merge with other users' favorites that we should keep
    const raw = await AsyncStorage.getItem(FAVORITES_KEY);
    const all = raw ? JSON.parse(raw) : [];
    const merged = all.filter(f => !(String(f.userId) === String(userId))).concat(next);
    await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(merged));
    const rawAfter = await AsyncStorage.getItem(FAVORITES_KEY);
    console.log('removeFavorite (fallback) raw after:', rawAfter);
    return next;
  }
  return new Promise((resolve, reject) => {
    (async () => {
      const userId = await getOwnerId();
      db.transaction(tx => {
        tx.executeSql(
          'DELETE FROM favorites WHERE id = ? AND userId = ?',
          [id, userId],
          (_, result) => resolve(result),
          (_, error) => reject(error)
        );
      }, reject);
    })();
  });
};

export const isFavorited = async (reviewId) => {
  if (!useSQLite) return isFavoritedFallback(reviewId);
  const userId = await getOwnerId();
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT COUNT(*) as count FROM favorites WHERE reviewId = ? AND userId = ?',
        [reviewId, userId],
        (_, result) => resolve(result.rows._array[0].count > 0),
        (_, error) => reject(error)
      );
    }, reject);
  });
};

export const getMyReviewsCount = async () => {
  if (!useSQLite) {
    // aggregate across per-country AsyncStorage keys (same as getAllMyReviews)
    const all = await getAllMyReviews();
    return all.length;
  }
  const userId = await getOwnerId();
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT COUNT(*) as count FROM reviews WHERE userId = ?',
        [userId],
        (_, result) => resolve(result.rows._array[0].count || 0),
        (_, error) => reject(error)
      );
    }, reject);
  });
};

export const getFavoritesCount = async () => {
  if (!useSQLite) {
    const favs = await getFavoritesFallback();
    return favs.length;
  }
  const userId = await getOwnerId();
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT COUNT(*) as count FROM favorites WHERE userId = ?',
        [userId],
        (_, result) => resolve(result.rows._array[0].count || 0),
        (_, error) => reject(error)
      );
    }, reject);
  });
};

export const updateReview = async (countryId, reviewId, changes = {}) => {
  if (!useSQLite) return reviewStorage.updateReview(countryId, reviewId, changes);
  const userId = await getOwnerId();
  const updatedAt = Date.now();
  return new Promise((resolve, reject) => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT userId FROM reviews WHERE id = ? AND countryId = ?',
        [reviewId, String(countryId).toUpperCase()],
        (_, result) => {
          const row = result.rows._array[0];
          if (!row) return reject(new Error('Review ikke fundet.'));
          if (row.userId !== userId) return reject(new Error('Du kan kun redigere dit eget review.'));

          tx.executeSql(
            'UPDATE reviews SET uniRating = ?, countryRating = ?, title = ?, text = ?, updatedAt = ? WHERE id = ?',
            [
              Number(changes.uniRating) || 0,
              Number(changes.countryRating) || 0,
              String(changes.title || '').trim(),
              String(changes.text || '').trim(),
              updatedAt,
              reviewId,
            ],
            () => resolve(true),
            (_, error) => reject(error)
          );
        },
        (_, error) => reject(error)
      );
    }, reject);
  });
};