import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  Unsubscribe,
} from 'firebase/firestore';
import { DiscLetter, QuizMode, TestRecord } from '../types/disc';
import {
  db,
  handleFirestoreError,
  MAX_EMAIL_LENGTH,
  MAX_PHOTO_URL_LENGTH,
  OperationType,
  sanitizeBgId,
  sanitizeDisplayName,
  sanitizeId,
  ValidBgId,
} from './firebase';

export interface CloudUserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  selectedBgId: ValidBgId;
}

const VALID_DISC: DiscLetter[] = ['D', 'I', 'S', 'C'];

function clampPct(value: number): number {
  const num = Number.isFinite(value) ? Math.round(value) : 0;
  return Math.max(0, Math.min(100, num));
}

export async function ensureUserProfile(
  user: User,
  preferredName?: string,
  preferredBgId?: string
): Promise<CloudUserProfile | null> {
  if (!user.uid || !user.email || !user.emailVerified) {
    return null;
  }

  const uid = sanitizeId(user.uid);
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const email = user.email.trim().slice(0, MAX_EMAIL_LENGTH);
  const photoURL = user.photoURL ? user.photoURL.trim().slice(0, MAX_PHOTO_URL_LENGTH) : '';

  if (existingSnap.exists()) {
    const data = existingSnap.data();
    return {
      uid,
      displayName: sanitizeDisplayName(data.displayName || user.displayName),
      email: typeof data.email === 'string' ? data.email : email,
      photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
      selectedBgId: sanitizeBgId(data.selectedBgId),
    };
  }

  const displayName = sanitizeDisplayName(preferredName || user.displayName);
  const selectedBgId = sanitizeBgId(preferredBgId);

  const payload: Record<string, unknown> = {
    uid,
    displayName,
    email,
    selectedBgId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (photoURL) {
    payload.photoURL = photoURL;
  }

  try {
    await setDoc(userRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    uid,
    displayName,
    email,
    photoURL: photoURL || undefined,
    selectedBgId,
  };
}

export async function updateUserPreferences(
  user: User,
  displayName: string,
  selectedBgId: string
): Promise<void> {
  if (!user.uid || !user.email || !user.emailVerified) return;

  const uid = sanitizeId(user.uid);
  const path = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  const cleanName = sanitizeDisplayName(displayName || user.displayName);
  const cleanBg = sanitizeBgId(selectedBgId);
  const email = user.email.trim().slice(0, MAX_EMAIL_LENGTH);
  const photoURL = user.photoURL ? user.photoURL.trim().slice(0, MAX_PHOTO_URL_LENGTH) : '';

  const updatePayload: Record<string, unknown> = {
    displayName: cleanName,
    email,
    selectedBgId: cleanBg,
    updatedAt: serverTimestamp(),
  };

  if (photoURL) {
    updatePayload.photoURL = photoURL;
  }

  try {
    await updateDoc(userRef, updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveAssessmentToCloud(
  user: User,
  record: TestRecord,
  selectedBgId: string
): Promise<TestRecord> {
  const uid = sanitizeId(user.uid);
  const assessmentId = sanitizeId(record.id);
  const path = `users/${uid}/assessments/${assessmentId}`;

  const dominant: DiscLetter = VALID_DISC.includes(record.dominant) ? record.dominant : 'D';
  const secondary: DiscLetter = VALID_DISC.includes(record.secondary) ? record.secondary : 'I';
  const mode: QuizMode = record.mode === 'standard' ? 'standard' : 'beginner';
  const cleanName = sanitizeDisplayName(record.name || user.displayName);
  const cleanBg = sanitizeBgId(selectedBgId);
  const cleanDate = (record.date || new Date().toISOString()).slice(0, 40);

  const pctD = clampPct(record.pct.D);
  const pctI = clampPct(record.pct.I);
  const pctS = clampPct(record.pct.S);
  const pctC = clampPct(record.pct.C);

  const docRef = doc(db, 'users', uid, 'assessments', assessmentId);
  try {
    await setDoc(docRef, {
      id: assessmentId,
      ownerId: uid,
      name: cleanName,
      date: cleanDate,
      dominant,
      secondary,
      pctD,
      pctI,
      pctS,
      pctC,
      mode,
      selectedBgId: cleanBg,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    ...record,
    id: assessmentId,
    name: cleanName,
    date: cleanDate,
    dominant,
    secondary,
    pct: { D: pctD, I: pctI, S: pctS, C: pctC },
    mode,
  };
}

export async function deleteAssessmentFromCloud(
  uid: string,
  assessmentId: string
): Promise<void> {
  const cleanUid = sanitizeId(uid);
  const cleanId = sanitizeId(assessmentId);
  const path = `users/${cleanUid}/assessments/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'users', cleanUid, 'assessments', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeUserAssessments(
  uid: string,
  onRecords: (records: TestRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const cleanUid = sanitizeId(uid);
  const path = `users/${cleanUid}/assessments`;
  const q = query(
    collection(db, 'users', cleanUid, 'assessments'),
    where('ownerId', '==', cleanUid),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const records: TestRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: typeof d.id === 'string' ? d.id : docSnap.id,
          name: typeof d.name === 'string' ? d.name : 'Participante',
          date: typeof d.date === 'string' ? d.date : new Date().toISOString(),
          dominant: VALID_DISC.includes(d.dominant) ? d.dominant : 'D',
          secondary: VALID_DISC.includes(d.secondary) ? d.secondary : 'I',
          pct: {
            D: clampPct(Number(d.pctD ?? 0)),
            I: clampPct(Number(d.pctI ?? 0)),
            S: clampPct(Number(d.pctS ?? 0)),
            C: clampPct(Number(d.pctC ?? 0)),
          },
          mode: d.mode === 'standard' ? 'standard' : 'beginner',
        };
      });

      records.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
      onRecords(records);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}
