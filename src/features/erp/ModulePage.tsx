'use client';
import { useAuthContext } from '@/auth/hooks';
import { usePermissionContext } from '@/auth/permission/permission.provider';
import type { PositionLevel } from '@/auth/permission/permission.config';
import { ArrowRight, Layers3, CircleCheck, CircleDashed } from 'lucide-react';
import { BackLink, ModuleLink, PageTitle } from './components';

type ModuleLinkDef = {
  title: string;
  description: string;
  href: string;
  roles?: string[];
  levels?: PositionLevel[];
};

type Module = {
  title: string;
  description: string;
  steps: string[];
  links: ModuleLinkDef[];
  planned: string[];
};

const admin = ['ADMIN', 'HR', 'OWNER'];
const finance = ['ADMIN', 'FINANCE', 'OWNER'];
const leadershipLevels: PositionLevel[] = ['SUPERVISOR', 'MANAGER', 'DIRECTOR', 'OWNER'];

const modules: Record<string, Module> = {
  hr: {
    title: 'Sumber daya manusia',
    description:
      'Satu tempat untuk mengelola karyawan, kehadiran, penggajian, dan layanan kepegawaian.',
    steps: ['Data karyawan', 'Absensi & Cuti', 'Persetujuan', 'Slip Gaji & Pajak'],
    links: [
      {
        title: 'Kehadiran & Absensi',
        description: 'Absen masuk/pulang mandiri, riwayat kehadiran, dan rekap bulanan.',
        href: '/absensi',
      },
      {
        title: 'Slip Gaji & Pajak PPh 21 (E-Payslip)',
        description: 'Kwitansi gaji online dan kalkulasi pajak otomatis PP 58/2023 (TER).',
        href: '/workspace/payroll',
      },
      {
        title: 'Pengajuan izin & cuti',
        description: 'Buat dan pantau pengajuan Anda.',
        href: '/workspace/requests',
      },
      {
        title: 'Kotak persetujuan',
        description: 'Tugas yang menunggu keputusan Anda.',
        href: '/workspace/approvals',
        roles: ['ADMIN', 'HR', 'FINANCE', 'OWNER'],
        levels: leadershipLevels,
      },
      {
        title: 'Data karyawan',
        description: 'Profil, dokumen, dan data personal.',
        href: '/karyawan',
        roles: admin,
        levels: leadershipLevels,
      },
      {
        title: 'Kontrak & penempatan',
        description: 'Kontrak aktif, promosi, mutasi, dan komponen gaji.',
        href: '/karyawan/kontrak',
      },
      {
        title: 'Saldo cuti tahunan',
        description: 'Kelola hak dan sisa cuti karyawan.',
        href: '/absensi/annual-leave',
        roles: admin,
        levels: ['DIRECTOR', 'MANAGER', 'OWNER'],
      },
      {
        title: 'Jenis pengajuan & Kebijakan PnP',
        description: 'Atur rumus pajak, jam kerja, masa kontrak, dan kebijakan perusahaan.',
        href: '/workspace/policies',
      },
    ],
    planned: ['Rekrutmen dan applicant tracking terintegrasi', 'Evaluasi KPI 360 derajat otomatis'],
  },
  finance: {
    title: 'Keuangan & Perjalanan Dinas',
    description:
      'Kelola slip gaji, pajak PPh 21, uang muka dinas, realisasi, hingga reimbursement.',
    steps: ['Slip Gaji & Pajak', 'Permintaan Biaya', 'Verifikasi', 'Pembayaran & Realisasi'],
    links: [
      {
        title: 'Slip Gaji & Pajak PPh 21 (E-Payslip)',
        description: 'Kwitansi gaji digital, rincian potongan BPJS, dan pajak TER.',
        href: '/workspace/payroll',
      },
      {
        title: 'Pengajuan perjalanan dinas',
        description: 'Rencana perjalanan dan kebutuhan uang muka.',
        href: '/dinas/pengajuan',
      },
      {
        title: 'Persetujuan dinas manajerial',
        description: 'Tinjau pengajuan perjalanan dinas anggota tim.',
        href: '/dinas/persetujuan-manager',
        roles: ['ADMIN', 'HR', 'OWNER'],
        levels: leadershipLevels,
      },
      {
        title: 'Verifikasi uang muka (Finance)',
        description: 'Tinjau kebutuhan dana sebelum pembayaran.',
        href: '/dinas/finance/pengajuan',
        roles: finance,
      },
      {
        title: 'Pembayaran uang muka (Finance)',
        description: 'Catat pembayaran dan bukti transfer.',
        href: '/dinas/finance/pembayaran',
        roles: finance,
      },
      {
        title: 'Realisasi biaya dinas',
        description: 'Cocokkan pengeluaran dengan uang muka.',
        href: '/dinas/finance/realization',
        roles: finance,
      },
      {
        title: 'Reimbursement operasional',
        description: 'Penggantian biaya operasional karyawan.',
        href: '/dinas/reimbursement',
      },
    ],
    planned: [
      'Buku besar dan jurnal berpasangan',
      'Utang, piutang, invoice, serta rekonsiliasi bank',
      'Anggaran dan laporan laba rugi',
    ],
  },
  purchasing: {
    title: 'Pembelian',
    description: 'Rancangan proses pembelian yang terhubung dengan persediaan dan keuangan.',
    steps: [
      'Permintaan pembelian',
      'Persetujuan',
      'Purchase order',
      'Penerimaan barang',
      'Tagihan vendor',
    ],
    links: [],
    planned: [
      'Master vendor dan katalog barang',
      'Permintaan pembelian dengan batas persetujuan',
      'Purchase order, penerimaan parsial, dan retur',
      'Pencocokan PO, penerimaan, dan tagihan vendor',
    ],
  },
  inventory: {
    title: 'Persediaan & aset',
    description: 'Kelola aset yang sudah tersedia, lalu perluas ke stok dan gudang.',
    steps: ['Penerimaan', 'Penyimpanan', 'Penempatan', 'Pengembalian'],
    links: [
      {
        title: 'Penempatan aset saya & tim',
        description: 'Serah terima dan tanggung jawab pengguna aset.',
        href: '/assets/assignment',
      },
      {
        title: 'Register aset perusahaan',
        description: 'Daftar aset dan informasi kepemilikan.',
        href: '/assets',
        roles: ['ADMIN', 'HR', 'FINANCE', 'OWNER'],
        levels: leadershipLevels,
      },
      {
        title: 'Kategori aset',
        description: 'Klasifikasi aset perusahaan.',
        href: '/assets/categories',
        roles: ['ADMIN', 'HR', 'FINANCE', 'OWNER'],
        levels: ['SUPERVISOR', 'MANAGER', 'DIRECTOR', 'OWNER'],
      },
      {
        title: 'Dokumen aset',
        description: 'Berkas pendukung dan arsip aset.',
        href: '/assets/file',
        roles: ['ADMIN', 'HR', 'FINANCE', 'OWNER'],
        levels: leadershipLevels,
      },
      {
        title: 'Kendaraan operasional',
        description: 'Informasi armada kendaraan dan penggunaannya.',
        href: '/assets/vehicle',
      },
    ],
    planned: [
      'Master barang, satuan, dan gudang',
      'Penerimaan, pengeluaran, transfer, serta stok opname',
      'Kartu stok dan valuasi persediaan',
    ],
  },
  sales: {
    title: 'Penjualan & pelanggan',
    description: 'Rancangan proses komersial dari pelanggan hingga pelunasan.',
    steps: ['Pelanggan', 'Penawaran', 'Sales order', 'Pengiriman', 'Invoice & pelunasan'],
    links: [],
    planned: [
      'Master pelanggan dan kontak',
      'Penawaran, diskon, dan persetujuan harga',
      'Sales order dan pengiriman parsial',
      'Invoice, penerimaan pembayaran, dan retur',
    ],
  },
  organization: {
    title: 'Organisasi & Konfigurasi PnP',
    description: 'Data induk organisasi, rantai persetujuan, dan parameter Plug-and-Play aplikasi.',
    steps: ['Perusahaan', 'Kantor', 'Departemen', 'Jabatan & PnP'],
    links: [
      {
        title: 'Pusat Kebijakan & Parameter PnP',
        description: 'Rumus pajak PPh 21, jam masuk, masa kontrak, dan kebijakan perusahaan.',
        href: '/workspace/policies',
      },
      {
        title: 'Perusahaan',
        description: 'Entitas bisnis dan informasi perusahaan.',
        href: '/perusahaan',
        roles: admin,
        levels: ['DIRECTOR', 'MANAGER', 'OWNER'],
      },
      {
        title: 'Kantor & Cabang Regional',
        description: 'Lokasi dan penanggung jawab kantor.',
        href: '/perusahaan/office',
        roles: admin,
        levels: ['DIRECTOR', 'MANAGER', 'OWNER'],
      },
      {
        title: 'Departemen & Rantai Persetujuan',
        description: 'Struktur divisi serta penunjukan Supervisor, Manager, dan Director.',
        href: '/perusahaan/department',
        roles: admin,
        levels: ['DIRECTOR', 'MANAGER', 'OWNER'],
      },
      {
        title: 'Jabatan & Jobdesk',
        description: 'Posisi dan tingkat jabatan.',
        href: '/perusahaan/position',
        roles: admin,
        levels: ['DIRECTOR', 'MANAGER', 'OWNER'],
      },
      {
        title: 'Jadwal kerja & Shift',
        description: 'Pengaturan pola jam kerja.',
        href: '/perusahaan/jadwal-kerja',
        roles: admin,
        levels: ['DIRECTOR', 'MANAGER', 'OWNER'],
      },
      {
        title: 'Jejak aktivitas (Audit Log)',
        description: 'Riwayat tindakan dalam aplikasi.',
        href: '/activity-log',
        roles: admin,
        levels: ['DIRECTOR', 'OWNER'],
      },
    ],
    planned: ['Penomoran dokumen terpusat', 'Hak akses per entitas bisnis dan gudang'],
  },
  calendar: {
    title: 'Kalender & ruang',
    description: 'Koordinasikan agenda kerja dan penggunaan fasilitas.',
    steps: ['Pilih ruang', 'Tentukan jadwal', 'Pesan', 'Gunakan'],
    links: [
      {
        title: 'Pemesanan ruang meeting',
        description: 'Lihat jadwal dan buat pemesanan.',
        href: '/ruang-meeting',
      },
      {
        title: 'Daftar fasilitas ruang',
        description: 'Fasilitas dan kapasitas ruang meeting.',
        href: '/ruang-meeting/ruangan',
      },
      {
        title: 'Kalender kerja & libur',
        description: 'Hari kerja, hari libur, dan agenda.',
        href: '/calendar',
      },
    ],
    planned: [],
  },
};

