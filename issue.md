# 🛠️ Issue: Fit-to-Screen Camera, Responsive Mobile Header, & Restructured Editor-to-Export Flow

> **Scope**: Camera Viewport Sizing, Mobile Header Spacing, Editor Workflow Overhaul (Retake → Filter → Layout/Frame → Sticker/Text), & Simplified Export Page  
> **Target**: Modern Desktop & Mobile Web Browsers  
> **Status**: ✅ **COMPLETED**  
> **Assignee**: Programmer / AI Agent  

---

## 📌 Ringkasan Objektif

1. **Camera Page Fit 1 Layar Penuh (Tanpa Vertical Scroll)**:
   - Menyesuaikan ukuran komponen di halaman kamera (`.camera-page`, `.camera-viewport`, `.camera-preview-wrapper`, `.photo-strip-preview`, `.camera-controls`) agar pas tepat dalam 1 layar (`100dvh`) baik di desktop maupun mobile tanpa bisa di-scroll ke bawah.
2. **Perbaikan Ukuran & Jarak Header Mobile (Terutama di `editor.js`)**:
   - Menyesuaikan padding, ukuran font/ikon, dan jarak antar elemen pada `.editor-header`, `.camera-header`, dan `.export-header` di layar mobile (`<= 640px`) agar tidak terlihat rapat atau berhimpitan.
3. **Pemindahan Fitur Retake ke `editor.js` & Alur Baru Editor**:
   - Menghapus mode review/retake di `camera.js` sehingga setelah semua shot (`1`, `2`, atau `4`) terambil, pengguna langsung masuk ke `editor.js`.
   - Mengubah alur di `editor.js` menjadi 4 tahap berurutan:
     1. **Retake Foto** (memilih slot foto yang ingin diambil ulang).
     2. **Filter Foto** (menerapkan filter monokrom/noir per foto atau semua foto).
     3. **Pilih Layout & Frame** (memilih layout seperti Polaroid/Strip/Grid/Duo, tema kartu monokrom, dan caption/memo).
     4. **Edit Stiker & Teks** (menempelkan stiker dan teks kustom langsung di atas hasil layout & frame yang sudah dipilih).
4. **Penyederhanaan Halaman `export.js`**:
   - Menghapus pilihan layout, card theme, dan custom caption dari `export.js` karena sudah dipindahkan ke `editor.js`.
   - `export.js` hanya menampilkan preview final photocard yang sudah fix beserta tombol **Download**, **Print**, dan **Share**.

---

## 📋 Task Checklist & Spesifikasi Teknis

### [x] Task 1: Camera Page Fit 1 Layar (`100dvh`) Tanpa Scroll & Kembalikan Auto-Redirect
- **File Terkait**:
  - `src/styles/camera.css`
  - `src/pages/camera.js`
- **Spesifikasi Pengerjaan**:
  1. Pada `src/styles/camera.css`:
     - Ubah `.camera-page` menjadi `height: 100dvh; max-height: 100dvh; overflow: hidden;` (fallback `100vh`).
     - Atur `.camera-viewport` dengan `flex: 1; min-height: 0; overflow: hidden;` serta sesuaikan `max-height` pada `.camera-preview-wrapper` agar proporsional dan tidak mendorong `.camera-controls` keluar layar.
     - Perkecil padding `.camera-header`, `.camera-controls`, dan ukuran `.photo-strip-preview` di mobile & desktop agar seluruh komponen muat dalam satu layar tanpa scroll.
  2. Pada `src/pages/camera.js`:
     - Hapus `#camera-review-bar` dan state `selectedRetakeIndex` dari `camera.js`.
     - Setelah semua foto (`totalShots`) selesai diambil atau diunggah, langsung navigasi ke `'editor'` (`cleanupAndGo('editor', { photos: capturedPhotos, mode })`).
- **Kriteria Lolos Uji**:
  - Di desktop maupun mobile, halaman kamera pas 1 layar penuh (`scrollHeight <= clientHeight`) dan tidak bisa di-scroll ke bawah.
  - Setelah shot terakhir diambil, halaman langsung berpindah ke `editor.js`.

---

### [x] Task 2: Perbaikan Ukuran & Jarak Header Versi Mobile
- **File Terkait**:
  - `src/styles/editor.css`
  - `src/styles/camera.css`
  - `src/styles/export.css`
