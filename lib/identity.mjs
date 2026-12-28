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
/** الحصص التدريبية التي يرتبها المشترك */
export const MAX_SESSIONS = 400000;
export const readSessions = (id) => store().get(`${id}-sessions.json`, { type: 'json' });
export const saveSessions = (id, data) => store().setJSON(`${id}-sessions.json`, data);
/** رسومات المشترك من شرحه */
export const MAX_DRAWINGS = 900000;
export const readDrawings = (id) => store().get(`${id}-drawings.json`, { type: 'json' });
export const saveDrawings = (id, data) => store().setJSON(`${id}-drawings.json`, data);
/** آخر طلب رسم لكل مشترك، وعدد طلباته اليوم */
export const readJob = (id) => store().get(`${id}-job.json`, { type: 'json' });
export const saveJob = (id, data) => store().setJSON(`${id}-job.json`, data);
export const dropIdentity = (id) => Promise.all(['', '-notes', '-sessions', '-drawings', '-job'].map((k) => store().delete(`${id}${k}.json`)));
