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

`index.html` memuatkan Three.js 0.160.0 dan fon daripada CDN, jadi perlu sambungan internet semasa dimainkan.

## Nota

- TypeScript disemak tanpa ralat, tetapi belum dalam mod `strict`. Banyak parameter masih tanpa jenis.
- `gen/meshes.js` dijana oleh Python. Jangan ubah dengan tangan.
- Kunci simpanan `empire-tycoon-v1` tidak berubah.

## Simpanan cloud (Supabase)

Versi web (GitHub Pages) boleh log masuk dengan Google dan menyimpan syarikat dalam jadual `public.saves`
(satu baris setiap pemain, dilindungi Row Level Security). Skema ada di `supabase/saves.sql`, kod di `src/cloud.ts`.

Perlu di Supabase dashboard: hidupkan Google provider, dan tambah
`https://sepihatiku44-collab.github.io/empire-tycoon/` pada Authentication → URL Configuration.
