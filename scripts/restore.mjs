// Повернути гравця з нічної копії. Приклад: node scripts/restore.mjs <uid> 2026-12-28        лише показати, що в копії
//                                            node scripts/restore.mjs <uid> 2026-12-28 --yes  записати її в базу
// Потрібні змінні FIREBASE_SERVICE_ACCOUNT, NETLIFY_SITE_ID і NETLIFY_AUTH_TOKEN. Ключі тримай у себе, у Git їм не місце.
import { getStore } from '@netlify/blobs';
import { FieldValue, fire } from '../netlify/lib/fire.mjs';
import { find } from '../netlify/functions/nightly.mjs';

const [uid, day = '9999', yes] = process.argv.slice(2); if (!uid) { console.log('Вкажи uid гравця'); process.exit(1); }
const got = await find(uid, day, getStore({ name: 'backup', siteID: process.env.NETLIFY_SITE_ID, token: process.env.NETLIFY_AUTH_TOKEN }));
if (!got) { console.log('Такого гравця в копіях немає'); process.exit(1); }
const s = JSON.parse(got.data.s); console.log(`Копія ${got.day ?? ''}: ${s.name || 'без імені'}, ${s.xp} XP, квестів ${s.total}, серія ${s.streak}`);
if (yes === '--yes') { await fire().db.collection('players').doc(uid).update({ s: got.data.s, rev: FieldValue.increment(1), upd: Date.now() }); console.log('Записано. Гра забере стан під час наступної синхронізації.'); }
