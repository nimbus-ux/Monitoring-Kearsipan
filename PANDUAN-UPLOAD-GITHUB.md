# Panduan Memindahkan Dashboard ke Akun GitHub Lain

Paket ini sudah dibersihkan dari riwayat Git, dependency lokal, hasil build,
dan identitas deployment sebelumnya. Nama pengguna GitHub tidak tertanam di
dalam source code sehingga proyek dapat dimasukkan ke akun mana pun.

## Cara 1 — Upload melalui website GitHub

1. Masuk ke akun GitHub tujuan.
2. Buka <https://github.com/new>.
3. Buat repository baru, misalnya `dashboard-monitoring-kearsipan`.
4. Jangan mencentang pembuatan README, `.gitignore`, atau license karena sudah
   tersedia di dalam paket.
5. Ekstrak ZIP ini di komputer.
6. Pada halaman repository baru, pilih **uploading an existing file**.
7. Tarik seluruh isi folder hasil ekstraksi ke area upload. Pastikan file
   `package.json`, folder `app`, dan folder `public` berada langsung pada root
   repository, bukan di dalam folder tambahan.
8. Isi pesan commit, misalnya `Initial dashboard source`, lalu pilih
   **Commit changes**.

## Cara 2 — Upload menggunakan Git pada komputer

Jalankan perintah berikut dari folder hasil ekstraksi. Ganti alamat repository
sesuai akun tujuan.

```bash
git init
git add .
git commit -m "Initial dashboard source"
git branch -M main
git remote add origin https://github.com/USERNAME-BARU/dashboard-monitoring-kearsipan.git
git push -u origin main
```

## Menjalankan dashboard secara lokal

Gunakan Node.js versi 22 atau lebih baru.

```bash
npm install
npm run dev
```

## Memperbarui spreadsheet

Template data berada di:

```text
public/data/monitoring-kearsipan.csv
```

File tersebut dapat diedit menggunakan Microsoft Excel atau Google Sheets dan
disimpan kembali dalam format CSV. Setelah repository tersedia secara publik,
buka **Pengaturan Data** pada dashboard, lalu tempel tautan file GitHub seperti:

```text
https://github.com/USERNAME-BARU/NAMA-REPOSITORY/blob/main/public/data/monitoring-kearsipan.csv
```

Dashboard akan mengubah tautan tersebut menjadi tautan raw secara otomatis dan
memeriksa perubahan data setiap lima menit.

## Catatan penerbitan

Memasukkan source code ke GitHub tidak otomatis menerbitkan website. Repository
dapat dihubungkan ke layanan hosting yang mendukung aplikasi React/Next.js.
GitHub Pages memerlukan konfigurasi build statis tambahan, sehingga jangan
mengaktifkan Pages sebelum konfigurasi tersebut disiapkan.
