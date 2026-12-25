# Red Recon

Game strategi waktu nyata (RTS) modern dengan kontrol seperti Yuri's Revenge. 19 negara G20 dengan persenjataan aslinya, darat, udara, dan laut, ditambah dua pihak khayalan berteknologi aneh. Bisa sendirian melawan komputer, atau sampai 8 pemain lewat LAN dan kode room.

## Menjalankan

Unduh dari halaman **Releases** di repo ini. Windows 10 atau 11, 64-bit.

- **`Pasang Red Recon.exe`**: installer. Memasang game untuk akun Windows ini tanpa izin admin, membuat pintasan di menu Start dan desktop, dan bisa dihapus dari Setelan Windows > Aplikasi.
- **`Red Recon.exe`**: tanpa dipasang, cukup satu berkas ini. Salin ke PC teman, klik dua kali, langsung main. Tidak perlu memasang Node.js.
- **`main.bat`**: menjalankan dari kode sumber. Butuh Node.js.

Kedua berkas belum bertanda tangan digital, jadi Windows SmartScreen bisa memberi peringatan saat pertama dibuka di PC lain.

Game terbuka layar penuh dengan intro logo. Klik atau tekan tombol apa saja untuk melewatinya. **F11** atau **Options > Graphics > Display mode** mengganti layar penuh dan jendela. Intro bisa dimatikan di **Options > Gameplay**.

Saat pertama dibuka, Windows bisa bertanya soal firewall. Pilih **Izinkan** untuk jaringan pribadi, kalau tidak, teman satu Wi-Fi tidak bisa masuk.

Semua pemain harus memakai versi game yang sama.

## Main bareng

1. Host: **Network** (satu Wi-Fi) atau **Internet** (beda jaringan), lalu **Create room**. Muncul kode 5 huruf.
2. Teman: buka menu yang sama, pilih room dari daftar atau ketik kodenya.
3. Host memilih peta. Jumlah pemain ikut peta, jadi untuk lebih dari 4 orang pilih peta 8 pemain dulu, baru teman masuk.

| Muat | Peta |
|---|---|
| 2 | Selat Karang, Danau Beku, Padang Baja, Ngarai Merah |
| 4 | Empat Penjuru, Pusaran Arus, Cincin Api, Benteng Gurun, Kepulauan Rempah, Lembah Salju |
| 8 | Perang Dunia, Laut Tengah, Gurun Raya, Kutub Utara |

Ada juga peta acak. Tempat kosong bisa diisi komputer. Pemain yang putus bisa masuk lagi ke pasukannya; kalau lebih dari 45 detik, komputer memegang pasukannya sementara.

Kode internet memakai layanan gratis Cloudflare Tunnel dan ntfy.sh, jadi host perlu internet.

## Chat dan voice

- **Chat**: di lobi ada kotaknya. Di pertandingan, **Enter** untuk semua dan **Backspace** untuk tim.
- **Voice**: tekan **V** sekali untuk menyalakan mikrofon (izinnya diminta sekali). Setelah itu tahan **V** untuk bicara ke semua, atau **C** ke tim saja. Tombol mikrofon di layar bisa ditahan, atau diklik supaya terus menyala.
- **Options > Voice chat**: mode selalu aktif, pilihan mikrofon, volume, dan membisukan pemain tertentu.
- Suara lewat komputer host, tidak direkam, dan alamat IP pemain tidak dibuka ke pemain lain. Pakai headset supaya suara game tidak ikut masuk.
- Di browser, mikrofon hanya bisa dipakai lewat alamat https (tautan internet) atau di komputer host. Di aplikasinya selalu bisa.

## Tombol

Semua bisa diganti di **Options > Keyboard**.

| Tombol | Fungsi |
|---|---|
| Q | Tab bangunan |
| W | Tab pertahanan |
| E | Tab infanteri |
| R | Tab kendaraan dan kapal |
| K | Perbaiki |
| L | Jual |
| D | Buka atau lipat markas |
| S | Berhenti |
| G | Jaga |
| X | Menyebar |
| A | Serang sambil jalan |
| F | Ikuti |
| Z | Mode rute |
| U | Jadikan utama |
| B | Tandai lokasi |
| P | Pilih semua tempur |
| T | Pilih sejenis |
| Y | Pilih veteran |
| N | Unit berikutnya |
| M | Unit sebelumnya |
| H | Ke markas |
| Spasi | Ke kejadian terakhir |
| V (tahan) | Bicara ke semua |
| C (tahan) | Bicara ke tim |

## Grafik

**Options > Graphics**: Low, Medium, High (awal), Very high, Ultra realistic. Tiap bagian juga bisa diatur sendiri. Perubahan detail model berlaku setelah game dibuka ulang.

Hasil ukur di RTX 3050 Laptop, 1920x1080, 180 unit bertempur di layar: Low sampai High 60 fps, Very high 43 fps, Ultra realistic 33 fps.

