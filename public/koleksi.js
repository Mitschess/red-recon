// Peta buatan yang tersimpan di komputer ini, dan peta yang diterima dari host ruang.
import { rapikanPeta } from '/peta.js';
const KUNCI = 'rr-peta'; let ingat = null; export const petaTeman = new Map();
export function muatPeta() { if (!ingat) { try { ingat = JSON.parse(localStorage.getItem(KUNCI) || '[]').map(rapikanPeta).filter(Boolean); } catch { ingat = []; } } return [...ingat]; }
export function simpanPeta(l) { try { localStorage.setItem(KUNCI, JSON.stringify(l)); ingat = [...l]; return true; } catch { return false; } }
export function terimaPeta(q) { const r = rapikanPeta(q); if (r) { if (petaTeman.size > 30) petaTeman.clear(); petaTeman.set(q.id, r); } }
