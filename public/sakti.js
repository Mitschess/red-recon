// Raksasa, monster perang, pahlawan, dan kendaraan fiksi. Dimiliki semua negara, dengan nama dan rupa masing-masing. Dipakai server dan klien, digabung di data.js.
//   raksasa  hanya ada kalau pilihan "Titans and monsters" menyala. dari: bangunan tempat ia dirakit. tinggi: tinggi badan dalam petak
//   jago     kemampuan pahlawan, dijalankan jagoan.js. jeda: detik sampai bisa dipakai lagi. jauh: jarak lempar dari badannya, r: luasnya
export const SENJATA_SAKTI = {
  titan: { m: [1, 1.1, 1, 1.2, 0, 1, 0], v: 26, cakram: 1.5 }, tebas: { m: [1.4, 1.2, 1.1, 1.1, 0, .5, 0], v: 60, cakram: 1.3 }, hentak: { m: [1.5, 1.2, .95, 1.4, 0, .4, 0], v: 60, cakram: 1.7 }, napas: { m: [1.7, 1.05, .62, 1.2, 0, .6, 0], v: 11, cakram: .9 },
  sengat: { m: [.6, 1.3, 1.4, 1, 0, .7, 0], v: 40 }, sukma: { m: [1.2, 1, .9, .9, .6, .8, 0], v: 90 }, plasmaH: { m: [.7, 1.1, 1, .8, 0, .9, 0], v: 15, cakram: .5 }, singular: { m: [.9, .8, .6, .8, 0, .6, 0], v: 7, cakram: 1.6, lengkung: 1 },
};
export const PERAN_SAKTI = {
  hover: { tab: 'veh', nama: 'Hover tank', harga: 1500, hp: 620, laju: 2.7, lihat: 8, zirah: 'ringan', rad: .48, amfibi: 1, melayang: 1, w: 'plasmaH', jarak: 7, dmg: 105, jeda: 1.9, syarat: ['pabrik', 'lab'], ket: 'Floats over land and water alike and throws bolts of plasma. Fast, but thin-skinned.' },
  meka: { tab: 'veh', nama: 'Combat walker', harga: 1350, hp: 820, laju: 1.6, lihat: 8, zirah: 'ringan', rad: .4, tinggi: 1.1, w: 'kanon30', jarak: 6.5, dmg: 26, jeda: .3, w2: { w: 'sam', jarak: 7.5, dmg: 48, jeda: 1.6 }, takTergilas: 1, syarat: ['pabrik', 'radar'], ket: 'A two-legged war machine with rotary cannons and shoulder missiles for aircraft. Good against nearly everything light.' },
  grav: { tab: 'veh', nama: 'Gravity cannon', harga: 2100, hp: 420, laju: 1.5, lihat: 7, zirah: 'ringan', rad: .48, w: 'singular', jarak: 12.5, min: 3, dmg: 95, jeda: 6, efek: { k: 'lubang', r: 2.7, v: 1.2, l: 2 }, syarat: ['pabrik', 'lab'], ket: 'Lobs a tiny black hole that drags everyone nearby into one spot. Follow up with something that explodes.' },
  buas: { tab: 'veh', nama: 'War beast', harga: 4600, hp: 4300, laju: 1.9, lihat: 9, zirah: 'berat', rad: .85, ruang: 99, gilas: 1, tinggi: 1.9, raksasa: 1, dari: 'tempa', w: 'hentak', jarak: 1.7, dmg: 250, jeda: 1.3, efek: { k: 'dorong', v: 1.2, l: 1 }, terjang: 1.5, regen: .008, kebal: 1, syarat: ['tempa'], batas: 2, ket: 'A monster that charges in, throws tanks around, and heals when left alone. You can have two.' },
  titan: { tab: 'veh', nama: 'War titan', harga: 8500, hp: 8200, laju: .95, lihat: 11, zirah: 'berat', rad: 1.05, ruang: 99, gilas: 1, tahan: .75, tinggi: 3.3, raksasa: 1, dari: 'tempa', w: 'titan', jarak: 9, dmg: 215, jeda: 1.9, w2: { w: 'sam', jarak: 10, dmg: 120, jeda: 1.3 }, meledak: { r: 3.4, dmg: 320 }, kebal: 1, syarat: ['tempa', 'lab'], batas: 1, ket: 'A walking fortress as tall as a tower. Everyone knows when you build one. Its reactor blows up when it falls, so keep your distance.' },
  pahlawan: { tab: 'inf', nama: 'Hero', harga: 2200, hp: 1100, laju: 1.9, lihat: 9, zirah: 'inf', rad: .26, tinggi: .8, regen: .02, takTergilas: 1, kebal: 1, belajar: 2, tahan: .6, w: 'komando', jarak: 6, dmg: 34, jeda: .35, syarat: ['barak', 'radar'], batas: 1, ket: 'A legend of your nation.' },
};
// Kemampuan pahlawan. ke: dipakai di tempat kursor, bukan di sekitar badannya.
export const JAGO = {
  seru: { nama: 'Battle Cry', jeda: 45, r: 7, l: 10, ket: 'For 10 seconds everyone within 7 tiles moves and reloads much faster and takes 40% less damage.' },
  lompat: { nama: 'Meteor Leap', jeda: 28, ke: 1, jauh: 9, r: 2.2, dmg: 340, ket: 'Leaps up to 9 tiles to the cursor and lands with a crushing shockwave.' },
  orbit: { nama: 'Orbital Lance', jeda: 60, ke: 1, jauh: 14, r: 2, dmg: 640, ket: 'Calls a beam from orbit onto the cursor, up to 14 tiles away.' },
  bekap: { nama: 'Deep Freeze', jeda: 50, ke: 1, jauh: 9, r: 3.6, l: 4.5, ket: 'Locks every enemy around the cursor in place for 4 seconds.' },
  panggil: { nama: 'Call to Arms', jeda: 60, n: 4, maks: 8, ket: 'Four free soldiers rush to the hero. Up to eight can serve at once.' },
  badai: { nama: 'Chain Storm', jeda: 32, ke: 1, jauh: 8, n: 10, r: 3.6, dmg: 190, ket: 'A bolt of lightning that jumps through up to ten enemies.' },
  pulih: { nama: 'Nanite Swarm', jeda: 40, r: 6, v: .45, ket: 'Repairs every friendly vehicle and building within 6 tiles by 45%.' },
  bayang: { nama: 'Ghost Protocol', jeda: 35, l: 12, ket: 'Invisible for 12 seconds, even while shooting, and moves and fires faster.' },
  rasuk: { nama: 'Possession', jeda: 55, ke: 1, jauh: 8, r: 2.4, n: 2, ket: 'Up to two enemy units at the cursor join you for good. Giants, heroes, and aircraft resist.' },
  kawah: { nama: 'Spore Eruption', jeda: 40, ke: 1, jauh: 9, r: 3, dmg: 180, l: 10, zona: 26, ket: 'The ground bursts open and leaves a poison pit for 10 seconds.' },
};
const T = {   // rupa raksasa: yang berubah dari dasarnya
  titan1: {}, titan2: { hp: 9000, laju: .8, w: 'raksasa', jarak: 13, min: 2.5, dmg: 165, jeda: 5.5, salvo: 2, rapat: .4, muat: 8, lubang: 1, ket: 'A fortress on four legs with siege guns. Eight infantry can ride inside and shoot out of it. Its reactor blows up when it falls, so keep your distance.' },
  titan3: { hp: 7600, laju: 1.45, w: 'tebas', jarak: 2.4, dmg: 430, jeda: 1.25, terjang: 1.4, w2: { w: 'laser', jarak: 9, dmg: 70, jeda: .8 }, ket: 'A giant duelist with a blade as long as a tank. Runs at its target and cuts through whole columns. A laser keeps aircraft away.' },
};
const M = {
  buas1: {}, buas2: { w: 'napas', jarak: 4.4, dmg: 88, jeda: .45, efek: { k: 'zona', z: 'api', r: 1.1, l: 4, dmg: 20 }, terjang: 0, ket: 'A giant armored lizard that breathes fire and sets the ground ablaze. Heals when left alone. You can have two.' },
  buas3: { hp: 3900, laju: 2.2, w: 'sengat', jarak: 3, dmg: 400, jeda: 1.9, efek: { k: 'zona', z: 'racun', r: 1.3, l: 5, dmg: 18 }, terjang: 1.3, siluman: 2.5, ket: 'A giant steel scorpion that hides under the ground until it strikes. Its sting goes through any armor. You can have two.' },
};
const P = { // pahlawan: rupa, senjata
  pah1: { w: 'komando', jarak: 6, dmg: 36, jeda: .35 }, pah2: { w: 'laser', jarak: 6.5, dmg: 62, jeda: .8 }, pah3: { w: 'tebas', jarak: 1.5, dmg: 150, jeda: .8, laju: 2.5, terjang: 1.3 }, pah4: { w: 'relgun', jarak: 11, dmg: 260, jeda: 2.6, efek: { k: 'tembus', v: .7 }, hp: 800 }, pahn: { w: 'sukma', jarak: 6.5, dmg: 95, jeda: .9, efek: { k: 'sedot', v: .5 } }, paho: { w: 'tebas', jarak: 1.6, dmg: 170, jeda: .8, laju: 2.3, terjang: 1.4, hp: 1400 },
};
//        titan                              monster                          pahlawan                              kemampuan   melayang, meka, gravitasi
const N = {
  us: [1, 'Colossus of Liberty', 1, 'Iron Mastodon', 1, 'Commander Hale', 'orbit', 'M12 Skimmer', 'Ironclad', 'Sinkhole'],
  ru: [2, 'Svyatogor', 1, 'Mamont', 1, 'Major Zorin', 'seru', 'Buran', 'Kentavr', 'Omut'],
  cn: [3, 'Xingtian', 2, 'Nian', 3, 'General Lian', 'lompat', 'Cloud Tiger', 'Terracotta', 'Heavy Star'],
  de: [1, 'Barbarossa', 1, 'Wollhorn', 2, 'Doktor Adler', 'pulih', 'Schwebepanzer', 'Eisenritter', 'Schwarzstern'],
  fr: [1, 'Charlemagne', 1, 'Mammouth', 1, 'Capitaine Moreau', 'lompat', 'Mistral G', 'Gargouille', 'Abîme'],
  gb: [1, 'Gogmagog', 1, 'Royal Tusker', 4, 'Agent Blackwood', 'bayang', 'Kestrel', 'Green Knight', 'Maelstrom'],
  it: [1, 'Augustus', 1, 'Elefante di Ferro', 3, 'Contessa Ferro', 'bekap', 'Aliante', 'Gladiatore', 'Vortice'],
  jp: [3, 'Susanoo', 2, 'Orochi', 3, 'Kagemaru', 'lompat', 'Type 30 Hayate', 'Oni', 'Kuroana'],
  kr: [3, 'Cheonwang', 2, 'Imugi', 2, 'Captain Seo', 'panggil', 'K5 Baram', 'Haetae', 'Geomeun Byeol'],
  in: [2, 'Meru', 3, 'Vrishchika', 3, 'Rani Kavya', 'badai', 'Garuda', 'Yantra', 'Shunya'],
  tr: [2, 'Tepegöz', 3, 'Akrep', 2, 'Demir Usta', 'pulih', 'Rüzgar', 'Yeniçeri', 'Girdap'],
  sa: [2, 'Al Jabbar', 3, 'Aqrab', 1, 'Emir Rashid', 'orbit', 'Sarab', 'Al Haris', 'Al Hawiya'],
  id: [3, 'Gatotkaca', 2, 'Komodo Rex', 4, 'Srikandi', 'bayang', 'Garuda Laut', 'Bima', 'Batara Kala'],
  au: [3, 'Southern Cross', 2, 'Megalania', 4, 'Dusty Callahan', 'panggil', 'Mirage Runner', 'Bunyip', 'Black Billabong'],
  ca: [1, 'Maple Colossus', 1, 'Yukon Mammoth', 1, 'Sergeant Frost', 'bekap', 'Aurora', 'Sasquatch', 'Deep Winter'],
  br: [2, 'Mapinguari', 3, 'Tityus', 3, 'Capitã Onça', 'lompat', 'Beija-flor', 'Curupira', 'Boiúna'],
  ar: [2, 'Patagón', 3, 'Alacrán', 1, 'Comandante Luna', 'seru', 'Pampero', 'Centinela', 'Remolino'],
  mx: [2, 'Quinametzin', 3, 'Centruro', 3, 'El Relámpago', 'badai', 'Colibrí', 'Tecuani', 'Cenote'],
  za: [2, 'Inkosi', 3, 'Skerpioen', 2, 'Nomvula', 'panggil', 'Springbok', 'Ndlovu', 'Kimberley'],
};
// Keterangan pahlawan disusun dari senjatanya dan kemampuannya.
const GAYA_P = { komando: 'A rapid-fire plasma pistol.', laser: 'Cuts through armor with a laser.', tebas: 'Charges in with blades drawn.', relgun: 'A railgun that shoots through everyone in line.', sukma: 'Drains life from a distance.' };
const jago = (k, x) => ({ jago: { k, ...JAGO[k] }, ...x, ket: `${GAYA_P[x.w]} Press D for ${JAGO[k].nama}: ${JAGO[k].ket}` }), out = {};
for (const k in PERAN_SAKTI) PERAN_SAKTI[k].sakti = 1;
for (const k in N) { const [t, tn, m, mn, p, pn, j, h, w, g] = N[k]; out[k] = { titan: [tn, 'titan' + t, 1, T['titan' + t]], buas: [mn, 'buas' + m, 1, M['buas' + m]], pahlawan: [pn, 'pah' + p, 1, jago(j, P['pah' + p])], hover: [h, 'hover', 1], meka: [w, 'meka', 1], grav: [g, 'grav', 1] }; }
out.nx = {
  titan: ['The Hollow King', 'nxtitan', 1, { hp: 7600, w: 'sukma', jarak: 9.5, dmg: 190, jeda: 1.5, efek: { k: 'rantai', n: 3, r: 3.2, v: .7 }, teror: { r: 6, n: 3, l: 2, tiap: 11 }, ket: 'A dead god carried by its own will. Its gaze jumps from victim to victim, and soldiers near it freeze in terror. Its core blows up when it falls.' }],
  buas: ['Grave Hydra', 'nxbuas', 1, { w: 'sukma', jarak: 4.5, dmg: 95, jeda: 1.1, banyak: 3, efek: { k: 'sedot', v: .5 }, terjang: 0, regen: .014, ket: 'Three heads, three targets at once. Drinks life with every bite and grows back quickly. You can have two.' }],
  pahlawan: ['Lady Morwen', 'pahn', 1, jago('rasuk', P.pahn)], hover: null, meka: ['Ossuary', 'nxmeka', 1, { w: 'remuk', dmg: 42, jeda: .6 }], grav: ['Null Star', 'nxgrav', 1],
};
out.ov = {
  titan: ['Abyssal Mother', 'ovtitan', 1, { hp: 9000, w: 'asam', jarak: 9, dmg: 265, jeda: 2, salvo: 3, efek: { k: 'zona', z: 'racun', r: 1.6, l: 6, dmg: 20 }, lahir: { t: 'inf', tiap: 14, maks: 6 }, ket: 'The queen of the deep. Spits lakes of acid and gives birth to free soldiers while she walks. She bursts when she dies.' }],
  buas: ['Burrow Leviathan', 'ovbuas', 1, { w: 'hentak', jarak: 2, dmg: 290, jeda: 1.5, efek: { k: 'tarik', v: 1.2, l: 1 }, siluman: 2.5, ket: 'A worm the size of a train. Travels unseen under the ground and swallows what stands above. You can have two.' }],
  pahlawan: ['Prince Xhul', 'paho', 1, jago('kawah', P.paho)], hover: null, meka: ['Reef Stalker', 'ovmeka', 1, { w: 'denyut', dmg: 30, jeda: .4 }], grav: ['Void Bladder', 'ovgrav', 1],
};
export const NAMA_SAKTI = out;
export const BANGUNAN_SAKTI = { tempa: { tab: 'bld', nama: 'Titan forge', w: 3, h: 3, harga: 3500, hp: 1700, lihat: 6, listrik: -150, raksasa: 1, syarat: ['lab'], ket: 'The only place big enough to build war beasts and war titans.' } };