## Teknologi aneh

- **Direktorat Noctis**: mengambil alih unit lawan dengan pikiran. Unitnya pulang kalau pengendalinya gugur. Jet, unit Noctis, dan unit yang sudah dikuasai tidak bisa diambil.
- **Koloni Orvex**: alien. Semua unitnya punya perisai yang pulih setelah 5 detik tidak kena, dan kendaraannya melayang di darat maupun laut. EMP mematikan perisainya.

## Superweapon

Bisa dimatikan di lobi sebelum mulai. Tiap negara punya satu:

| Negara | Superweapon | Cara kerja |
|---|---|---|
| Amerika Serikat | B-2 Spirit | Pembom siluman menjatuhkan sebaris bom sepanjang 17 petak, searah dari fasilitasmu ke sasaran. |
| Rusia | RS-28 Sarmat | Rudal antarbenua dengan 8 hulu ledak yang menyebar di area sangat luas. |
| Tiongkok | DF-17 | Rudal hipersonik. Tiba dalam 3 detik, lawan hampir tidak sempat menghindar. |
| Jerman | Salvo Taurus | 5 rudal Taurus KEPD 350 memilih sendiri bangunan paling mahal di area. |
| Prancis | M51 | Rudal kapal selam dengan 6 hulu ledak yang jatuh rapat hampir bersamaan. |
| Inggris | Trident II D5 | Rudal dari kapal selam. Satu ledakan dengan area paling besar. |
| Italia | Badai Vulcano | 18 peluru berpemandu Vulcano 155 mm, tiap peluru mengejar satu sasaran di area. |
| Jepang | Railgun ASEV | 10 tembakan railgun kapal. Selalu mengenai unit atau bangunan paling tebal di area. |
| Korea Selatan | Hyunmoo-5 | Hulu ledak penembus 8 ton. Menghapus satu bangunan apa pun, lalu tanah di sekitarnya berguncang. |
| India | Salvo BrahMos | 9 rudal supersonik BrahMos menghantam sasaran paling mahal di area. |
| Turki | Kawanan Kargu | 30 drone kamikaze menyebar dan memburu semua yang ada di area. |
| Arab Saudi | DF-3A | Rudal balistik besar. Lambat tiba, tapi areanya paling luas dari semua ledakan tunggal. |
| Indonesia | Salvo KHAN | 4 rudal balistik KHAN meluncur beruntun dan jatuh membentuk bujur sangkar. Isi ulangnya cepat. |
| Australia | Regu Ghost Bat | 9 drone tempur MQ-28 menyapu area dan menyerang sasaran paling berbahaya dulu. |
| Kanada | Badai Aurora | Pesawat perang elektronik mematikan semua mesin, pertahanan, dan listrik di area selama 28 detik. Tidak menghancurkan apa pun. |
| Brasil | Hujan ASTROS | 44 roket ASTROS membanjiri area selama 6 detik. |
| Argentina | Cóndor II | Rudal balistik yang dulu dibatalkan, di sini jadi dibuat. Isi ulangnya cepat. |
| Meksiko | Brigada Paracaidista | Satu brigade terjun payung lengkap dengan kendaraan tempur mendarat di mana pun kamu mau. |
| Afrika Selatan | Barase G6 V-LAP | 26 peluru artileri terjauh di dunia. Memukul satu area terus-menerus selama 8 detik. |
| Direktorat Noctis | Dominasi Massal | Semua unit lawan di area jadi milikmu untuk selamanya, dan bangunannya retak. |
| Koloni Orvex | Kapal Induk Orvex | Kapal induk melayang di atas sasaran dan menyapu area dengan sinar panas selama 9 detik. |

## Catatan

- Sebagian alat masih dipesan negaranya (misalnya F-35A Jerman dan Kanada), masih purwarupa (KAAN Turki), atau sudah pensiun tapi tetap dimasukkan (Tornado GR4 Inggris, Finger Argentina, Cheetah C Afrika Selatan).
- Sebagian lagi disederhanakan supaya permainan seimbang, termasuk kemampuan menyeberang laut pada rantis amfibi.
- Bangunan punya lima gaya: Barat, Eropa, Timur, Asia, dan Gurun. Negara dalam kelompok yang sama memakai gaya yang sama.
- Belum ada: mode cerita, kapal induk, kendaraan angkut pasukan, tembok, dan pasukan di dalam gedung. Arab Saudi dan Meksiko tidak punya kapal selam.
- Model, tekstur, peta, dan musik dibuat sendiri untuk game ini. Suara pengumuman dibuat dengan suara bahasa Inggris bawaan Windows.

## Untuk yang mengubah kodenya

- `npm test` menjalankan semua uji.
- `node aplikasi/buat-exe.mjs` merakit ulang `Red Recon.exe`, lalu `node aplikasi/buat-installer.mjs` merakit ulang installernya. Jalankan keduanya setiap kali game diubah.