export default function ModulePage({ module }: { module: string }) {
  const { user } = useAuthContext();
  const { role, positionLevel, isAdmin } = usePermissionContext();
  const item = modules[module];
  if (!item)
    return (
      <div className="erp-page">
        <BackLink href="/">Kembali ke ringkasan</BackLink>
        <h1>Modul tidak ditemukan</h1>
      </div>
    );

  const links = item.links.filter((link) => {
    if (isAdmin) return true;
    if (!link.roles && !link.levels) return true;
    const roleOk = link.roles ? link.roles.includes(user?.role || role) : false;
    const levelOk = link.levels ? link.levels.includes(positionLevel) : false;
    return roleOk || levelOk;
  });

  return (
    <div className="erp-page">
      <BackLink href="/">Ringkasan workspace</BackLink>
      <PageTitle eyebrow="MODUL BISNIS" title={item.title} description={item.description} />
      <section className="erp-module-banner">
        <Layers3 size={32} />
        <div>
          <h2>
            {item.links.length
              ? 'Alur kerja yang saling terhubung'
              : 'Modul dalam tahap perencanaan'}
          </h2>
          <p>
            {item.links.length
              ? `Menampilkan fitur sesuai peran Anda (${role} • Level ${positionLevel}).`
              : 'Transaksi belum tersedia. Tahapan ini menunjukkan rancangan modul yang akan dibangun.'}
          </p>
        </div>
        <span>{item.links.length ? 'Fondasi tersedia' : 'Belum aktif'}</span>
      </section>
      <div className="erp-process-map">
        {item.steps.map((s, i) => (
          <div key={s}>
            <span>{String(i + 1).padStart(2, '0')}</span>
            <strong>{s}</strong>
            {i < item.steps.length - 1 && <ArrowRight size={16} />}
          </div>
        ))}
      </div>
      {links.length > 0 && (
        <>
          <div className="erp-section-heading">
            <h2>Fitur yang tersedia</h2>
            <span>
              <CircleCheck size={15} />
              Terhubung ke data aplikasi
            </span>
          </div>
          <div className="erp-module-links">
            {links.map((link) => (
              <ModuleLink key={link.href} {...link} />
            ))}
          </div>
        </>
      )}
      {item.links.length > 0 && !links.length && (
        <p className="erp-panel erp-loading">
          Fitur modul ini memerlukan hak akses sesuai peran Anda.
        </p>
      )}
      {item.planned.length > 0 && (
        <section className="erp-panel erp-planned">
          <h2>Pengembangan berikutnya</h2>
          <p>Bagian berikut belum tersedia untuk transaksi.</p>
          <div>
            {item.planned.map((p) => (
              <div key={p}>
                <CircleDashed size={17} />
                <span>{p}</span>
                <small>Direncanakan</small>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
