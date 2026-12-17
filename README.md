# Nyala

Aplikasi pengajuan dan penilaian awal bantuan biaya pendidikan siswa. Dibuat sebagai solusi studi kasus sekolah dengan lebih dari 1.000 siswa yang selama ini memproses pengajuan secara manual lewat Excel.

**Stack:** React 19 + Vite + Tailwind CSS v4 (frontend), Express 5 + Prisma 6 (backend), SQL Server (database).

---

## 1. Pemahaman Masalah

Proses saat ini: siswa mengumpulkan data dan dokumen, menyerahkannya ke operator, operator mengetik semuanya ke Excel, asesor menilai manual, siswa yang direkomendasikan disurvei ke rumah, lalu sekolah memutuskan kelayakan.

Masalah yang muncul dari skala 1.000+ siswa:
- **Memakan waktu dan tenaga**: input dan pemeriksaan dilakukan satu per satu.
- **Rawan salah input**: data diketik ulang oleh operator.
- **Status sulit dilacak**: siswa dan pihak sekolah tidak punya satu tempat untuk melihat posisi pengajuan.

Solusi yang diharapkan: mengotomasi administrasi, pengolahan data, dan penilaian awal sebelum survei rumah.

## 2. Pendekatan Penyelesaian

Prosesnya dipindahkan ke aplikasi web dengan alur bertahap dan peran yang jelas:

```
Siswa (tanpa login) -> Menunggu Verifikasi -> Operator verifikasi -> Terverifikasi
   -> Asesor: Direkomendasikan / Tidak Direkomendasikan
   -> Survei rumah -> nilai survei:
        >= 70  : Disetujui (otomatis)
        < 50   : Ditolak (otomatis)
        50-69  : Sudah Disurvei -> Admin memutuskan manual
Di tahap awal, data/dokumen bermasalah dapat ditandai "Data Tidak Valid".
```

Poin utamanya:
1. **Portal siswa tanpa login** (`/ajukan`, dibuka dari halaman depan `/`): siswa mengisi form dan mengunggah dokumen sendiri, lalu mendapat **kode tiket**. Status dipantau di `/cek-status` dengan tiket + NIS. Tahap ini bertujuan untuk menghilangkan sumber salah ketik oleh operator.
2. **Verifikasi operator**: data dari siswa tidak langsung dipercaya. Operator mencocokkannya dengan dokumen, boleh mengoreksi, lalu memverifikasi atau menandai tidak valid.
3. **Penilaian awal otomatis**: setiap pengajuan langsung mendapat skor 0-100 berdasarkan aturan yang sama untuk semua siswa, sehingga konsisten. Skor hanya **saran** untuk asesor, keputusan tetap pada penilaian asesor.
4. **Bobot penilaian dapat diatur Admin dan berversi** (v1, v2, ...) dengan riwayat dan tombol "Jadikan Aktif".
5. **Keputusan otomatis hanya setelah asesor memberikan nilai survei rumah** (nilai survei tinggi atau sangat rendah). Kasus abu-abu tetap diputuskan Admin.
6. **Koreksi kesalahan manusia** oleh Admin (mundurkan status, buka NIS untuk pengajuan ulang),  harus dengan alasan.

### Peran

| Peran | Hak Akses |
|---|---|
| Siswa (tanpa login) | Mengajukan bantuan, cek status dengan tiket + NIS |
| Operator | Input langsung pengajuan bantuan, verifikasi pengajuan siswa, koreksi data, tandai Data Tidak Valid |
| Asesor | Merekomendasikan atau tidak, menginput hasil survei, tandai Data Tidak Valid |
| Admin | Semua hak akses di atas, keputusan manual (nilai survei 50-69), mengatur bobot, menambah pengguna, koreksi |

### Skor otomatis (bobot bawaan v1)

| Komponen | Bobot | Aturan |
|---|---|---|
| Penghasilan orang tua per bulan | 40 | makin kecil makin tinggi: <= Rp1,5 jt = 100%, <= 2,5 jt = 75%, <= 3,5 jt = 50%, <= 5 jt = 25%, di atas 5 jt = 0% |
| Jumlah tanggungan | 20 | Tiap 1 tanggungan dapat 4 poin. Maksimal 20 poin (5 tanggungan atau lebih). |
| Status rumah | 15 | Menumpang 100%, Sewa 67%, Milik 20% |
| Kelengkapan dokumen | 25 | SKTM 60%, KK 20%, bukti penghasilan 20% (berdasarkan berkas yang benar-benar diunggah) |

