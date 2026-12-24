# Empire Tycoon: Global Business

**▶ Main sekarang:** https://sepihatiku44-collab.github.io/empire-tycoon/

## Susunan

| Bahagian | Tugas | Fail |
|---|---|---|
| Python | Membina geometri 3D secara matematik (pokok, palma, batu, lori, van, kereta api, lampu jalan) | `tools/gen_models.py` |
| TypeScript | Data, peraturan, antara muka dan simpanan | `src/economy.ts`, `src/game.ts`, `src/types.d.ts` |
| Three.js | Paparan 3D: bangunan, bahan, air, cahaya, kamera | `src/models.ts`, `src/materials.ts`, `src/world.ts` |

`src/page.html` mengandungi HTML dan CSS. Bangunan masih dibina semasa permainan berjalan (TypeScript),
kerana bentuknya bergantung pada tahap naik taraf dan nama syarikat.

## Cara bina

Perlu Python 3 dengan NumPy, serta Node.js.

```sh
npm install
./build.sh          # hasil: docs/index.html (satu fail, berdiri sendiri)
```

`index.html` memuatkan Three.js 0.160.0 dan fon daripada CDN, jadi perlu sambungan internet kali pertama.
Selepas itu versi web boleh dimain tanpa internet (`docs/sw.js`).

## Nota

- TypeScript disemak tanpa ralat, tetapi belum dalam mod `strict`. Banyak parameter masih tanpa jenis.
- `gen/meshes.js` dijana oleh Python. Jangan ubah dengan tangan.
- Kunci simpanan `empire-tycoon-v1` tidak berubah.

## Simpanan cloud (Supabase)

Versi web (GitHub Pages) boleh log masuk dengan email dan kata laluan, dan menyimpan syarikat dalam jadual
`public.saves` (satu baris setiap pemain, dilindungi Row Level Security). Skema ada di `supabase/saves.sql`,
kod di `src/cloud.ts`.

Perlu di Supabase dashboard: Authentication → Sign In / Providers → matikan **Confirm email**.

## Industri dan perdagangan

Kilang dibina di lot **Factory Belt** (Starter City) atau di tiga pulau baru: Timber Coast, Iron Highlands dan Oil Desert Bay.
Bijih besi hanya dilombong di Iron Highlands dan minyak di Oil Desert Bay. Skrin **Trade** menjual dan membeli barang
dengan harga setiap bandar. Peraturan ada di `src/trade.ts`.
Setiap kilang menggunakan duit pemain untuk beroperasi (30% daripada nilai tambah) dan berhenti kalau duit habis.

## Leaderboard, lawat bandar dan lupa kata laluan

Pemain yang log masuk boleh memilih untuk disenaraikan (nama syarikat dan nilai bersih) dan membenarkan bandarnya
dilawati. Kedua-duanya mati secara lalai. Skema ada di `supabase/players.sql`. Nilai dihantar oleh pelayar pemain,
jadi leaderboard ini untuk suka-suka dan boleh ditipu.

Untuk **Forgot password**, tetapkan di Supabase: Authentication → URL Configuration → Site URL dan Redirect URLs =
`https://sepihatiku44-collab.github.io/empire-tycoon/`. Perkhidmatan email lalai Supabase hanya menghantar kepada
alamat ahli organisasi; untuk pemain lain perlu SMTP sendiri.

## Dron, minyak dan gas, yayasan

**Drone company** (Factory Belt) dan **Car plant** boleh menjual ke semua bandar, termasuk yang belum dibuka.
**Oil and gas terminal** dibina di Energy Coast, pantai barat. **City Foundation** (menu) menerima derma dan
mencantikkan bandar dalam lima peringkat. Setiap map juga bertambah satu baris dan satu lajur pantai.

## R&D dan mega projek

Menu → **Research**: bonus kekal (pengeluaran, kos, stor, penghantaran, slot, pendapatan).
Menu → **Mega projects**: stadium, lapangan terbang dan menara, lima peringkat, di pulau kecil barat Starter City.
Nilainya dikira dalam net worth.

## Tempat belanja duit lebih