- **Spesifikasi Pengerjaan**:
  1. Pada `@media (max-width: 640px)` di `src/styles/editor.css`, `camera.css`, dan `export.css`:
     - Sesuaikan `padding` header (misal `var(--space-2) var(--space-3)`), `gap`, dan ukuran tombol/badge agar tidak saling menempel.
     - Atur `.editor-title` / `.export-title` agar tetap proporsional (`font-size: var(--text-sm)`) dan badge mode tidak membuat baris header terlalu padat (misal menyederhanakan padding badge atau menyembunyikan teks sekunder yang tidak perlu di layar sangat sempit).
- **Kriteria Lolos Uji**:
  - Header pada halaman `editor.js`, `camera.js`, dan `export.js` di layar mobile (`360px–430px`) tampil lega, sejajar, dan tidak berhimpitan.

---

### [x] Task 3: Restrukturisasi Alur `editor.js` (Retake → Filter → Layout & Frame → Stiker & Teks)
- **File Terkait**:
  - `src/pages/editor.js`
  - `src/styles/editor.css`
  - `src/utils/photocard.js`
  - `src/utils/canvas-utils.js`
- **Spesifikasi Pengerjaan**:
  1. **Tahap 1 — Retake Foto Terpilih di `editor.js`**:
     - Tambahkan fitur untuk memilih slot foto (`#1`–`#4`) dan tombol **Retake** pada foto yang dipilih (membuka modal kamera cepat / live capture untuk mengganti slot foto tersebut secara langsung tanpa meninggalkan `editor.js`, atau retake via upload).
  2. **Tahap 2 — Filter Foto**:
     - Pertahankan pemilihan filter per slot foto maupun tombol **Apply Filter All**.
  3. **Tahap 3 — Pilih Layout & Frame (Dipindah dari `export.js`)**:
     - Pindahkan pemilih **Layout & Frame** (`LAYOUT_OPTIONS` sesuai jumlah foto), **Card Theme (Monochrome)** (`CARD_THEMES`), dan **Custom Caption / Memo** ke dalam tab/panel di `editor.js`.
     - Kanvas preview di `editor.js` merender photocard sesuai layout, frame, dan tema yang dipilih.
  4. **Tahap 4 — Edit Stiker & Teks di Atas Layout & Frame**:
     - Stiker dan teks kustom ditempelkan langsung di atas kanvas layout & frame photocard yang sudah dipilih (bukan hanya di atas foto mentah sebelum di-layout).
     - Saat tombol **Done** ditekan, `editor.js` mengkomposisikan photocard final (layout + frame + filter + stiker + teks) menjadi gambar final beresolusi tinggi (`finalPhotocard`) lalu mengirimkannya ke `export.js`.
- **Kriteria Lolos Uji**:
  - Pengguna dapat melakukan retake slot foto tertentu langsung di `editor.js`.
  - Pengguna dapat memilih filter, lalu memilih layout/frame/tema/memo, lalu menempelkan stiker & teks langsung di atas layout/frame tersebut.

---

### [x] Task 4: Penyederhanaan Halaman `export.js`
- **File Terkait**:
  - `src/pages/export.js`
  - `src/styles/export.css`
- **Spesifikasi Pengerjaan**:
  1. Hapus bagian **Choose Layout & Frame** (`.layout-section`), **Card Theme (Monochrome)**, dan **Custom Caption / Memo** (`.card-customizer`) dari `src/pages/export.js`.
  2. `export.js` menerima hasil photocard final yang sudah fix dari `editor.js` dan langsung menampilkannya pada `#photocard-preview-img`.
  3. Pertahankan hanya tombol aksi utama: **Download** (High-Res PNG + opsi download foto individual jika ada), **Print**, dan **Share**.
- **Kriteria Lolos Uji**:
  - Halaman `export.js` hanya menampilkan preview photocard final yang sudah jadi beserta tombol Download, Print, dan Share.

---

### [x] Task 5: Validasi Build & Uji Alur Lengkap
- **Spesifikasi Pengerjaan**:
  1. Jalankan `npm run build` dan pastikan selesai dengan exit code `0`.
  2. Verifikasi seluruh alur dari `home` → `camera` (fit 1 layar) → `editor` (Retake → Filter → Layout/Frame → Stiker/Teks) → `export` (Preview Fix, Download, Print, Share).
- **Kriteria Lolos Uji**:
  - `npm run build` exit code `0` tanpa error.