Ambang bawaan: skor >= 70 diberi label "disarankan lanjut survei", survei >= 70 auto-setuju, survei < 50 auto-tolak. Bobot dan ketiga ambang dapat diubah Admin di menu **Pengaturan Penilaian**.

## 3. Asumsi dan Keputusan Teknis

**Asumsi proses**
- **Survei rumah dilakukan di luar aplikasi**. Aplikasi hanya mencatat hasilnya, dan yang menginputnya adalah Asesor.
- **Admin dapat melakukan semua aksi** 
- **Pengajuan ulang** hanya untuk Data Tidak Valid yang ditandai boleh diajukan ulang, atau NIS yang dibuka Admin. Pengajuan yang sedang berjalan, Disetujui, Ditolak, dan Tidak Direkomendasikan tidak bisa diajukan lagi.
- **Semua data diri dan keluarga wajib diisi**
- **Dokumen bersifat opsional**, tetapi memengaruhi skor kelengkapan dokumen.
- **Dokumen disimulasikan tanpa verifikasi eksternal**, sesuai ketentuan studi kasus. Operator memeriksanya secara manual.
- Tahun ajaran berjalan Juli-Juni. Untuk form siswa, tahun ajaran **ditetapkan server** dari tanggal saat ini (siswa tidak bisa mengubahnya, supaya aturan satu NIS per tahun ajaran tidak bisa dihindari). Operator mengisinya dengan format `2026/2027`.

**Keputusan teknis dan alasannya**

- **Semua data pengajuan ditempatkan di satu tabel (`Application`).** 
Satu pengajuan sama dengan satu baris, jadi tidak perlu menggabungkan banyak tabel untuk melihat satu data.

- **Penilaian memakai aturan yang jelas** 
 Rincian skor juga dilihat di halaman detail, sehingga asesor tahu dari mana angkanya muncul.

- **Setiap perubahan bobot disimpan sebagai versi baru (v1, v2, dan seterusnya), dan versi lama tidak pernah diubah.** 
Skor tiap pengajuan bisa dilacak: dihitung pakai bobot versi berapa. Kalau Admin mengisi bobot yang persis sama dengan versi lama, sistem tidak membuat versi baru, hanya mengaktifkan lagi versi lama.

- **Saat Admin pindah versi bobot, hanya pengajuan yang belum dinilai asesor yang dihitung ulang.** 
Pengajuan berstatus Menunggu Verifikasi dan Terverifikasi. Skor yang sudah dilihat asesor tidak boleh berubah secara otomatis, sedangkan pengajuan yang belum dilihat siapa pun mengikuti versi yg aktif.

- **Berkas dokumen saya simpan langsung di database (SQL Server).** 
Tidak perlu folder terpisah, berkasnya ikut ter-backup bersama database, dan penguji cukup menjalankan `db push` tanpa pengaturan tambahan.

- **Ukuran file dibatasi 2 MB, dan gambar otomatis dikecilkan di browser.** 
Agar database tidak membengkak. Estimasi dengan rata-rata 500 KB × 3 berkas × 1.000 siswa, totalnya sekitar 1-2 GB.

- **Dokumen dihapus kalau pengajuan Ditolak, Tidak Direkomendasikan, atau Data Tidak Valid.** 
Riwayat pengajuannya tetap tersimpan. Alasannya, dokumen seperti SKTM itu data pribadi, jadi lebih baik tidak disimpan lebih lama dari yang dibutuhkan. Dokumen hanya disimpan untuk pengajuan yang masih berjalan dan yang Disetujui.

- **Aturan "satu NIS satu pengajuan" cek lewat kode program**
Soalnya bisa tidaknya mengajukan lagi bergantung pada status pengajuan terakhir (misalnya Data Tidak Valid yang boleh diajukan ulang).

- **Login memakai cookie yang tidak bisa dibaca JavaScript (`httpOnly`), dan role dicek ke database di setiap permintaan.** 
Cara ini lebih aman dari pencurian token login. Kalau peran seseorang diubah Admin, perubahannya langsung berlaku tanpa menunggu orang itu login ulang.

- **Jumlah permintaan dibatasi.** 
Form publik maksimal 30 permintaan per 15 menit per IP, dan login maksimal 10 kali gagal per 15 menit per IP. Ini untuk mencegah spam di form yang bisa diakses tanpa login, dan mencegah orang menebak password berkali-kali.

