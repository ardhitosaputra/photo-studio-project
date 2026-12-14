# 🛠️ Issue: Default Timer 0s, Refined Editor Menu, Right-Side Export Actions, & No-Scroll Mobile UI

> **Scope**: Camera Default Timer, Editor Menu Ergonomics, Export Split Layout, & Mobile `100dvh` Fit-to-Screen  
> **Target**: Modern Desktop & Mobile Web Browsers  
> **Status**: ✅ **COMPLETED**  
> **Assignee**: Programmer / AI Agent  

---

## 📌 Ringkasan Objektif

1. **Default Timer Kamera Diubah Menjadi `0` (Off)**:
   - Mengubah nilai default `CAMERA_DEFAULTS.countdown` di `src/utils/constants.js` dari `3` menjadi `0`, sehingga saat membuka `camera.js` tombol timer otomatis menampilkan `Off` (jepretan instan).
2. **Penyempurnaan Ukuran & Tampilan Menu `editor.js`**:
   - Menyesuaikan ukuran, padding, dan tata letak tombol/opsi pada menu `.editor-sidebar` agar lebih nyaman dan mudah digunakan di desktop maupun mobile.
3. **Opsi Export/Berbagi di Sebelah Kanan Photocard pada `export.js`**:
   - Mengubah tata letak `export.js` di layar desktop (`>= 900px`) agar sejajar dengan `editor.js`: preview photocard final berada di kiri/tengah dan panel aksi (**Download**, **Print**, **Share**, serta unduh foto individual) berada di **sebelah kanan**.
4. **Tampilan Mobile Fit 1 Layar (`100dvh`) Tanpa Scroll ke Bawah**:
   - Menyesuaikan tinggi dan proporsi komponen pada `home.css`, `editor.css`, dan `export.css` (melengkapi `camera.css`) agar seluruh halaman muat dalam 1 layar penuh di perangkat mobile tanpa perlu scroll ke bawah.

---

## 📋 Task Checklist & Spesifikasi Teknis

### [x] Task 1: Ubah Default Timer Kamera Menjadi `0` (Off)
- **File Terkait**:
  - `src/utils/constants.js`
  - `src/pages/camera.js`
- **Spesifikasi Pengerjaan**:
  1. Ubah `CAMERA_DEFAULTS.countdown` di `src/utils/constants.js` dari `3` menjadi `0`.
  2. Pastikan `#btn-timer` di `src/pages/camera.js` menampilkan badge `Off` saat pertama kali dimuat dan tetap dapat diklik untuk memutar opsi `Off` → `3s` → `5s` → `10s` → `Off`.
- **Kriteria Lolos Uji**:
  - Saat masuk halaman kamera, badge tombol timer langsung bertuliskan `Off` dan pengambilan foto berlangsung instan tanpa countdown 3 detik.

---

### [x] Task 2: Penyempurnaan Ukuran Menu `editor.js` & Fit-to-Screen Mobile (`100dvh`)
- **File Terkait**:
  - `src/styles/editor.css`
- **Spesifikasi Pengerjaan**:
  1. Pada `.editor-sidebar` di desktop (`>= 900px`):
     - Sesuaikan lebar (`width: 360px`–`380px`), padding panel, dan ukuran item agar lebih ringkas, jelas, dan mudah dijangkau.
  2. Pada mobile (`< 900px`):
     - Atur `.editor-page` menjadi `height: 100vh; height: 100dvh; max-height: 100dvh; overflow: hidden;`.
     - Atur `.editor-canvas-area` dengan `flex: 1; min-height: 0;` dan `.editor-canvas-wrapper` menyesuaikan sisa tinggi layar agar tidak mendorong menu keluar layar.
     - Batasi tinggi `.editor-panel.open` secara proporsional (`max-height: 220px; overflow-y: auto;`) agar seluruh halaman editor pas 1 layar tanpa scroll halaman.
- **Kriteria Lolos Uji**:
  - Di mobile, halaman `editor.js` tidak bisa di-scroll ke bawah dan seluruh menu tetap mudah diakses.

---

### [x] Task 3: Pindahkan Pilihan Berbagi/Export ke Sebelah Kanan Photocard & Fit Mobile (`100dvh`)
- **File Terkait**:
  - `src/pages/export.js`
  - `src/styles/export.css`
- **Spesifikasi Pengerjaan**:
  1. Bungkus preview photocard (`.export-preview-area`) dan panel aksi (`.export-sidebar` berisi **Download**, **Print**, **Share**, dan tombol unduh individual) di dalam `.export-workspace`.
  2. Pada desktop (`>= 900px`):
     - `.export-workspace` menggunakan `flex-direction: row` dengan preview photocard di kiri (`flex: 1`) dan `.export-sidebar` di **sebelah kanan** (`width: 360px`–`380px`, `border-left: 1px solid var(--glass-border)`), konsisten dengan `editor.js`.
  3. Pada mobile (`< 900px`):
     - `.export-page` menggunakan `height: 100dvh; max-height: 100dvh; overflow: hidden;` dengan preview photocard (`flex: 1; min-height: 0;`) di atas dan tombol aksi di bawah tanpa scroll halaman.
- **Kriteria Lolos Uji**:
  - Di desktop, tombol Download, Print, dan Share berada di sebelah kanan preview photocard.
  - Di mobile, seluruh halaman export pas dalam 1 layar tanpa scroll ke bawah.

---

### [x] Task 4: Penyesuaian Mobile `home.css` & Validasi Build
- **File Terkait**:
  - `src/styles/home.css`
- **Spesifikasi Pengerjaan**:
  1. Pastikan `.home-page` di mobile (`<= 640px`) menggunakan `min-height: 100dvh; height: 100dvh; overflow: hidden;` dengan padding/margin yang ringkas agar tidak perlu scroll ke bawah.
  2. Jalankan `npm run build` dan pastikan selesai dengan exit code `0`.
- **Kriteria Lolos Uji**:
  - `npm run build` exit code `0` tanpa error.
