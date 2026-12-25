-- ============================================================================
-- eyeSpy — Data Kejahatan DIY 2021–2023 (pelengkap seed-real-diy-2024-2026.sql)
--
-- Cara memuat:
--   * npm run db:setup          basis data baru (mengosongkan data lama lebih dulu)
--   * npm run db:add-2021-2023  basis data yang sudah berisi; laporan warga tetap ada
-- Aman dijalankan ulang. Yang dihapus hanya baris kategori BPS 2021–2023 milik file ini.
--
-- CAKUPAN ANGKA (dipakai aplikasi lewat src/lib/data-scope.ts)
--   * statistik_polda_diy: total 2022–2025 memuat kecelakaan lalu lintas (laka lantas),
--     total 2021 dan 2026 tidak. Kenaikan 4.886 -> 12.095 BUKAN kenaikan kejahatan.
--     Untuk 2022 dan 2023 hal ini tertulis di sumber: kejahatan umum dan laka lantas
--     berkisar 900–1.000 kasus per bulan (Harian Jogja, 28 Des 2023). Untuk 2024 dan 2025
--     disimpulkan dari angka bulanannya yang setara.
--   * statistik_wilayah: 2021–2023 dari BPS, 2024–2025 dari rilis tiap Polres. Cara
--     menghitungnya berbeda, jadi keduanya tidak boleh disambung atau dijumlahkan.
--   * statistik_kategori: 2021–2023 dari survei BPS yang cakupannya berubah tiap tahun
--     (total 2.973, 4.240, 7.206). Pakai untuk komposisi dalam satu tahun, bukan tren.
--
-- Insiden: setiap baris dicek ke artikel pada komentar di atasnya. Jam 00:00:00
-- berarti jam kejadian tidak disebut pasti di sumber.
-- ============================================================================

USE `eyeSpy`;

-- 1. Statistik tahunan Polda DIY
--    2021 : https://radarjogja.jawapos.com/sleman/2301020011/perkara-kejahatan-turun-kasus-lainnya-naik
--           https://jogjapolitan.harianjogja.com/read/2021/12/29/510/1092046/kasus-kriminal-di-jogja-naik-sepanjang-2021-sleman-paling-banyak
--           https://www.inews.id/regional/yogya/polda-diy-catat-5350-kecelakaan-lalu-lintas-sepanjang-2021-452-korban-meninggal
--    2022 : https://jogjapolitan.harianjogja.com/read/2023/12/28/512/1159668/kriminalitas-di-diy-menurun-ini-4-kasus-yang-menonjol-sepanjang-2023
INSERT INTO `statistik_polda_diy`
  (`tahun`, `crime_total`, `crime_clearance`, `clearance_rate`, `crime_index`, `crime_rate`, `crime_clock`, `laka_lantas`, `periode_label`, `sumber_resmi`, `catatan`)
VALUES
  (2021, 4886, 2885, 59.05, NULL, 126, NULL, 5350, '2021 (tanpa laka lantas)', 'Rilis Akhir Tahun Polda DIY 2021 & 2022 (Harian Jogja, Radar Jogja, iNews)', 'Cakupan berbeda dari 2022–2025: tidak memuat kecelakaan lalu lintas. Rilis 29 Des 2021 menyebut 4.885 kasus, dikoreksi menjadi 4.886 pada rilis 2022. Clearance rate dihitung dari 2.885/4.886; crime rate dari 12,59 per 10.000 penduduk.'),
  (2022, 12095, 7716, 63.79, NULL, NULL, NULL, 7188, '2022 (Pembanding rilis 2023)', 'Rilis Akhir Tahun Polda DIY 2023 (Harian Jogja, Antara)', 'Cakupan sama dengan 2023–2025, yaitu termasuk kecelakaan lalu lintas. Dengan cakupan lama (tanpa laka lantas), rilis 31 Des 2022 mencatat 4.710 kasus dan 3.128 selesai (dihitung 66,41%).')
ON DUPLICATE KEY UPDATE
  `crime_total` = VALUES(`crime_total`), `crime_clearance` = VALUES(`crime_clearance`),
  `clearance_rate` = VALUES(`clearance_rate`), `crime_rate` = VALUES(`crime_rate`),
  `laka_lantas` = VALUES(`laka_lantas`), `periode_label` = VALUES(`periode_label`),
  `sumber_resmi` = VALUES(`sumber_resmi`), `catatan` = VALUES(`catatan`);

-- Baris 2023 sudah ada di seed 2024–2026; yang kosong hanya laka lantas.
UPDATE `statistik_polda_diy` SET `laka_lantas` = 6211 WHERE `tahun` = 2023 AND `laka_lantas` IS NULL;

-- 2. Statistik per kabupaten/kota (BPS DIY, sumber data Polda DIY)
--    https://yogyakarta.bps.go.id/en/statistics-table/3/VlVneFlXOVJOSFpNUzNKcU4zVlFla2syVEZjd1VUMDkjMyMzNDAw/x.html?year=2021  (year=2022, year=2023)
--    kasus_selesai dihitung dari persentase penyelesaian BPS; jumlah lima wilayah
--    sama persis dengan total resmi DIY (3.471, 3.494, 2.617).
INSERT INTO `statistik_wilayah`
  (`tahun`, `kabupaten`, `polres`, `total_kasus`, `kasus_selesai`, `catatan`, `sumber_resmi`)