- **Cek status mewajibkan kode tiket dan NIS, dan skor tidak ditampilkan.**
Kode tiket saja kurang aman karena bisa ditebak, sehingga perlu input NIS juga. Skor juga sengaja disembunyikan karena siswa tidak perlu melihatnya, dan itu hanya saran untuk asesor.

## 4. Cara Menjalankan

**Prasyarat:** Node.js 20.19+ (atau 22.12+), SQL Server dengan TCP/IP aktif di port 1433.

### Backend
```bash
cd backend
npm install
cp .env.example .env       
npx prisma db push          # membuat database dan tabel
npm run db:seed             # membuat akun Admin dan bobot v1
npm run dev                 # http://localhost:3000
```

Contoh `DATABASE_URL`:
```
sqlserver://localhost:1433;database=Nyala;user=sa;password=password;trustServerCertificate=true
```

### Frontend
```bash
cd frontend
npm install
cp .env.example .env        
npm run dev                 # http://localhost:5173
```

### Akun dan data demo
Seed hanya membuat satu akun: **admin@mail.com** / **password123**. Petugas login di `/login` atau lewat button Login Petugas. 

Data pengajuan dibuat di dalam aplikasi, dengan langkah demo berikut:
1. Login sebagai Admin, buka **Pengguna**, buat akun **Operator** dan **Asesor** (password minimal 8 karakter).
2. Buka `/ajukan` (tanpa login), isi form dan unggah beberapa gambar atau PDF berukuran kecil sebagai dokumen. Catat kode tiketnya
3. Cek `/cek-status` dengan tiket dan NIS: status **Menunggu Verifikasi**.
4. Login sebagai Operator, buka pengajuan, lihat dokumen, lalu **Verifikasi**. Statusnya menjadi **Terverifikasi (menunggu penilaian)** dan skor muncul secara otomatis.
5. Login sebagai Asesor, **Rekomendasikan**, lalu input nilai survei.
6. Sebagai Admin, bisa melakukan pengubahan parameter epnilaian **Pengaturan Penilaian** dan **Koreksi Admin** (mundurkan status).
7. Sebagai Operator, bisa tandai Data Tidak Valid.

## 5. Keterbatasan dan Potensi Pengembangan

**Keterbatasan**
- **NIS tidak divalidasi** terhadap data induk siswa. Siswa bisa mengisi NIS atau data apa pun, dan hanya verifikasi operator yang menjadi penyaring.
- **Dokumen tidak diverifikasi keasliannya** (tanpa integrasi eksternal, sesuai ketentuan).
- **Penyimpanan dokumen di database** cukup untuk skala sekolah, tapi tidak ideal untuk volume besar.
- **Belum ada tes otomatis.** Alur diuji manual.
- **Input satu per satu**: belum ada impor massal (CSV/Excel) untuk data awal.
- **Kode tiket yang hilang tidak bisa dipulihkan**, siswa perlu menghubungi petugas, yang dapat mencari pengajuannya lewat nama atau NIS.
- Belum ada manajemen pengguna lanjutan: ubah atau reset password, mengedit, atau menonaktifkan akun lewat antarmuka.
- **Tipe file hanya divalidasi dari klaim browser** (JPG, PNG, PDF), isi file belum diperiksa. Di sisi lain, berkas hanya disajikan lewat endpoint yang butuh login dan tidak dijalankan di server.
- **Pencegahan NIS ganda berbasis kode, bukan constraint database**, sehingga dua pengiriman yang benar-benar bersamaan berpotensi lolos keduanya (tombol kirim sudah dikunci saat memproses, tetapi ini belum dijamin di level database).
- Pembatas request (form publik dan login) memakai memori server, sehingga tidak berbagi antar-instance bila aplikasi dijalankan di beberapa server.
- Survei rumah dicatat sebagai satu nilai dan catatan, belum ada foto atau formulir survei terstruktur.

**Potensi pengembangan**
- **Object storage privat** (misalnya Azure Blob) dengan akses lewat link sementara untuk dokumen. Kode penyimpanan sudah terpusat di satu tempat sehingga mudah diganti.
- Sinkronisasi dengan data induk siswa untuk validasi NIS.
- Notifikasi status ke siswa, dan formulir survei terstruktur dengan foto.
- Kebijakan retensi dan hapus data otomatis serta persetujuan penggunaan data, sesuai **UU Pelindungan Data Pribadi (UU No. 27 Tahun 2022)**, mengingat dokumen seperti SKTM adalah data pribadi dan sebagian siswa di bawah umur.
- Dasbor statistik dan peran Surveyor terpisah.