- **Investments**: saham (dividen 0.2% seminit) dan tender kerajaan.
- **Expand**: 4 resort di utara Starter City, francais di pulau lain, kempen iklan 3×.
- **Lifestyle**: belon, helikopter, kapal layar, jet, hiasan HQ, bunga api, perarakan dan konsert.

## Kadar permainan

Dua pekerja binaan; kerja ambil 20 saat hingga 8 jam. Offline 50% (had 2 jam).
`node tools/simulate.js` anggar masa pemain percuma: Corporate HQ sekitar minggu 1, Rocket HQ sekitar 2–3 bulan.

## Ujian

```sh
npm test            # lot lama tidak berpindah, kilang berfungsi, jual beli
```

## Gems (bayaran melalui QR)
- Gem disimpan di server; hanya akaun dev boleh menambahnya (`supabase/gems.sql`).
- Dev: ☰ → Gems → Developer panel: muat naik QR bank dan PayPal, tetapkan pek dan harga, sahkan bayaran, atau beri gem terus melalui email.
- Pemain: ☰ → Gems → Buy, scan QR, transfer, taip nombor rujukan. Semak wang sebenar masuk sebelum tekan "Money received".

## Datuk Bandar (cukai)
Bil setiap 10 minit ikut kekayaan (percuma bawah $1J, 0.015% / 0.03% / 0.05% / 0.075% ikut julat). 10 minit untuk bayar; lewat = pendapatan -25%; bayar tepat masa = +5%. Bil tak bertindih, dan masa offline tak dihukum untuk bil yang belum lewat semasa keluar.
Untuk pemain yang sign in, bil disimpan dan dikira oleh server (supabase/tax.sql). Lonjakan kekayaan yang mustahil ditanda dan disembunyikan dari leaderboard; dev boleh benarkan semula di Developer panel.

## Kalendar event
10 event harian bergilir ikut tarikh dan 5 event mingguan (Isnin-Ahad). ☰ → Events menunjukkan jadual gaya Gantt. Ganjaran duit dan bonus, tiada gem.
Masa event diambil dari server (public.server_now), bukan jam telefon; hari bertukar jam 12 malam waktu Malaysia. Tanpa internet, event dijeda.

## Naik taraf bangunan
Setiap level menambah hiasan di map. Panel bangunan menunjukkan pratonton level seterusnya; Business → Upgrade list menyusun yang paling berbaloi; bar masa di atas bangunan. Masa binaan ikut jam server di versi web; tanpa internet, binaan menunggu.
Hadiah harian, misi harian/mingguan dan pendapatan offline juga ikut jam server (waktu Malaysia). Tanpa internet, hadiah dan misi tak boleh dituntut; pendapatan offline dikira bila tersambung.

## Kos dan lelongan
Prestige ★1-5 (level 6-10) selepas level 5: +15% setiap satu. Gaji harian 1% nilai bangunan (1.5% dengan pengurus); tak cukup duit = -15%. Haus 5% sehari (maksimum 50%), baiki dengan bayaran. Lelongan mingguan: 6 mercu tanda bergilir, bayar hanya jika menang.

## Angkasa lepas (Rocket HQ)
Stesen 5 modul (+3% setiap satu, kekal). Misi Bulan 4 jam (+15% pendapatan 24 jam). Lombong asteroid 2 jam, pulangan secara nasib (×0.2 hingga ×4, purata ×0.97). Semua ikut jam server.

## Bangunan (src/buildings.ts)
Dinding dibina dengan bukaan sebenar: kaca duduk ke dalam, jadi matahari membentuk bayang pada setiap tingkap. Shader kaca (src/materials.ts) melukis bilik, langsir dan pantulan langit di belakang setiap cermin; mod jimat bateri mematikan bilik. `Geo.pane` menyimpan koordinat cermin, `win()` melekat pada dinding supaya tingkap tak tertanam.

## Fizik (src/physics.ts)
Hanya paparan, tak sentuh duit. Badan tegar (serpihan, syiling), habuk dan asap ikut angin, bangunan runtuh bila dijual, spring bila siap dibina, bandul pada kren, ampaian lori, keapungan kapal. Tutup di Settings; mod jimat bateri menutupnya juga.

