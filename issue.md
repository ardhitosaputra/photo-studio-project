# 🛠️ Issue: Reposisi Toast, Eksternal Preview Multi-Shot, & Fitur Retake Foto Terpilih

> **Scope**: Camera UX Enhancement, Layout Positioning, & Selective Retake Flow  
> **Target**: Modern Desktop & Mobile Web Browsers  
> **Status**: ✅ **COMPLETED**  
> **Assignee**: Programmer / AI Agent  

---

## 📌 Ringkasan Objektif

1. **Reposisi Komponen Toast Agar Tidak Menutupi Tombol Shutter**:
   - Memindahkan posisi `#toast-container` dari bagian paling bawah (`bottom: var(--space-8)`) ke posisi lebih atas agar notifikasi toast tidak menutupi tombol capture/shutter (`#btn-capture`) maupun area `.camera-controls`.
2. **Pindahkan Preview Multi-Shot (2 Shots & 4 Shots) ke Luar Frame Kamera**:
   - Memindahkan `.photo-strip-preview` (`#strip-preview`) keluar dari dalam `#camera-wrapper` agar tidak menutupi tampilan live `<video>` kamera.
   - Menempatkan preview thumbnail di **samping kanan kamera** pada layar desktop lebar, dan di **bawah kamera** (di atas `.camera-controls`) pada layar kecil/mobile.
3. **Fitur Retake Foto Terpilih Setelah Semua Shot Selesai Diambil**:
   - Menghentikan auto-redirect instan ke halaman `editor` setelah jumlah foto terpenuhi (`capturedPhotos.length >= totalShots`).
   - Memungkinkan pengguna **memilih salah satu slot foto** pada preview untuk di-**retake** (ambil ulang) dan mengganti foto pada indeks slot tersebut tanpa harus mengulang seluruh sesi dari awal.
   - Menyediakan tombol konfirmasi **Lanjut ke Editor / Continue** setelah pengguna puas dengan hasil seluruh foto.

---

## 📋 Task Checklist & Spesifikasi Teknis

### [x] Task 1: Reposisi Komponen Toast di Atas Area Kontrol Kamera
- **File Terkait**:
  - `src/styles/components.css`
  - `src/components/toast.js` (cek jika diperlukan penyesuaian)
- **Spesifikasi Pengerjaan**:
  1. Pada `src/styles/components.css`, ubah posisi `#toast-container` agar digeser lebih ke atas dan tidak bertabrakan dengan `.camera-controls` / `#btn-capture`:
     - Saat ini: `bottom: var(--space-8);` (menutupi tombol shutter yang berada di area bawah).
     - Ubah menjadi posisi lebih tinggi di atas kontrol bawah (misalnya `bottom: 140px;` atau ditempatkan di area atas di bawah header seperti `top: 76px;` dengan `bottom: auto;`), serta sesuaikan animasi `@keyframes toastIn` dan `@keyframes toastOut` agar arah muncul/hilang tetap natural.
     - Pertahankan `pointer-events: none` pada `#toast-container` agar klik pada elemen di sekitarnya tidak pernah terblokir.
  2. Pastikan penyesuaian posisi juga rapi pada tampilan mobile (`@media (max-width: 640px)`) dan tidak menutupi area penting di halaman `home`, `editor`, maupun `export`.
- **Kriteria Lolos Uji**:
  - Saat toast muncul di halaman kamera (misal pesan timer atau status shot `1/4`), tombol shutter `#btn-capture` dan kontrol di bawahnya tetap terlihat jelas dan dapat diklik tanpa halangan.

---

### [x] Task 2: Pindahkan Preview Multi-Shot (2 & 4 Shoot) ke Bawah / Samping Kamera
- **File Terkait**:
  - `src/pages/camera.js`
  - `src/styles/camera.css`
- **Spesifikasi Pengerjaan**:
  1. Pada `src/pages/camera.js`:
     - Keluarkan elemen `#strip-preview` (`.photo-strip-preview`) dari dalam `#camera-wrapper` agar tidak menjadi overlay di atas elemen `<video>`.
     - Bungkus `#camera-wrapper` dan `#strip-preview` di dalam container `.camera-stage` (atau langsung di dalam `.camera-viewport`) sehingga keduanya dapat ditata berdampingan (desktop) atau bertumpuk vertikal (mobile).
     - Pastikan `#shot-counter` tetap mudah terbaca tanpa mengganggu framing wajah di video.
  2. Pada `src/styles/camera.css`:
     - Hapus `position: absolute` pada `.photo-strip-preview` dan ubah menjadi flex layout normal di luar `#camera-wrapper`.
     - **Desktop (`@media (min-width: 960px)` / `1024px`)**: Atur `.camera-viewport` / `.camera-stage` menjadi `flex-direction: row` sehingga `.photo-strip-preview` tampil vertikal (`flex-direction: column`) di **samping kanan** `#camera-wrapper`.
     - **Mobile / Layar Sempit**: Atur menjadi `flex-direction: column` sehingga `.photo-strip-preview` tampil horizontal (`flex-direction: row`) rapi di **bawah** `#camera-wrapper` (di atas `.camera-controls`).
     - Sesuaikan ukuran `.photo-strip-thumb` (misal rasio `4/3`, ukuran proporsional seperti `72px × 54px` atau `80px × 60px`) agar foto hasil bidikan terlihat jelas.