VALUES
  (2021, 'Sleman',       'Polresta Sleman',     2610, 1445, 'Crime rate 212 per 100.000 penduduk, penyelesaian 55,36%.', 'BPS DIY, Crime Total menurut Kabupaten/Kota 2021'),
  (2021, 'Bantul',       'Polres Bantul',       1322,  936, 'Crime rate 128 per 100.000 penduduk, penyelesaian 70,80%.', 'BPS DIY, Crime Total menurut Kabupaten/Kota 2021'),
  (2021, 'Yogyakarta',   'Polresta Yogyakarta',  633,  509, 'Crime rate 145 per 100.000 penduduk, penyelesaian 80,41%.', 'BPS DIY, Crime Total menurut Kabupaten/Kota 2021'),
  (2021, 'Kulon Progo',  'Polres Kulon Progo',   485,  375, 'Crime rate 112 per 100.000 penduduk, penyelesaian 77,32%.', 'BPS DIY, Crime Total menurut Kabupaten/Kota 2021'),
  (2021, 'Gunung Kidul', 'Polres Gunungkidul',   281,  206, 'Crime rate 38 per 100.000 penduduk, penyelesaian 73,31%.', 'BPS DIY, Crime Total menurut Kabupaten/Kota 2021'),

  (2022, 'Sleman',       'Polresta Sleman',     2409, 1335, 'Crime rate 212 per 100.000 penduduk, penyelesaian 55,42%.', 'BPS DIY, Crime Total menurut Kabupaten/Kota 2022'),
  (2022, 'Bantul',       'Polres Bantul',       1330,  920, 'Crime rate 133 per 100.000 penduduk, penyelesaian 69,17%.', 'BPS DIY, Crime Total menurut Kabupaten/Kota 2022'),
  (2022, 'Yogyakarta',   'Polresta Yogyakarta',  736,  643, 'Crime rate 196 per 100.000 penduduk, penyelesaian 87,36%.', 'BPS DIY, Crime Total menurut Kabupaten/Kota 2022'),
  (2022, 'Kulon Progo',  'Polres Kulon Progo',   395,  327, 'Crime rate 89 per 100.000 penduduk, penyelesaian 82,78%.', 'BPS DIY, Crime Total menurut Kabupaten/Kota 2022'),
  (2022, 'Gunung Kidul', 'Polres Gunungkidul',   296,  269, 'Crime rate 39 per 100.000 penduduk, penyelesaian 90,88%.', 'BPS DIY, Crime Total menurut Kabupaten/Kota 2022'),

  (2023, 'Sleman',       'Polresta Sleman',     2667,  929, 'Crime rate 232 per 100.000 penduduk, penyelesaian 34,83%.', 'BPS DIY, Crime Total menurut Kabupaten/Kota 2023'),
  (2023, 'Bantul',       'Polres Bantul',       1016,  695, 'Crime rate 100 per 100.000 penduduk, penyelesaian 68,41%.', 'BPS DIY, Crime Total menurut Kabupaten/Kota 2023'),
  (2023, 'Yogyakarta',   'Polresta Yogyakarta',  818,  592, 'Crime rate 216 per 100.000 penduduk, penyelesaian 72,37%.', 'BPS DIY, Crime Total menurut Kabupaten/Kota 2023'),
  (2023, 'Kulon Progo',  'Polres Kulon Progo',   406,  261, 'Crime rate 90 per 100.000 penduduk, penyelesaian 64,29%.', 'BPS DIY, Crime Total menurut Kabupaten/Kota 2023'),
  (2023, 'Gunung Kidul', 'Polres Gunungkidul',   286,  140, 'Crime rate 37 per 100.000 penduduk, penyelesaian 48,95%.', 'BPS DIY, Crime Total menurut Kabupaten/Kota 2023')
ON DUPLICATE KEY UPDATE
  `polres` = VALUES(`polres`), `total_kasus` = VALUES(`total_kasus`),
  `kasus_selesai` = VALUES(`kasus_selesai`), `catatan` = VALUES(`catatan`),
  `sumber_resmi` = VALUES(`sumber_resmi`);

-- 3. Statistik menurut jenis kejahatan (BPS DIY, Statistik Politik dan Keamanan, Tabel 13)
--    Edisi 2022 (hlm. 55) memuat 2021 dan 2022; edisi 2023 (hlm. 49) memuat 2022 dan 2023.
--    Tabel 14 edisi 2022 lebih rinci, tetapi kolom 2021-nya terhitung dobel
--    (pembunuhan 18 = 2 x 9, curas 116 = 2 x 58), jadi tidak dipakai.
--    Nama kelompok disingkat supaya muat di grafik. Nama lengkapnya di BPS diawali "Kejahatan
--    terhadap ..." atau "Kejahatan terkait ..."; hak milik/barang meliputi pencurian, curat,
--    curanmor, perusakan, pembakaran, dan penadahan.
DELETE FROM `statistik_kategori` WHERE `tahun` BETWEEN 2021 AND 2023 AND `sumber_resmi` LIKE 'BPS DIY%';

INSERT INTO `statistik_kategori`
  (`tahun`, `nama_jenis`, `jumlah`, `cakupan`, `sumber_resmi`)
