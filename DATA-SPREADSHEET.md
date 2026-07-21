# Data Spreadsheet Dashboard

Dashboard membaca file CSV yang dapat diedit memakai Microsoft Excel atau
Google Sheets. Template aktif berada di `public/data/monitoring-kearsipan.csv`.

## Kolom wajib

| Kolom | Isi |
| --- | --- |
| `periode` | Periode berformat `YYYY-MM` |
| `unit` | Nama unit kerja |
| `total_arsip` | Jumlah arsip tercatat |
| `registrasi_elarch_persen` | Capaian registrasi 0–100 |
| `backlog_alih_media` | Arsip yang belum dialihmediakan |
| `alih_media_selesai` | Arsip yang selesai dialihmediakan |
| `permintaan_dokumen` | Total permintaan dokumen |
| `sla_terpenuhi` | Jumlah permintaan yang selesai sesuai SLA |

## Menghubungkan repository GitHub

1. Simpan file CSV pada repository GitHub publik.
2. Buka **Pengaturan Data** pada dashboard.
3. Tempel tautan halaman file GitHub, misalnya
   `https://github.com/organisasi/repository/blob/main/data/monitoring.csv`.
4. Pilih **Simpan & sinkronkan**. Dashboard mengubah tautan tersebut menjadi
   tautan raw dan memeriksa pembaruan setiap lima menit.

Untuk repository privat diperlukan endpoint perantara agar token GitHub tidak
disimpan di browser.