## ASTRA dan jet
`src/astra.ts`: tapak pelancaran, roket dengan dua penggalak yang tertanggal, wap dan asap. `src/smooth.ts`: bentuk licin (lathe, loft, sayap). Jet di `src/flyers.ts` terbang pada litar kelajuan tetap; condong dikira daripada jejari pusingan.

## Glob dan lanun (src/globe.ts, src/trade.ts)
Butang Map membuka glob: 8 pulau, laluan kapal, penghantaran sebenar. Lanun menahan 30% penghantaran tanpa pengimbas (dua yang pertama selamat); 14% / 5% / 0% dengan pengimbas tahap 1-3. Pilihan: tebusan 25%, lawan (35% + 15% setiap tahap), atau biar (hilang separuh).

## Sumber, satelit dan bencana (src/risk.ts, src/disaster.ts)
Copper Ridge, Lithium Flats dan Deepwater Field (6 pelantar di laut). Lombong perlu tinjauan (4% nilai, 1 minit); deposit tahan lebih kurang 40 minit mengikut gred. Bateri = litium + tembaga; kereta elektrik = bateri + keluli + kaca.
ASTRA: 6 jenis satelit (3 setiap satu) dan pusat penyelidikan dengan 6 naik taraf.
Bencana setiap 10-15 minit bermain (gempa, taufan, kebakaran), amaran 60 saat, tidak berlaku semasa offline atau bawah 6 bangunan. Maksimum 3 bangunan dan kira-kira 10% nilai pulau. Insurans 24 jam bayar balik 70%; bina semula 85% nilai.

## Ekspedisi
Pulau 12-16 (arang, bauksit, emas, nadir bumi, berlian) bermula sebagai Unknown island. Ekspedisi: 10% harga pulau, 5-45 minit ikut jam server, satu kapal pada satu masa. Kilang baru: aluminium, cip mikro, barang kemas.

Aluminium: bahan untuk dron (plastik 2 + aluminium 1) dan kereta elektrik (bateri 3 + aluminium 2 + keluli 1 + kaca 2). Simpanan lama yang sudah ada kilang itu dapat auto-buy aluminium.

## Rocket HQ, bilik kawalan, Marikh
Tingkat HQ 6-10: +5% setiap satu, $30B berganda, 2-10 jam. Bilik kawalan (Rocket HQ): baiki, tinjau, bina semula semua pulau sekali tekan. Koloni Marikh: perlu 3 modul stesen; 6 peringkat, barang + duit + masa, +4% setiap satu.

Jualan gem ditutup: `SELLING = false` dalam src/shop.ts menyembunyikan pek, harga dan QR. Tukar ke `true` untuk membukanya semula.

## Anti-hack
Simpanan pemain yang sign in hanya boleh ditulis oleh edge function `save` (supabase/functions/save). Ia membandingkan simpanan baru dengan yang lama guna peraturan game sendiri (src/guard.ts, dibungkus oleh build.sh jadi rules.js) dan jam server. Kalau ditolak, game kembali ke simpanan terakhir yang sah. Leaderboard dan cukai guna kekayaan yang sudah disemak.
PENTING: bila harga, pendapatan, bangunan atau pulau berubah, commit, kemudian tukar commit dalam index.ts dan deploy semula function `save`. Kalau tidak, server masih guna peraturan lama.
SQL: guard.sql, kemudian guard_lock.sql. Had: tetamu (tak sign in) tidak dilindungi, dan pemain masih boleh mempercepat dalam had yang munasabah.

### Harga "Finish now" (gem)
Server mengira harga sendiri daripada simpanan cloud. Turutan: jalankan `supabase/gems_skip.sql`, terbitkan game versi baru, kemudian `supabase/gems_skip_lock.sql`.

## CI
`.github/workflows/ci.yml` membina dan menguji setiap push, memastikan `docs/index.html` dan `rules.js` sudah dibina semula, dan memberi amaran jika pin fungsi `save` ketinggalan (`tools/check_pin.sh`).