VALUES
  (2021, 'Penipuan, penggelapan, korupsi',    1154, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022, Tabel 13'),
  (2021, 'Hak milik/barang (pencurian dll.)', 1122, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022, Tabel 13'),
  (2021, 'Narkotika',                          357, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022, Tabel 13'),
  (2021, 'Fisik/badan',                        232, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022, Tabel 13'),
  (2021, 'Hak milik dengan kekerasan',          58, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022, Tabel 13'),
  (2021, 'Kesusilaan',                          37, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022, Tabel 13'),
  (2021, 'Nyawa',                                9, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022, Tabel 13'),
  (2021, 'Kemerdekaan orang',                    3, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022, Tabel 13'),
  (2021, 'Ketertiban umum',                      1, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022, Tabel 13'),

  (2022, 'Hak milik/barang (pencurian dll.)', 1623, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022 & 2023, Tabel 13'),
  (2022, 'Penipuan, penggelapan, korupsi',    1366, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022 & 2023, Tabel 13'),
  (2022, 'Fisik/badan',                        525, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022 & 2023, Tabel 13'),
  (2022, 'Narkotika',                          464, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022 & 2023, Tabel 13'),
  (2022, 'Ketertiban umum',                    148, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022 & 2023, Tabel 13'),
  (2022, 'Kesusilaan',                          62, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022 & 2023, Tabel 13'),
  (2022, 'Hak milik dengan kekerasan',          36, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022 & 2023, Tabel 13'),
  (2022, 'Nyawa',                               11, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022 & 2023, Tabel 13'),
  (2022, 'Kemerdekaan orang',                    5, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2022 & 2023, Tabel 13'),

  (2023, 'Penipuan, penggelapan, korupsi',    2733, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2023, Tabel 13'),
  (2023, 'Hak milik/barang (pencurian dll.)', 2278, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2023, Tabel 13'),
  (2023, 'Fisik/badan',                        959, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2023, Tabel 13'),
  (2023, 'Narkotika',                          780, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2023, Tabel 13'),
  (2023, 'Ketertiban umum',                    226, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2023, Tabel 13'),
  (2023, 'Kesusilaan',                         123, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2023, Tabel 13'),
  (2023, 'Hak milik dengan kekerasan',          80, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2023, Tabel 13'),
  (2023, 'Nyawa',                               20, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2023, Tabel 13'),
  (2023, 'Kemerdekaan orang',                    7, 'Survei BPS DIY', 'BPS DIY, Statistik Politik dan Keamanan 2023, Tabel 13')
ON DUPLICATE KEY UPDATE
  `jumlah` = VALUES(`jumlah`), `cakupan` = VALUES(`cakupan`), `sumber_resmi` = VALUES(`sumber_resmi`);

-- 4. Lokasi kejadian. Id mulai 101 supaya tidak bertabrakan dengan id 1–32 di seed 2024–2026.
--    Kapanewon Wates sudah ada di seed itu (id 30), jadi dipakai ulang.
INSERT INTO `tempat` (`id_tempat`, `nama_tempat`, `kabupaten`, `gambar`) VALUES
  -- Kota Yogyakarta
  (101, 'Jl. Pasar Kembang, Gedongtengen', 'Yogyakarta', '/images/footage.webp'),
  (102, 'Kawasan Kotagede', 'Yogyakarta', '/images/footage.webp'),
  (103, 'Alun-Alun Utara Yogyakarta', 'Yogyakarta', '/images/footage.webp'),
  (104, 'Jl. Veteran, Pandeyan, Umbulharjo', 'Yogyakarta', '/images/veteran.jpg'),
  (105, 'Jl. Gedongkuning', 'Yogyakarta', '/images/gedongkuning.jpg'),
  (106, 'Glagahsari, Umbulharjo', 'Yogyakarta', '/images/footage.webp'),
  (107, 'Jl. Rejowinangun, Kotagede', 'Yogyakarta', '/images/footage.webp'),
  (108, 'Kemantren Wirobrajan', 'Yogyakarta', '/images/footage.webp'),
  (109, 'Titik Nol Kilometer', 'Yogyakarta', '/images/titik_nol.jpg'),
  (110, 'Jl. Tamansiswa, Mergangsan', 'Yogyakarta', '/images/footage.webp'),
  (111, 'Jl. Suryowijayan, Mantrijeron', 'Yogyakarta', '/images/footage.webp'),
  -- Kabupaten Sleman
  (112, 'Jl. Godean–Ngapak, Moyudan', 'Sleman', '/images/footage.webp'),
  (113, 'Ngemplak, Sendangadi, Mlati', 'Sleman', '/images/footage.webp'),
  (114, 'Jl. Nologaten, Caturtunggal, Depok', 'Sleman', '/images/footage.webp'),
  (115, 'Jl. Siliwangi (Ring Road Barat), Banyuraden, Gamping', 'Sleman', '/images/footage.webp'),
  (116, 'Jl. Kaliurang', 'Sleman', '/images/simpang_jakal.png'),
  (117, 'Jl. Magelang Km 5,8', 'Sleman', '/images/footage.webp'),
  (118, 'Kawasan Babarsari, Caturtunggal, Depok', 'Sleman', '/images/footage.webp'),
  (119, 'Jl. Kaliurang Km 18, Pakem', 'Sleman', '/images/footage.webp'),
  (120, 'Krapyak, Triharjo', 'Sleman', '/images/footage.webp'),
  -- Kabupaten Bantul
  (121, 'Bangunharjo, Sewon', 'Bantul', '/images/footage.webp'),
  (122, 'Jl. PGRI I Sonosewu, Ngestiharjo, Kasihan', 'Bantul', '/images/footage.webp'),
  (123, 'Swalayan DM 3, Banguntapan', 'Bantul', '/images/footage.webp'),
  (124, 'Jl. Godean, Ngestiharjo, Kasihan', 'Bantul', '/images/footage.webp'),
  (125, 'Pasar Angkruksari, Kretek', 'Bantul', '/images/footage.webp'),
  (126, 'Jl. Parangtritis Km 19,5, Bambanglipuro', 'Bantul', '/images/footage.webp'),
  (127, 'Kawasan Wisata Parangtritis', 'Bantul', '/images/parangtritis.jpg'),
  (128, 'Jl. Bugisan, Kasihan', 'Bantul', '/images/footage.webp'),
  (129, 'Krajan, Poncosari, Srandakan', 'Bantul', '/images/footage.webp'),
  -- Kabupaten Kulon Progo
  (130, 'Wisma Sermo', 'Kulon Progo', '/images/footage.webp'),
  (131, 'Dermaga Wisata Pantai Glagah', 'Kulon Progo', '/images/footage.webp'),
  (132, 'Kantor Pos Panjatan', 'Kulon Progo', '/images/footage.webp'),
  (133, 'Jl. Trisik, Nomporejo, Galur', 'Kulon Progo', '/images/footage.webp'),
  (134, 'Sermo Lor, Kokap', 'Kulon Progo', '/images/footage.webp'),
  (135, 'SMAN 1 Wates', 'Kulon Progo', '/images/footage.webp'),
  (136, 'Dusun Tempel, Pendoworejo, Girimulyo', 'Kulon Progo', '/images/footage.webp'),
  (137, 'Jogoyudan, Wates', 'Kulon Progo', '/images/footage.webp'),
  -- Kabupaten Gunung Kidul
  (138, 'Karangduwet, Paliyan', 'Gunung Kidul', '/images/footage.webp'),
  (139, 'Banyusoco, Playen', 'Gunung Kidul', '/images/footage.webp'),
  (140, 'Pantai Ngrawe, Kemadang, Tanjungsari', 'Gunung Kidul', '/images/ngrawe.jpg'),
  (141, 'Siraman, Wonosari', 'Gunung Kidul', '/images/footage.webp'),
  (142, 'Kapanewon Girisubo', 'Gunung Kidul', '/images/footage.webp'),
  (143, 'Balai Dusun Wuni, Nglindur, Girisubo', 'Gunung Kidul', '/images/footage.webp')
ON DUPLICATE KEY UPDATE
  `nama_tempat` = VALUES(`nama_tempat`), `kabupaten` = VALUES(`kabupaten`), `gambar` = VALUES(`gambar`);

-- 5. Insiden terverifikasi. Id jenis mengikuti seed 2024–2026 (1 Pencurian, 2 Perampokan,
--    3 Kekerasan, 5 Penganiayaan, 6 Vandalisme, 8 Perkelahian Jalanan, 9 Penipuan,
--    11 Narkotika, 12 Klitih). Baris yang sudah ada dilewati.
INSERT INTO `laporan_kejahatan`
  (`jenis_kejahatan`, `tempat_kejadian`, `waktu`, `keterangan`, `pelapor`, `sumber_referensi`, `cctv_camera_id`)
SELECT b.jenis, b.tempat, CAST(b.waktu AS DATETIME), b.keterangan, 'sistem', b.sumber, NULL
FROM (
  -- ==================== 2021 ====================
  -- https://www.inews.id/regional/yogya/pura-pura-jadi-tamu-hotel-pria-ini-curi-handphone-di-ruang-resepsionis/all
  SELECT 1 AS jenis, 101 AS tempat, '2021-01-30 07:00:00' AS waktu, 'AY (30) berpura-pura menjadi tamu hotel di Jl. Pasar Kembang lalu mengambil ponsel dari ruang resepsionis; ditahan di Polsek Gedongtengen.' AS keterangan, 'iNews Yogya / Polsek Gedongtengen' AS sumber
  -- https://www.inews.id/regional/yogya/rekonstruksi-pembunuhan-perempuan-muda-di-kulonprogo-korban-diberi-minuman-soda-dicampur-obat/all
  UNION ALL SELECT 3, 130, '2021-03-23 00:00:00', 'Pembunuhan perempuan D (22) di Wisma Sermo oleh NAF (22), yang kemudian membawa kabur sepeda motor dan barang berharga korban. Pelaku yang sama membunuh satu korban lain di Pantai Glagah.', 'iNews Yogya / Polres Kulon Progo'
  -- https://www.inews.id/regional/yogya/polres-kulonprogo-tangkap-pelaku-pembunuhan-perempuan-muda-difabel-di-pantai-glagah/all
  UNION ALL SELECT 3, 131, '2021-04-02 00:00:00', 'Jasad perempuan T ditemukan pada Jumat malam di bangunan Dermaga Wisata Pantai Glagah. NAF (22) ditangkap keesokan harinya dan mengaku membunuh untuk menguasai sepeda motor korban.', 'iNews Yogya / Polres Kulon Progo'
  -- https://www.inews.id/regional/yogya/polsek-moyudan-sleman-tangkap-residivis-pelaku-perampasan-dengan-senjata-tajam/all
  UNION ALL SELECT 2, 112, '2021-04-15 00:00:00', 'AT (27) dan MS (27) memepet pengendara di Jl. Godean–Ngapak, mengancam dengan pisau, lalu merampas tas berisi uang dan ponsel; keduanya ditangkap Polsek Moyudan.', 'iNews Yogya / Polsek Moyudan'
  -- https://www.medcom.id/nasional/daerah/Wb7x1Jdk-komplotan-curanmor-lintas-pulau-dibekuk-dengan-tembakan
  UNION ALL SELECT 1, 102, '2021-04-24 01:30:00', 'Komplotan pencuri motor asal Lampung beraksi di lima lokasi dalam sehari: Kotagede, Sewon, dan tiga titik di Condongcatur. Polda DIY menangkap delapan pelaku.', 'Medcom.id / Ditreskrimum Polda DIY'
  -- https://www.medcom.id/nasional/daerah/dN6XjaPk-catatan-pidana-yogyakarta-2021-kisah-maut-sate-bersianida-di-kota-gudeg?p=all
  -- https://news.republika.co.id/berita/qsj0ck428/hasil-laboratorium-satai-mengandung-kalium-sianida
  UNION ALL SELECT 3, 121, '2021-04-25 00:00:00', 'Anak pengemudi ojek online (10) meninggal setelah menyantap satai bercampur kalium sianida yang sebenarnya ditujukan untuk orang lain; pelaku NA (25) ditangkap.', 'Medcom.id / Republika / Ditreskrimum Polda DIY'
  -- https://www.inews.id/regional/yogya/incar-pintu-rumah-terbuka-pencuri-handphone-di-gunungkidul-ditangkap-polisi/all
  UNION ALL SELECT 1, 138, '2021-05-13 00:00:00', 'SR (30) mengambil dua ponsel dari rumah warga Karangduwet yang pintunya terbuka; ditangkap Polsek Paliyan bersama Resmob Polres Gunungkidul.', 'iNews Yogya / Polres Gunungkidul'
  -- https://www.inews.id/regional/yogya/tak-kapok-masuk-penjara-residivis-ini-curi-handphone-lagi
  UNION ALL SELECT 1, 113, '2021-07-10 09:00:00', 'Residivis AA (31) berpura-pura berbelanja lalu mengambil ponsel pemilik warung kelontong di Ngemplak, Sendangadi; ditahan di Polsek Mlati.', 'iNews Yogya / Polsek Mlati'
  -- https://www.inews.id/regional/yogya/terlilit-utang-pria-gunungkidul-mencuri-barang-di-pegadaian/all
  UNION ALL SELECT 1, 114, '2021-07-11 00:00:00', 'YNT (23) membobol gerai gadai di Jl. Nologaten dan mengambil barang elektronik milik nasabah; ditangkap Polsek Depok Barat pada 22 Juli 2021.', 'iNews Yogya / Polsek Depok Barat'
  -- https://www.inews.id/regional/yogya/tanpa-sebab-yang-jelas-pria-ini-tusuk-pegawai-angkringan-alun-alun-utara/all
  UNION ALL SELECT 5, 103, '2021-09-20 19:15:00', 'FA (46) menusuk leher pegawai angkringan di Alun-Alun Utara tanpa sebab yang jelas; ditangani Polresta Yogyakarta.', 'iNews Yogya / Polresta Yogyakarta'
  -- https://www.liputan6.com/news/read/4669019/polisi-bongkar-2-pabrik-obat-keras-ilegal-di-yogyakarta  (dua baris)
  UNION ALL SELECT 11, 122, '2021-09-21 00:00:00', 'Bareskrim Polri menemukan gudang produksi obat keras ilegal di Jl. PGRI I Sonosewu No. 158 dan menangkap penanggung jawabnya, WZ.', 'Liputan6.com / Bareskrim Polri'
  UNION ALL SELECT 11, 115, '2021-09-22 02:15:00', 'Pengembangan dari gudang obat keras ilegal di Kasihan: Bareskrim Polri mendatangi pabrik kedua di Banyuraden, Gamping, berdasarkan keterangan LSK alias D.', 'Liputan6.com / Bareskrim Polri'
  -- https://www.medcom.id/nasional/daerah/nN9Xoz9K-kejahatan-jalanan-di-diy-meningkat-selama-2021
  UNION ALL SELECT 12, 116, '2021-12-27 00:00:00', 'Kejahatan jalanan pada Senin dini hari di Jl. Kaliurang; korban luka di beberapa bagian tubuh akibat senjata tajam. Lima terduga pelaku ditangkap.', 'Medcom.id / Polda DIY'

  -- ==================== 2022 ====================
  -- https://www.cnnindonesia.com/nasional/20220125111701-12-750841/masih-bebas-bersyarat-pelaku-klitih-di-yogyakarta-bacok-pemotor
  -- https://www.inews.id/regional/yogya/polisi-tangkap-5-pelaku-klitih-di-jogja-semuanya-berstatus-pelajar/all
  UNION ALL SELECT 12, 104, '2022-01-12 05:00:00', 'Rombongan sembilan orang mengejar dan membacok punggung pemuda yang hendak berolahraga; lima remaja ditangkap Polsek Umbulharjo, tiga di antaranya pernah terlibat kasus serupa.', 'CNN Indonesia / iNews Yogya / Polsek Umbulharjo'
  -- https://www.inews.id/regional/yogya/komplotan-pengutil-lintas-provinsi-dibekuk-usai-mencuri-di-swalayan
  UNION ALL SELECT 1, 123, '2022-02-22 00:00:00', 'Komplotan pengutil lintas provinsi beraksi di Swalayan DM 3 Banguntapan; tujuh pelaku ditangkap Satreskrim Polres Bantul di Salatiga.', 'iNews Yogya / Polres Bantul'
  -- https://www.detik.com/jateng/hukum-dan-kriminal/d-6016181/geger-anak-dprd-kebumen-tewas-jadi-korban-klithih-di-jogja
  UNION ALL SELECT 12, 105, '2022-04-03 02:00:00', 'Seorang pelajar (18) tewas akibat sabetan benda yang diduga gir di Jl. Gedongkuning. Rombongannya mengejar kelompok pemotor yang menggeber motor, lalu kelompok itu berbalik menyerang; ditangani Ditreskrimum Polda DIY.', 'detikJateng / Ditreskrimum Polda DIY'
  -- https://www.inews.id/regional/yogya/bobol-3-kantor-pos-pemuda-asal-sukabumi-gondol-uang-blt
  UNION ALL SELECT 1, 132, '2022-05-13 00:00:00', 'MA (23) dan rekannya membobol Kantor Pos Panjatan untuk mencari uang bantuan langsung tunai, tetapi tidak mendapat uang; kantor pos di Kokap dan Bantul juga jadi sasaran. Satu pelaku buron.', 'iNews Yogya / Polres Kulon Progo'
  -- https://www.inews.id/regional/yogya/polres-bantul-bongkar-sindikat-pengutil-lintas-provinsi-9-tersangka-ditangkap
  UNION ALL SELECT 1, 124, '2022-05-14 16:00:00', 'Komplotan sembilan pengutil lintas provinsi beraksi di swalayan Mirota Kampus Jl. Godean; semuanya ditangkap Satreskrim Polres Bantul.', 'iNews Yogya / Polres Bantul'
  -- https://www.detik.com/jateng/hukum-dan-kriminal/d-6094171/maling-gabah-di-kulon-progo-diciduk-gondol-11-karung-sebulan
  UNION ALL SELECT 1, 133, '2022-05-22 00:00:00', 'Pencurian sekarung gabah di Jl. Trisik terekam CCTV dan viral; S (44) ditangkap Polsek Galur dan ternyata sudah lima kali beraksi selama Mei 2022 dengan total 11 karung.', 'detikJateng / Polres Kulon Progo'
  -- https://www.inews.id/regional/yogya/3-remaja-kulonprogo-ditangkap-saat-membobol-bengkel-di-waduk-sermo
  UNION ALL SELECT 1, 134, '2022-06-01 00:00:00', 'Tiga pemuda tertangkap tangan membobol bengkel di Sermo Lor pada Rabu dini hari setelah pemilik curiga mendengar suara motor; ditangani Polsek Kokap.', 'iNews Yogya / Polsek Kokap'
  -- https://www.inews.id/regional/yogya/sabet-korban-dengan-gir-3-pemuda-asal-playen-ini-berakhir-di-penjara
  UNION ALL SELECT 5, 139, '2022-06-01 00:00:00', 'FK (23), PS (19), dan KDY (23) menyabet remaja AKM (16) dengan gir sepulang menonton pertandingan voli; ditangkap Satreskrim Polres Gunungkidul pada 6 Juni 2022.', 'iNews Yogya / Polres Gunungkidul'
  -- https://www.inews.id/regional/yogya/polres-sleman-usut-kasus-penganiayaan-di-cafe-holiwings/all
  UNION ALL SELECT 5, 117, '2022-06-04 01:30:00', 'Pengeroyokan terhadap seorang pengunjung di depan sebuah kafe di Jl. Magelang Km 5,8 setelah adu mulut dengan pengunjung lain; diusut Polres Sleman.', 'iNews Yogya / Polres Sleman'
  -- https://www.inews.id/regional/yogya/polres-bantul-gulung-3-pencuri-spesialis-rokok-1-masih-buron/all
  UNION ALL SELECT 1, 125, '2022-06-13 00:00:00', 'Pencurian rokok ketiga dalam lima bulan di Pasar Angkruksari oleh komplotan yang sama; tiga pelaku ditangkap di Tol Cipali pada 14 Juni 2022, satu buron.', 'iNews Yogya / Polres Bantul'
  -- https://www.inews.id/regional/yogya/berdalih-tak-punya-uang-untuk-beli-obat-warga-gunungkidul-curi-televisi-milik-tetangganya
  UNION ALL SELECT 1, 139, '2022-06-28 00:00:00', 'S (41) mencuri televisi, perangkat internet, dan uang dari rumah tetangganya saat korban tertidur; ditangkap Polsek Playen.', 'iNews Yogya / Polsek Playen'
  -- https://www.cnnindonesia.com/nasional/20220704194331-12-817155/polisi-ungkap-pemicu-kericuhan-di-babarsari-yogyakarta
  UNION ALL SELECT 6, 118, '2022-07-04 00:00:00', 'Kericuhan di Babarsari berujung perusakan sejumlah ruko dan sepeda motor, buntut keributan di tempat karaoke pada 2 Juli 2022; ditangani Polda DIY.', 'CNN Indonesia / Polda DIY'
  -- https://www.inews.id/regional/yogya/dikenali-dari-nopol-motor-pencuri-laptop-di-yogyakarta-ditangkap-polisi
  UNION ALL SELECT 1, 106, '2022-07-22 08:00:00', 'Laptop mahasiswa dicuri dari rumah kontrakan di Glagahsari; KSW (27) dan DI (25) ditangkap Polsek Umbulharjo setelah tetangga mencatat pelat nomor pelaku.', 'iNews Yogya / Polsek Umbulharjo'
  -- https://www.inews.id/regional/yogya/kurang-dari-1-jam-3-pemuda-ini-lakukan-pembacokan-di-3-tempat-berbeda/all
  UNION ALL SELECT 12, 107, '2022-08-02 04:00:00', 'Pembacokan acak terhadap tiga korban di Jl. Rejowinangun dan Jl. Kenari dalam waktu kurang dari satu jam; PK (21), RNA (18), dan MAS ditangkap Polresta Yogyakarta.', 'iNews Yogya / Polresta Yogyakarta'
  -- https://www.inews.id/regional/yogya/pencuri-motor-siswa-sman-1-kulonprogo-tertangkap-saat-beraksi-di-karanganyar
  UNION ALL SELECT 1, 135, '2022-08-02 00:00:00', 'Sepeda motor siswa SMAN 1 Wates dicuri AKM (27), pencuri spesialis sekolah; terungkap setelah ia ditangkap Polres Karanganyar pada Januari 2023.', 'iNews Yogya / Polres Kulon Progo'
  -- https://www.medcom.id/nasional/daerah/aNrx5ZWk-terduga-pembunuh-perempuan-di-pantai-gunungkidul-berstatus-mahasiswa
  UNION ALL SELECT 3, 140, '2022-11-15 00:00:00', 'Jasad perempuan RN (25) ditemukan di Pantai Ngrawe; ERW (24) dan AA (37) ditangkap lewat rekaman CCTV dan dijerat pasal pembunuhan berencana.', 'Medcom.id / Polres Gunungkidul'
  -- https://www.merahputih.com/post/read/polisi-tangkap-2-pelaku-pencurian-rumah-jaksa-kpk-di-yogyakarta
  -- https://www.medcom.id/nasional/daerah/3NOP2J2b-dvr-cctv-rumah-jaksa-kpk-di-yogyakarta-ikut-digondol-pencuri
  UNION ALL SELECT 1, 108, '2022-12-24 00:00:00', 'Rumah jaksa KPK berinisial FAN dibobol; laptop, hard disk eksternal, dan DVR CCTV dicuri. Dua pelaku ditangkap Polda DIY di Jakarta pada 2 Januari 2023.', 'MerahPutih / Medcom.id / Polda DIY'

  -- ==================== 2023 ====================
  -- https://www.inews.id/regional/yogya/aksi-curanmor-gegerkan-warga-gunungkidul-beraksi-tengah-hari-dan-tepergok-warga/all
  UNION ALL SELECT 1, 141, '2023-01-05 00:00:00', 'Dua orang mencuri sepeda motor yang baru diparkir di halaman rumah warga Siraman pada siang hari; sempat dikejar warga tetapi lolos.', 'iNews Yogya'
  -- https://www.medcom.id/nasional/daerah/Rb1Ro3dk-6-pelaku-kekerasan-di-titik-nol-kilometer-yogyakarta-ditangkap
  UNION ALL SELECT 5, 109, '2023-02-07 00:00:00', 'Penganiayaan dengan besi dan senjata tajam di Titik Nol Kilometer pada Selasa dini hari, dipicu gesekan dua kelompok; enam terduga pelaku ditangkap Polresta Yogyakarta.', 'Medcom.id / Polresta Yogyakarta'
  -- https://mojok.co/kilas/hukum/klitih-terjadi-lagi-di-jalan-bantul-dinpar-khawatirkan-citra-pariwisata-jogja/
  UNION ALL SELECT 12, 126, '2023-02-11 00:00:00', 'R (18), yang membawa pedang mainan, dikejar lalu ditembak dengan airsoft gun oleh dua orang tak dikenal di Jl. Parangtritis Km 19,5.', 'Mojok / Humas Polres Bantul'
  -- https://www.detik.com/jateng/hukum-dan-kriminal/d-6629681/7-fakta-ayu-tewas-dimutilasi-di-wisma-jakal-sleman
  -- https://www.medcom.id/nasional/daerah/Dkq0VV4b-2-kasus-mutilasi-sadis-gemparkan-kota-gudeg-pada-2023
  UNION ALL SELECT 3, 119, '2023-03-19 23:00:00', 'Jasad perempuan AI (34) ditemukan termutilasi di kamar wisma Jl. Kaliurang Km 18; pelaku HP (23) ditangkap di Temanggung.', 'detikJateng / Medcom.id / Polda DIY'
  -- https://www.inews.id/regional/yogya/residivis-pencurian-sapi-asal-gunungkidul-kembali-ditangkap-saat-beraksi/all
  UNION ALL SELECT 1, 142, '2023-04-22 00:00:00', 'Residivis A alias P (47) diamankan warga setelah mencoba mencuri sapi dari kandang di Girisubo; diproses Polres Gunungkidul.', 'iNews Yogya / Polres Gunungkidul'
  -- https://news.republika.co.id/berita/rupess436/warga-tertembak-pistol-polisi-di-gunung-kidul-briptu-kharisma-jadi-tersangka
  UNION ALL SELECT 3, 143, '2023-05-14 23:00:00', 'Seorang warga meninggal tertembak senjata api polisi saat acara pentas seni dusun; Polda DIY menetapkan Briptu MK (28) sebagai tersangka.', 'Republika / Polda DIY'
  -- https://www.inews.id/regional/yogya/sempat-cekcok-warga-psht-asal-parangtritis-bantul-diduga-dibacok-suporter-sepak-bola/all
  UNION ALL SELECT 5, 127, '2023-05-28 00:00:00', 'Warga Parangtritis terluka di tangan dan kepala akibat senjata tajam setelah menegur rombongan suporter yang memutar musik keras di penginapan; ditangani Polres Bantul.', 'iNews Yogya / Polres Bantul'
  -- https://www.detik.com/jateng/hukum-dan-kriminal/d-6803376/rampok-berparang-beraksi-di-pendoworejo-kulon-progo-gasak-motor-hp
  UNION ALL SELECT 2, 136, '2023-06-03 00:00:00', 'Dua orang bersenjata parang merampas sepeda motor dan ponsel perempuan yang sedang duduk di area persawahan; AS (43) dan penadah M (34) ditangkap, satu pelaku buron.', 'detikJateng / Polres Kulon Progo'
  -- https://www.detik.com/jateng/jogja/d-6755652/rusak-terdampak-tawuran-museum-dewantara-tamsis-jogja-tutup-sementara
  -- https://www.inews.id/regional/yogya/352-simpatisan-psht-dievakuasi-begini-kronologi-kerusuhan-di-jogja-versi-polisi
  UNION ALL SELECT 8, 110, '2023-06-04 00:00:00', 'Bentrok simpatisan perguruan silat dan kelompok suporter di Jl. Tamansiswa pada Minggu malam; sedikitnya 9 orang terluka dan 352 orang dievakuasi ke Polda DIY.', 'detikJateng / iNews Yogya / Polda DIY'
  -- https://www.detik.com/jogja/berita/d-6953809/gegara-akta-cerai-palsu-kedok-pengacara-abal-abal-di-kulon-progo-terbongkar
  UNION ALL SELECT 9, 30, '2023-06-22 00:00:00', 'Pengacara gadungan W (27) menerima Rp12 juta dari pasangan di Wates untuk mengurus perceraian lalu menyerahkan akta cerai palsu; ditangkap Polres Kulon Progo pada 1 September 2023.', 'detikJogja / Polres Kulon Progo'
  -- https://www.detik.com/jogja/berita/d-6865958/rekonstruksi-ungkap-sadisnya-mutilasi-redho-mahasiswa-umy
  UNION ALL SELECT 3, 120, '2023-07-12 00:00:00', 'Pembunuhan disertai mutilasi terhadap mahasiswa R (20) di kos pelaku di Krapyak, Triharjo; potongan tubuh ditemukan di sekitar Sungai Bedog pada 12 Juli malam. Tersangka W (29) dan RD (38).', 'detikJogja / Ditreskrimum Polda DIY'
  -- https://www.medcom.id/nasional/daerah/yNL3xAvK-kaca-spion-dirusak-pedagang-sayur-bacok-pengendara-motor
  UNION ALL SELECT 5, 111, '2023-08-14 00:00:00', 'Pedagang sayur AMM (23) mengejar pengendara motor setelah cekcok di jalan lalu membacok pinggulnya dengan pedang di Jl. Suryowijayan; ditangkap Polresta Yogyakarta.', 'Medcom.id / Polresta Yogyakarta'
  -- https://www.detik.com/jogja/berita/d-6909078/geger-penjual-mertabak-hajar-pedagang-warmindo-dengan-celurit-di-bantul
  UNION ALL SELECT 5, 128, '2023-08-28 17:00:00', 'Penjual martabak TDS (24) menganiaya penjual warmindo ED (51) dengan celurit setelah cekcok di Jl. Bugisan.', 'detikJogja / Polres Bantul'
  -- https://www.detik.com/jogja/berita/d-6991647/apes-maling-motor-di-wates-tertangkap-gegara-nabrak-saat-kabur
  UNION ALL SELECT 1, 137, '2023-10-16 20:30:00', 'DA (43) membawa kabur motor pembeli warung bakmi yang kuncinya masih tertancap; tertangkap setelah menabrak pengguna jalan lain saat dikejar korban.', 'detikJogja / Polsek Wates'
  -- https://www.detik.com/jogja/berita/d-7067962/aniaya-pemotor-di-srandakan-bantul-pakai-celurit-abg-diciduk-polisi
  UNION ALL SELECT 5, 129, '2023-11-26 00:00:00', 'MNH (19) dikejar dua orang lalu disabet celurit di lutut pada Minggu dini hari di Krajan, Poncosari; MWA (16) ditangkap Polres Bantul pada 1 Desember 2023.', 'detikJogja / Polres Bantul'
) AS b
WHERE NOT EXISTS (
  SELECT 1 FROM `laporan_kejahatan` lk
  WHERE lk.`tempat_kejadian` = b.tempat
    AND lk.`jenis_kejahatan` = b.jenis
    AND lk.`waktu` = CAST(b.waktu AS DATETIME)
);