- **Kriteria Lolos Uji**:
  - Saat memilih mode `2 Shots` atau `4 Shots`, area video kamera tampil penuh 100% tanpa tertutup deretan thumbnail preview.
  - Thumbnail preview tampil di samping kamera pada desktop dan di bawah kamera pada mobile dengan rasio proporsional.

---

### [x] Task 3: Fitur Review & Retake Foto yang Dipilih Setelah Semua Shot Terambil
- **File Terkait**:
  - `src/pages/camera.js`
  - `src/styles/camera.css`
  - `src/utils/icons.js` (opsional, jika menambah ikon retake/rotate/check)
- **Spesifikasi Pengerjaan**:
  1. **Manajemen State Review & Slot Aktif di `src/pages/camera.js`**:
     - Tambahkan state `selectedRetakeIndex = null` (atau `activeSlotIndex`) dan status `isReviewComplete` (ketika seluruh `totalShots` terisi).
     - Saat pengguna mengambil foto ke-`N` hingga `capturedPhotos.length === totalShots` (baik via tombol capture `#btn-capture` maupun upload `#file-upload-input`):
       - **Jangan langsung auto-redirect** ke `editor`.
       - Putar `playSuccessSound()` dan tampilkan toast informasi bahwa semua foto telah diambil dan pengguna bisa memilih foto untuk retake atau langsung lanjut ke editor.
       - Munculkan kontrol aksi review (misal tombol **Continue to Editor** / `#btn-proceed` di area `.camera-controls` atau header/action bar, serta indikator instruksi retake).
  2. **Mekanisme Memilih & Mengambil Ulang (Retake) Slot Tertentu**:
     - Buat setiap `.photo-strip-thumb` yang sudah terisi foto dapat diklik (`cursor: pointer`).
     - Saat user mengklik salah satu thumbnail (`data-index`):
       - Tandai slot tersebut sebagai target retake aktif (`selectedRetakeIndex = index`) dengan kelas CSS `.selected-retake` (highlight border kontras tinggi + badge/ikon retake).
       - Tampilkan toast singkat, misal: `Slot #${index + 1} selected — press Capture to retake`.
       - Saat user menekan tombol `#btn-capture` (atau tombol Space), jalankan countdown (jika timer aktif) lalu **timpa** data pada `capturedPhotos[selectedRetakeIndex] = dataUrl` (bukan `push()` baru).
       - Setelah retake selesai, reset `selectedRetakeIndex = null` (atau perbarui thumbnail pada slot tersebut secara real-time) dan pengguna tetap berada di mode review sampai menekan tombol lanjut ke editor.
     - Untuk mode **Single Shot (`totalShots === 1`)**:
       - Sediakan juga preview hasil foto + opsi **Retake** (mengambil ulang foto tunggal) dan **Next / Edit** agar alur review konsisten, atau pastikan UX retake tetap mulus untuk semua mode (`1`, `2`, `4` shots).
  3. **Styling State Retake di `src/styles/camera.css`**:
     - Tambahkan style interaktif pada `.photo-strip-thumb.filled` (hover state, overlay ikon retake kecil, dan border `.photo-strip-thumb.selected-retake` dengan efek pulsing/highlight monokrom putih).
     - Tambahkan styling untuk tombol `#btn-proceed` (Continue to Editor) dan panel review kontrol di `.camera-controls`.
- **Kriteria Lolos Uji**:
  - Setelah mengambil foto ke-2 (mode 2 Shots) atau ke-4 (mode 4 Shots), aplikasi tidak langsung pindah halaman ke editor.
  - Pengguna dapat mengklik thumbnail foto ke-1, ke-2, ke-3, atau ke-4 lalu menekan shutter untuk mengambil ulang hanya foto di slot tersebut.
  - Foto di slot lain tidak berubah atau hilang saat salah satu slot di-retake.
  - Menekan tombol **Continue / Next** membawa seluruh `capturedPhotos` terbaru (termasuk hasil retake) ke halaman `editor`.

---

### [x] Task 4: Validasi Build & Uji Alur Lengkap
- **Spesifikasi Pengerjaan**:
  1. Jalankan `npm run build` dan pastikan build Vite selesai dengan exit code 0 tanpa error.
  2. Verifikasi alur:
     - Toast tidak menutupi tombol `#btn-capture`.
     - Preview 2-shot dan 4-shot berada di luar video kamera (samping pada desktop, bawah pada mobile).
     - Retake slot tertentu berfungsi dan hasil foto terbaru diteruskan dengan benar ke `editor` dan `export`.
- **Kriteria Lolos Uji**:
  - `npm run build` exit code 0.
  - Tidak ada console error pada alur capture, retake, upload, dan navigasi ke editor.
