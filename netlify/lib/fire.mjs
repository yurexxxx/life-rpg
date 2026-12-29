// З’єднання з Firebase. Браузер до бази не звертається ніколи, це робить лише сервер.
// Щоб перейти на іншу базу, досить замінити цей файл і запити в api.mjs, push.mjs та nightly.mjs.
import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, initializeFirestore } from 'firebase-admin/firestore';
import { createHash } from 'node:crypto';

export const env = k => globalThis.Netlify?.env.get(k) ?? process.env[k];
const LOCAL = () => !!process.env.FIRESTORE_EMULATOR_HOST;
export const live = () => LOCAL() || !!env('FIREBASE_SERVICE_ACCOUNT');

let kit;
export function fire() {
  if (kit) return kit;
  const raw = env('FIREBASE_SERVICE_ACCOUNT'), app = getApps()[0] ?? initializeApp(LOCAL() ? { projectId: process.env.GCLOUD_PROJECT || 'demo-rpg' } : { credential: cert(JSON.parse(raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8'))) });
  return kit = { app, auth: getAuth(app), db: initializeFirestore(app, LOCAL() ? {} : { preferRest: true }) }; // REST швидше стартує у функціях
}
export { FieldValue };

export class Fail extends Error { constructor(code, status = 400) { super(code); this.status = status; } }
export const reply = (x, status = 200) => Response.json(x, { status, headers: { 'cache-control': 'no-store' } });
export const hash = x => createHash('sha256').update(x).digest('hex');

// Хто звертається. Токен підписує Firebase, підробити його без ключа не можна.
export async function who(req) {
  const t = req.headers.get('authorization')?.match(/^Bearer (.{20,4000})$/)?.[1]; if (!t) throw new Fail('auth', 401);
  try { return await fire().auth.verifyIdToken(t); } catch { throw new Fail('auth', 401); }
}
export async function json(req, max) {
  if (!req.headers.get('content-type')?.startsWith('application/json')) throw new Fail('json', 415);
  const raw = await req.text(); if (raw.length > max) throw new Fail('size', 413);
  let b; try { b = JSON.parse(raw); } catch { throw new Fail('json'); } if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Fail('json'); return b;
}
export async function guard(name, f) {
  try { return live() ? await f() : reply({ error: 'off' }, 503); } catch (e) {
    if (e instanceof Fail) return reply({ error: e.message }, e.status);
    console.error(name, e?.code ?? e?.name, String(e?.message).slice(0, 160)); // без даних гравця
    return reply({ error: e?.code === 8 || e?.code === 'resource-exhausted' ? 'quota' : 'server' }, 503);
  }
}

/* Вік. MIN: молодшим акаунт не створюємо. OPEN: з якого віку відкриті рейтинг і ШІ. Обидва числа також у account.js. */
export const MIN = 12, OPEN = 13;
export const band = age => age < 13 ? 12 : age < 16 ? 13 : age < 18 ? 16 : 18;
// Точний вік не зберігаємо, лише групу й дату запису. Через рік 12-річний точно має 13.
export const open = p => p.age.a >= OPEN || Date.now() - p.age.on > 366 * 864e5;
