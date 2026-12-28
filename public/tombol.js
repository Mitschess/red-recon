// Tombol keyboard yang bisa diganti pemain. Kode bawaan dipakai sebagai nama perintah di game.js.
export const AKSI = [
  ['KeyQ', 'Panel', 'Buildings tab', 'Shows buildings in the right panel.'],
  ['KeyW', 'Panel', 'Defenses tab', 'Shows defenses and special attacks.'],
  ['KeyE', 'Panel', 'Infantry tab', 'Shows infantry.'],
  ['KeyR', 'Panel', 'Vehicles and ships tab', 'Shows vehicles, aircraft, and ships.'],
  ['KeyI', 'Panel', 'Research tab', 'Shows upgrades and doctrines.'],
  ['KeyK', 'Panel', 'Repair', 'Choose a building to repair.'],
  ['KeyL', 'Panel', 'Sell', 'Choose a building to sell.'],
  ['KeyD', 'Control', 'Deploy, dig in, unload, or hero ability', 'Deploys the mobile base, uses a hero ability at the cursor, makes infantry dig in behind sandbags, or unloads a building or transport. With Shift, a transport unloads once it arrives.'],
  ['KeyS', 'Control', 'Stop', 'Stops the selected units.'],
  ['KeyG', 'Control', 'Guard', 'Units guard their position. With the cursor on a friendly unit or building, they escort and protect it.'],
  ['KeyX', 'Control', 'Scatter', 'Units spread out so one blast cannot hit them all.'],
  ['KeyA', 'Control', 'Attack move', 'Units advance and fight anyone they meet.'],
  ['KeyF', 'Control', 'Follow', 'Follows the unit under the cursor.'],
  ['KeyZ', 'Control', 'Route and patrol', 'Click several points to visit in order. Click the first point again to repeat the route forever.'],
  ['KeyU', 'Control', 'Set as primary', 'All new units come out of the selected building. Same as double-clicking it.'],
  ['KeyB', 'Control', 'Mark location', 'Marks a location for your team.'],
  ['KeyO', 'Control', 'Allied help', 'Send money or units to an ally, or ask your team for money and troops.'],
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
export { AKSI as AKSI_EN };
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
