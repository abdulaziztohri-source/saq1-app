import { getStore } from '@netlify/blobs';

/** هوية الفريق التي يبنيها كل مشترك، محفوظة برقم كوده. */
export const MAX = 60000;
const store = () => getStore({ name: 'identities', consistency: 'strong' });
export const readIdentity = (id) => store().get(`${id}.json`, { type: 'json' });
export const saveIdentity = (id, data) => store().setJSON(`${id}.json`, data);
export const dropIdentity = (id) => store().delete(`${id}.json`);
