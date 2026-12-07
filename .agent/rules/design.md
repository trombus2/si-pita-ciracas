# Aturan Wajib Sistem Desain — SI-PITA CIRACAS (Clinical Clean & High-Alert Clarity)

Setiap pengembangan fitur, halaman, modal, maupun komponen baru pada proyek **SI-PITA CIRACAS** (*Puskesmas Kecamatan Ciracas*) WAJIB mematuhi panduan **Clinical Clean & High-Alert Clarity** di bawah ini:

## 1. Tipografi Tunggal (`DM Sans` + `ss03`)
- Gunakan **hanya satu keluarga font**: Google Font `DM Sans` (bobot `400`, `500`, `600`, `700`) yang di-self-host melalui `next/font/local` (`src/app/fonts/`) di `src/app/layout.tsx`.
- Pastikan `font-feature-settings: "ss03";` aktif secara global.

## 2. Palet Warna Clinical Clean & High-Alert Clarity
- **Latar Halaman Utama (Canvas):** `#F8FAFC` (abu-abu sejuk sangat terang agar mata tidak lelah).
- **Kartu & Panel Utama:** `#FFFFFF` dengan garis tepi halus `border border-[#E2E8F0]` dan sudut `rounded-2xl` tanpa drop-shadow tebal.
- **Identitas Utama (Primary Brand):** Medical Deep Teal `#0F766E` (`hover:bg-[#115E59]`) untuk header, navigasi aktif, dan tombol aksi utama.
- **Hierarki Warna Status & Alert (Wajib Konsisten di Semua Halaman):**
  - **Merah Kritis (`#DC2626` teks/aksen, `#FEF2F2` latar, `#FECACA` border):** Warning TPT Belum Tertangani, Hard-Stop Gejala TB, No-Show / Terlewat Jadwal, Rujukan RS aktif, Klaster Sekolah Positif, Gagal TPT, dan Penolakan TPT.
  - **Kuning/Amber Peringatan (`#D97706` teks/aksen, `#FFFBEB` latar, `#FDE68A` border):** Menunggu Pemeriksaan TCM / Foto Toraks, Dalam Proses Edukasi, Sedang Menjalani TPT (`On TPT`), dan Putus Berobat (LTFU).
  - **Hijau Aman / Tuntas (`#059669` teks/aksen, `#ECFDF5` latar, `#A7F3D0` border):** Tuntas TPT, TB Aktif Disingkirkan (Negatif), Rujuk Balik RS (Stabil), dan Terverifikasi.
  - **Abu-abu Netral (`#475569` teks, `#F1F5F9` latar, `#CBD5E1` border):** Data yang dikecualikan / non-sasaran TPT.

## 3. Logo & Identitas Resmi
- Gunakan komponen `SipitaLogo` (`/logo-sipita.png` dengan SVG fallback medis) di halaman Login, Header/Sidebar seluruh portal, dan header laporan/cetak.
- Judul resmi: **SI-PITA CIRACAS** — *Sistem Penelusuran Imunisasi dan Terapi Pencegahan TB Ciracas* (**Puskesmas Kecamatan Ciracas**).

## 4. Aksesibilitas Portal Kader RW (Ramah Dewasa Tua & Mobile)
- Seluruh teks isi utama di Portal Kader minimal `18px` (`text-lg` ke atas) dengan kontras tinggi (`#0F172A` / `#0F766E`).
- Seluruh tombol aksi dan checklist di Portal Kader wajib memiliki tinggi minimal `52px` (`min-h-[52px]`–`min-h-[56px]`), bebas horizontal scroll di `360px–430px`, serta menyediakan tombol cepat **"Tanya Petugas TB Puskesmas (WhatsApp)"** yang mudah dijangkau ibu jari.
