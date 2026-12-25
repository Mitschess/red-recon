// Tombol keyboard yang bisa diganti pemain. Kode bawaan dipakai sebagai nama perintah di game.js.
export const AKSI = [
  ['KeyQ', 'Panel', 'Tab bangunan', 'Menampilkan bangunan di panel kanan.'], ['KeyW', 'Panel', 'Tab pertahanan', 'Menampilkan pertahanan dan serangan khusus.'], ['KeyE', 'Panel', 'Tab infanteri', 'Menampilkan infanteri.'], ['KeyR', 'Panel', 'Tab kendaraan dan kapal', 'Menampilkan kendaraan, pesawat, dan kapal.'],
  ['KeyK', 'Panel', 'Perbaiki', 'Memilih bangunan yang mau diperbaiki.'], ['KeyL', 'Panel', 'Jual', 'Memilih bangunan yang mau dijual.'],
  ['KeyD', 'Kontrol', 'Buka atau lipat markas', 'Markas bergerak jadi markas, atau sebaliknya.'], ['KeyS', 'Kontrol', 'Berhenti', 'Menghentikan unit yang dipilih.'], ['KeyG', 'Kontrol', 'Jaga', 'Unit menjaga tempatnya sekarang.'], ['KeyX', 'Kontrol', 'Menyebar', 'Unit menyebar supaya tidak kena satu ledakan.'], ['KeyA', 'Kontrol', 'Serang sambil jalan', 'Unit maju dan melawan siapa pun yang ditemui.'], ['KeyF', 'Kontrol', 'Ikuti', 'Mengikuti unit di bawah kursor.'], ['KeyZ', 'Kontrol', 'Mode rute', 'Klik beberapa titik untuk dilalui berurutan.'], ['KeyU', 'Kontrol', 'Jadikan utama', 'Unit baru keluar dari bangunan yang dipilih.'], ['KeyB', 'Kontrol', 'Tandai lokasi', 'Memberi tanda lokasi ke tim.'],
  ['KeyP', 'Pilihan', 'Pilih semua tempur', 'Semua unit tempur di layar. Dua kali untuk seluruh peta.'], ['KeyT', 'Pilihan', 'Pilih sejenis', 'Unit sejenis di layar. Dua kali untuk seluruh peta.'], ['KeyY', 'Pilihan', 'Pilih veteran', 'Unit yang sudah naik pangkat.'], ['KeyN', 'Pilihan', 'Unit berikutnya', 'Memilih unit berikutnya.'], ['KeyM', 'Pilihan', 'Unit sebelumnya', 'Memilih unit sebelumnya.'],
  ['KeyH', 'Kamera', 'Ke markas', 'Kamera pindah ke markas.'], ['Space', 'Kamera', 'Ke kejadian terakhir', 'Kamera pindah ke kejadian terakhir di radar.'],
  ['KeyV', 'Bicara', 'Bicara ke semua', 'Tahan tombol ini selama bicara. Semua pemain mendengar.'], ['KeyC', 'Bicara', 'Bicara ke tim', 'Tahan tombol ini selama bicara. Hanya timmu yang mendengar.'],
];
// Teks yang sama dalam bahasa Inggris, untuk halaman Options.
export const AKSI_EN = [
  ['KeyQ', 'Panel', 'Buildings tab', 'Shows buildings in the right panel.'],
  ['KeyW', 'Panel', 'Defenses tab', 'Shows defenses and special attacks.'],
  ['KeyE', 'Panel', 'Infantry tab', 'Shows infantry.'],
  ['KeyR', 'Panel', 'Vehicles and ships tab', 'Shows vehicles, aircraft, and ships.'],
  ['KeyK', 'Panel', 'Repair', 'Choose a building to repair.'],
  ['KeyL', 'Panel', 'Sell', 'Choose a building to sell.'],
  ['KeyD', 'Control', 'Deploy or pack up base', 'Turns the mobile base into a base, or back.'],
  ['KeyS', 'Control', 'Stop', 'Stops the selected units.'],
  ['KeyG', 'Control', 'Guard', 'Units guard their current position.'],
  ['KeyX', 'Control', 'Scatter', 'Units spread out so one blast cannot hit them all.'],
  ['KeyA', 'Control', 'Attack move', 'Units advance and fight anyone they meet.'],
  ['KeyF', 'Control', 'Follow', 'Follows the unit under the cursor.'],
  ['KeyZ', 'Control', 'Waypoint mode', 'Click several points to visit in order.'],
  ['KeyU', 'Control', 'Set as primary', 'New units come out of the selected building.'],
  ['KeyB', 'Control', 'Mark location', 'Marks a location for your team.'],
  ['KeyP', 'Selection', 'Select all combat units', 'All combat units on screen. Press twice for the whole map.'],
  ['KeyT', 'Selection', 'Select same type', 'Units of the same type on screen. Press twice for the whole map.'],
  ['KeyY', 'Selection', 'Select veterans', 'Units that have been promoted.'],
  ['KeyN', 'Selection', 'Next unit', 'Selects the next unit.'],
  ['KeyM', 'Selection', 'Previous unit', 'Selects the previous unit.'],
  ['KeyH', 'Camera', 'Go to base', 'Moves the camera to your base.'],
  ['Space', 'Camera', 'Go to last event', 'Moves the camera to the last radar event.'],
  ['KeyV', 'Voice', 'Talk to all', 'Hold this key while talking. Every player hears you.'],
  ['KeyC', 'Voice', 'Talk to team', 'Hold this key while talking. Only your team hears you.'],
];
export const TETAP = [['Ctrl + 1–0', 'Create a group'], ['1–0', 'Select a group, twice to go to it'], ['Shift + 1–0', 'Add a group to the selection'], ['Ctrl + F1–F4, F1–F4', 'Save and open a screen location'], ['Arrows', 'Scroll the screen'], ['Enter, Backspace', 'Chat with all, chat with team'], ['Esc', 'Menu'], ['F11', 'Full screen']];
const PAKEM = new Set(['Escape', 'Enter', 'Backspace', 'F11', 'F1', 'F2', 'F3', 'F4', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'Tab', 'CapsLock']);
let kini = Object.fromEntries(AKSI.map(a => [a[0], a[0]])); try { const s = JSON.parse(localStorage.getItem('rr-tombol') || '{}'); for (const k in kini) if (typeof s[k] === 'string') kini[k] = s[k]; } catch {}
const simpan = () => { try { localStorage.setItem('rr-tombol', JSON.stringify(kini)); } catch {} };
export const tombol = {
  boleh: c => !!c && !PAKEM.has(c) && !/^(Digit|Numpad)\d$/.test(c), kini: k => kini[k],
  // Tombol yang ditekan jadi nama perintah. Yang bukan perintah dikembalikan apa adanya, kecuali kode bawaan yang sudah dipindah.
  terjemah(c) { for (const k in kini) if (kini[k] === c) return k; return c in kini ? '' : c; },
  pasang(k, c) { let lepas = null; for (const q in kini) if (q !== k && kini[q] === c) { kini[q] = ''; lepas = q; } kini[k] = c; simpan(); return lepas; },
  bawaan() { for (const k in kini) kini[k] = k; simpan(); },
  nama: c => !c ? 'None' : { Space: 'Space', Delete: 'Del', Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`' }[c] || c.replace(/^Key/, ''),
  label: k => tombol.nama(kini[k]),
};
