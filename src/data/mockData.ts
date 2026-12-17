import type { BotStatus, Kegiatan, RencanaKinerja } from '../types/database';

export const INITIAL_BOT_STATUS: BotStatus = {
  id: 'main',
  bot_name: 'Bot KipApp Kantor',
  server_url: 'http://10.33.10.25:8787',
  sso_active: true,
  network_ok: true,
  current_task: null,
  last_heartbeat: new Date().toISOString(),
};

export const INITIAL_RENCANA_KINERJA: RencanaKinerja[] = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    kode_rk: 'RK-01',
    tahun: 2026,
    triwulan: 4,
    periode_label: 'SKP 2026 - Triwulan IV',
    nama_rk:
      'Pelaksanaan Pengumpulan, Pemeriksaan, dan Pengolahan Data Survei Statistik Sosial & Ekonomi',
    indikator_kinerja:
      'Persentase dokumen survei sosial ekonomi yang selesai diperiksa dan bersih dari anomali tepat waktu sebesar 100%',
    active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    kode_rk: 'RK-02',
    tahun: 2026,
    triwulan: 4,
    periode_label: 'SKP 2026 - Triwulan IV',
    nama_rk:
      'Penyusunan Publikasi Statistik Daerah, Infografis, dan Analisis Indikator Makro',
    indikator_kinerja:
      'Jumlah publikasi, rilis Berita Resmi Statistik, dan infografis indikator makro yang terbit sesuai jadwal',
    active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    kode_rk: 'RK-03',
    tahun: 2026,
    triwulan: 4,
    periode_label: 'SKP 2026 - Triwulan IV',
    nama_rk:
      'Pembinaan Penyelenggaraan Statistik Sektoral (EPSS) dan Program Desa Cinta Statistik',
    indikator_kinerja:
      'Jumlah perangkat daerah dan desa binaan yang mendapatkan pendampingan penyusunan metadata statistik sektoral',
    active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    kode_rk: 'RK-04',
    tahun: 2026,
    triwulan: 4,
    periode_label: 'SKP 2026 - Triwulan IV',
    nama_rk:
      'Layanan Konsultasi Statistik, Diseminasi Data, dan Pengelolaan Pojok Statistik',
    indikator_kinerja:
      'Persentase permintaan konsultasi dan layanan data mikro di PST yang terselesaikan sesuai standar layanan',
    active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111105',
    kode_rk: 'RK-05',
    tahun: 2026,
    triwulan: 4,
    periode_label: 'SKP 2026 - Triwulan IV',
    nama_rk:
      'Pengelolaan Administrasi Umum, Tata Persuratan, dan Pelaporan Kinerja Internal',
    indikator_kinerja:
      'Persentase laporan evaluasi kinerja internal dan administrasi tim teknis yang tersusun lengkap',
    active: true,
  },
  {
    id: '11111111-1111-4111-8111-111111111106',
    kode_rk: 'RK-06',
    tahun: 2026,
    triwulan: 3,
    periode_label: 'SKP 2026 - Triwulan III',
    nama_rk:
      'Evaluasi Persiapan Sensus Ekonomi dan Pemutakhiran Direktori Usaha',
    indikator_kinerja:
      'Jumlah blok sensus dan direktori usaha yang selesai dimutakhirkan pada Triwulan III',
    active: false,
  },
];

