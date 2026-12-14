# 🛠️ Issue: Editor Layout-First Flow, Live Frame Retake/Filter, & Desktop Right-Side Menu

> **Scope**: Editor UX Restructure, Live Photocard Canvas, & Responsive Right-Sidebar Layout  
> **Target**: Modern Desktop & Mobile Web Browsers  
> **Status**: ✅ **COMPLETED**  
> **Assignee**: Programmer / AI Agent  

---

## 📌 Ringkasan Objektif

1. **Tampilan Awal Editor Langsung Menampilkan Layout & Frame**:
   - Saat memasuki `editor.js`, kanvas utama langsung menampilkan photocard yang sudah terpasang dalam **Layout & Frame** (tab default: `Layout`), bukan foto mentah satuan.
2. **Alur Berurutan: Layout & Frame → Retake & Filter → Stiker & Teks**:
   - **Tahap 1 — Layout & Frame**: Pengguna langsung memilih layout (`Polaroid`, `Minimal Card`, `Borderless`, `2-Cut Strip`, `Duo Split`, `4-Cut Strip`, `2×2 Grid`), tema warna monokrom, dan caption/memo.
   - **Tahap 2 — Retake & Filter**: Pengguna memilih slot foto (`#1`–`#N`) yang ada pada layout/frame tersebut untuk melakukan **Retake** (via kamera modal / upload file) atau menerapkan **Filter** (per slot maupun `Apply Filter All`). Perubahan langsung terlihat secara real-time di dalam layout/frame.
   - **Tahap 3 — Stiker & Teks**: Setelah layout, retake, dan filter selesai, pengguna dapat menempelkan **Stiker** dan **Teks** kustom langsung di atas layout & frame yang sudah dipilih.
3. **Menu Editor di Sebelah Kanan Layar (Desktop) & Di Bawah (Mobile)**:
   - Pada layar desktop (`>= 900px`), menu tab dan panel kontrol editor ditampilkan di **sebelah kanan** area preview layout/frame foto (split layout horizontal).
   - Pada perangkat mobile/layar sempit (`< 900px`), menu tetap berada di **bawah** preview agar tetap nyaman dioperasikan dengan satu tangan.

---

## 📋 Task Checklist & Spesifikasi Teknis

### [x] Task 1: Kanvas Editor Selalu Menampilkan Layout/Frame & Urutan Tab Baru
- **File Terkait**:
  - `src/pages/editor.js`
- **Spesifikasi Pengerjaan**:
  1. Ubah tab default dari `'retake'` menjadi `'layout'` sehingga saat halaman editor dibuka, pengguna langsung memilih layout & frame dan melihat hasil photocard penuh.
  2. Susun urutan tab toolbar menjadi:
     - `Layout` → `Retake` → `Filters` → `Stickers` → `Text`
  3. Ubah `renderMainCanvas()` agar **selalu merender photocard layout & frame** secara live di semua tab (`layout`, `retake`, `filters`, `stickers`, `text`), bukan beralih ke foto mentah satuan saat di tab `retake` atau `filters`.
  4. Pada tab `retake` dan `filters`, tampilkan pemilih slot foto (`Shot #1`–`#N` beserta thumbnail mini) di dalam panel menu agar pengguna memilih foto yang ingin di-retake atau diberi filter berdasarkan foto yang ada pada layout/frame.
  5. Pastikan `#sticker-container` tetap sinkron dengan kanvas layout/frame (interaktif saat di tab `stickers` & `text`, serta tetap tampil sebagai preview non-interaktif saat di tab lain agar pengguna melihat komposisi utuh).
- **Kriteria Lolos Uji**:
  - Saat masuk `editor.js`, layout/frame langsung tampil dan tab aktif adalah `Layout`.
  - Mengubah filter atau melakukan retake pada slot `#1`–`#N` langsung memperbarui foto di dalam layout/frame.
  - Stiker dan teks tetap menempel akurat di atas layout/frame saat menekan **Done**.

---

### [x] Task 2: Layout Menu Sebelah Kanan pada Desktop & Di Bawah pada Mobile
- **File Terkait**:
  - `src/pages/editor.js`
  - `src/styles/editor.css`
- **Spesifikasi Pengerjaan**:
  1. Bungkus `.editor-canvas-area` dan container menu (`.editor-sidebar` yang memuat `.editor-toolbar` + `.editor-panel`) di dalam `.editor-workspace`.
  2. Pada `@media (min-width: 900px)` di `src/styles/editor.css`:
     - Atur `.editor-workspace` menjadi `display: flex; flex-direction: row; flex: 1; min-height: 0; overflow: hidden;`.
     - `.editor-canvas-area` menempati sisi kiri (`flex: 1`) dengan preview layout/frame terpusat.
     - `.editor-sidebar` berada di **samping kanan** (`width: 380px;` / `400px`, `border-left: 1px solid var(--glass-border)`, `background: var(--bg-secondary)`), menampilkan toolbar tab di bagian atas sidebar dan isi panel di bawahnya dengan scroll vertikal internal jika perlu.
  3. Pada layar `< 900px` (tablet & mobile):
     - `.editor-workspace` tetap `flex-direction: column` sehingga panel & toolbar berada di **bawah** preview layout/frame.
- **Kriteria Lolos Uji**:
  - Di desktop (`>= 900px`), preview layout/frame berada di kiri dan seluruh menu editor berada di sebelah kanan layar.
  - Di mobile (`< 900px`), menu tetap berada di bawah preview dengan spacing yang rapi.

---

### [x] Task 3: Validasi Build & Uji Alur Lengkap
- **Spesifikasi Pengerjaan**:
  1. Jalankan `npm run build` dan pastikan selesai dengan exit code `0`.
  2. Verifikasi alur `home` → `camera` → `editor` (`Layout` → `Retake` → `Filters` → `Stickers` → `Text`) → `export` (Preview Fix, Download, Print, Share).
- **Kriteria Lolos Uji**:
  - `npm run build` exit code `0` tanpa error.
