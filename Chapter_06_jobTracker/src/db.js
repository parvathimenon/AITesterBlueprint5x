import { openDB } from 'idb';

const DB_NAME = 'job-tracker';
const JOBS = 'jobs';
const RESUMES = 'resumes';

// v1: jobs. v2: adds resumes (existing v1 data is kept).
const dbPromise = openDB(DB_NAME, 2, {
  upgrade(db, oldVersion) {
    if (oldVersion < 1) db.createObjectStore(JOBS, { keyPath: 'id' });
    if (oldVersion < 2) db.createObjectStore(RESUMES, { keyPath: 'id' });
  }
});

export const getAllJobs = async () => (await dbPromise).getAll(JOBS);
export const saveJob = async (job) => (await dbPromise).put(JOBS, job);
export const deleteJob = async (id) => (await dbPromise).delete(JOBS, id);

async function replaceStore(name, items) {
  const db = await dbPromise;
  const tx = db.transaction(name, 'readwrite');
  await tx.store.clear();
  for (const x of items) await tx.store.put(x);
  await tx.done;
}
export const replaceAllJobs = (jobs) => replaceStore(JOBS, jobs);

export const getAllResumes = async () => (await dbPromise).getAll(RESUMES);
export const saveResume = async (r) => (await dbPromise).put(RESUMES, r);
export const deleteResume = async (id) => (await dbPromise).delete(RESUMES, id);
export const replaceAllResumes = (list) => replaceStore(RESUMES, list);