export const INITIAL_KEGIATAN: Kegiatan[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    tanggal: '2026-12-16',
    tanggal_selesai: null,
    jam_mulai: '08:30',
    jam_selesai: '12:00',
    tahun: 2026,
    triwulan: 4,
    judul: 'Verifikasi anomali data Survei Angkatan Kerja Nasional batch 4',
    catatan_mentah:
      'Mengecek 42 dokumen isian responden yang terkena warning pendapatan vs jam kerja di aplikasi pengolahan, konfirmasi ke PML dan perbaiki entri.',
    rk_id: '11111111-1111-4111-8111-111111111101',
    nama_rk_snapshot:
      'Pelaksanaan Pengumpulan, Pemeriksaan, dan Pengolahan Data Survei Statistik Sosial & Ekonomi',
    progress: 100,
    kalimat_capaian:
      'Tersedianya hasil verifikasi dan pembersihan anomali data Survei Angkatan Kerja Nasional batch 4 sebanyak 42 dokumen',
    ai_reason:
      'Kegiatan berkaitan langsung dengan indikator pemeriksaan dan kebersihan anomali dokumen survei sosial ekonomi.',
    link_data_dukung: 'https://drive.google.com/drive/folders/1sakernas-batch4-demo',
    bukti_files: [
      {
        id: 'att-101',
        name: 'rekap_validasi_batch4.xlsx',
        size: 184320,
        mime_type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        uploaded_at: '2026-12-16T07:10:00.000Z',
      },
      {
        id: 'att-102',
        name: 'screenshot_monitoring_entri.png',
        size: 412500,
        mime_type: 'image/png',
        uploaded_at: '2026-12-16T07:11:00.000Z',
      },
    ],
    drive_synced: true,
    masuk_capaian_skp: true,
    kirim_langsung: true,
    status: 'terkirim',
    kipapp_synced_at: '2026-12-16 14:25',
    kipapp_entry_ref: 'KIP-20261216-0842',
    error_log: null,
    retry_count: 0,
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    tanggal: '2026-12-15',
    tanggal_selesai: '2026-12-16',
    jam_mulai: null,
    jam_selesai: null,
    tahun: 2026,
    triwulan: 4,
    judul: 'Finalisasi layout infografis indikator kemiskinan dan ketenagakerjaan 2026',
    catatan_mentah:
      'Merapikan tabel lampiran dan desain 4 halaman infografis indikator kemiskinan dan pengangguran terbuka untuk publikasi akhir tahun.',
    rk_id: '11111111-1111-4111-8111-111111111102',
    nama_rk_snapshot:
      'Penyusunan Publikasi Statistik Daerah, Infografis, dan Analisis Indikator Makro',
    progress: 100,
    kalimat_capaian:
      'Tersedianya tata letak final infografis indikator kemiskinan dan ketenagakerjaan tahun 2026 sebanyak 4 halaman',
    ai_reason:
      'Penyusunan infografis indikator makro sesuai dengan IKI jumlah publikasi dan infografis.',
    link_data_dukung: 'https://drive.google.com/drive/folders/1infografis-makro-demo',
    bukti_files: [],
    drive_synced: true,
    masuk_capaian_skp: true,
    kirim_langsung: false,
    status: 'diproses',
    kipapp_synced_at: null,
    kipapp_entry_ref: null,
    error_log: null,
    retry_count: 0,
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    tanggal: '2026-12-14',
    tanggal_selesai: null,
    jam_mulai: '09:00',
    jam_selesai: '11:30',
    tahun: 2026,
    triwulan: 4,
    judul: 'Pendampingan penyusunan metadata statistik sektoral Dinas Kesehatan',
    catatan_mentah:
      'Rapat pendampingan pengisian MS-Kegiatan dan MS-Variabel pada aplikasi Romantik bersama tim wali data Dinas Kesehatan.',
    rk_id: '11111111-1111-4111-8111-111111111103',
    nama_rk_snapshot:
      'Pembinaan Penyelenggaraan Statistik Sektoral (EPSS) dan Program Desa Cinta Statistik',
    progress: 85,
    kalimat_capaian:
      'Tersedianya draf metadata kegiatan dan variabel statistik sektoral Dinas Kesehatan pada aplikasi Romantik sebanyak 85%',
    ai_reason:
      'Pendampingan metadata Romantik kepada OPD merupakan bagian dari pembinaan statistik sektoral.',
    link_data_dukung: 'https://drive.google.com/drive/folders/1pendampingan-dinkes-demo',
    bukti_files: [
      {
        id: 'att-301',
        name: 'daftar_hadir_dinkes.pdf',
        size: 320100,
        mime_type: 'application/pdf',
        uploaded_at: '2026-12-14T11:00:00.000Z',
      },
    ],
    drive_synced: true,
    masuk_capaian_skp: true,
    kirim_langsung: false,
    status: 'siap_kirim',
    kipapp_synced_at: null,
    kipapp_entry_ref: null,
    error_log: null,
    retry_count: 0,
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    tanggal: '2026-12-13',
    tanggal_selesai: null,
    jam_mulai: null,
    jam_selesai: null,
    tahun: 2026,
    triwulan: 4,
    judul: 'Pelayanan konsultasi data mikro mahasiswa di PST',
    catatan_mentah:
      'Melayani 5 pengunjung konsultasi data PDRB dan kependudukan di Pelayanan Statistik Terpadu serta merekap buku tamu digital.',
    rk_id: '11111111-1111-4111-8111-111111111104',
    nama_rk_snapshot:
      'Layanan Konsultasi Statistik, Diseminasi Data, dan Pengelolaan Pojok Statistik',
    progress: 100,
    kalimat_capaian:
      'Tersedianya layanan konsultasi data statistik di Pelayanan Statistik Terpadu bagi 5 pengguna layanan 100%',
    ai_reason:
      'Pelayanan konsultasi di PST memenuhi indikator penyelesaian layanan data mikro.',
    link_data_dukung: null,
    bukti_files: [],
    drive_synced: false,
    masuk_capaian_skp: true,
    kirim_langsung: false,
    status: 'tervalidasi',
    kipapp_synced_at: null,
    kipapp_entry_ref: null,
    error_log: null,
    retry_count: 0,
  },
  {
    id: '22222222-2222-4222-8222-222222222205',
    tanggal: '2026-12-11',
    tanggal_selesai: null,
    jam_mulai: null,
    jam_selesai: null,
    tahun: 2026,
    triwulan: 4,
    judul: 'Penyusunan laporan evaluasi kinerja bulanan tim teknis',
    catatan_mentah:
      'Menghimpun capaian progres lapangan bulan November-Desember dari 4 tim kerja dan menyusun draf paparan rapat pimpinan.',
    rk_id: '11111111-1111-4111-8111-111111111105',
    nama_rk_snapshot:
      'Pengelolaan Administrasi Umum, Tata Persuratan, dan Pelaporan Kinerja Internal',
    progress: 100,
    kalimat_capaian:
      'Tersedianya bahan paparan laporan evaluasi kinerja bulanan dari 4 tim kerja 100%',
    ai_reason:
      'Penyusunan bahan evaluasi kinerja tim kerja selaras dengan RK-05 pelaporan kinerja internal.',
    link_data_dukung: 'https://drive.google.com/drive/folders/1eval-kinerja-demo',
    bukti_files: [],
    drive_synced: true,
    masuk_capaian_skp: true,
    kirim_langsung: false,
    status: 'gagal',
    kipapp_synced_at: null,
    kipapp_entry_ref: null,
    error_log: 'Timeout koneksi ke portal KIPApp saat menyimpan form. Silakan antrekan ulang.',
    retry_count: 1,
  },
  {
    id: '22222222-2222-4222-8222-222222222206',
    tanggal: '2026-12-10',
    tanggal_selesai: null,
    jam_mulai: null,
    jam_selesai: null,
    tahun: 2026,
    triwulan: 4,
    judul: 'Pengecekan kelengkapan dokumen SPJ perjalanan dinas pengawasan',
    catatan_mentah:
      'Mengecek kuitansi, surat tugas, dan visum pengawasan lapangan kecamatan bulan Desember sebelum diserahkan ke bagian keuangan.',
    rk_id: null,
    nama_rk_snapshot: null,
    progress: 60,
    kalimat_capaian: '',
    ai_reason: null,
    link_data_dukung: null,
    bukti_files: [],
    drive_synced: false,
    masuk_capaian_skp: false,
    kirim_langsung: false,
    status: 'draft',
    kipapp_synced_at: null,
    kipapp_entry_ref: null,
    error_log: null,
    retry_count: 0,
  },
];
