import { getStore } from '@netlify/blobs';

/** هوية الفريق التي يبنيها كل مشترك، محفوظة برقم كوده. */
export const MAX = 60000;
const store = () => getStore({ name: 'identities', consistency: 'strong' });
export const readIdentity = (id) => store().get(`${id}.json`, { type: 'json' });
export const saveIdentity = (id, data) => store().setJSON(`${id}.json`, data);
/** تعديلات المشترك على صفحة الخطط */
export const MAX_NOTES = 400000;
export const readNotes = (id) => store().get(`${id}-notes.json`, { type: 'json' });
export const saveNotes = (id, data) => store().setJSON(`${id}-notes.json`, data);
export const dropIdentity = (id) => Promise.all([store().delete(`${id}.json`), store().delete(`${id}-notes.json`)]);
