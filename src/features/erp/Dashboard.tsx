'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import useSWR from 'swr';
import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCheck,
  FilePlus2,
  Fingerprint,
  Inbox,
  LogIn,
  LogOut,
  Package,
  ReceiptText,
  Sliders,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import axios from '@/utils/axios';
import { useAuthContext } from '@/auth/hooks';
import { usePermissionContext } from '@/auth/permission/permission.provider';
import { checkIn, checkOut, useGetAttendanceMeToday } from '@/api/attendance';
import PhotoCheckDialog from '@/components/attendance/PhotoCheckDialog';
import { useAlert } from '@/components/providers/alert-dialog-global';
import { PageTitle, StatusBadge, EmptyState, ErrorState } from './components';
import { canDecide, personName, WorkRequest, normalizeRequest } from './workflow';
import { usePnpConfig } from './pnpConfig';

const modules = [
  {
    name: 'Sumber daya manusia',
    description: 'Karyawan, kehadiran, slip gaji & cuti',
    href: 'hr',
    icon: Users,
    tone: 'violet',
    status: 'Operasional',
  },
  {
    name: 'Keuangan & Dinas',
    description: 'Slip gaji, pajak TER, dinas & klaim',
    href: 'finance',
    icon: Wallet,
    tone: 'green',
    status: 'Operasional',
  },
  {
    name: 'Persediaan & aset',
    description: 'Aset IT, serah terima & kendaraan',
    href: 'inventory',
    icon: Package,
    tone: 'blue',
    status: 'Operasional',
  },
  {
    name: 'Organisasi & PnP',
    description: 'Cabang, divisi, rumus pajak & kebijakan',
    href: 'organization',
    icon: Building2,
    tone: 'amber',
    status: 'Operasional',
  },
  {
    name: 'Penjualan & Pembelian',
    description: 'Ekspansi komersial & pengadaan',
    href: 'sales',
    icon: TrendingUp,
    tone: 'rose',
    status: 'Dalam rencana',
  },
];

function getRolePositionDeskMeta(role: string, level: string, posTitle: string) {
  if (role === 'OWNER' || level === 'OWNER') {
    return {
      eyebrow: `EXECUTIVE CONTROL TOWER • ${role} (${level})`,
      badgeTone: 'Owner & Komisaris Utama',
      subtitle: `${posTitle} — Kendali penuh lintas 4 kantor regional, persetujuan tingkat akhir, payroll, dan parameter Plug-and-Play perusahaan.`,
      focusLinks: [
        {
          label: 'Kotak Persetujuan Eksekutif',
          desc: 'Keputusan akhir izin, cuti & perjalanan dinas',
          href: '/workspace/approvals',
          icon: Inbox,
        },
        {
          label: 'Audit Slip Gaji & Pajak PPh 21',
          desc: 'Tinjau e-kwitansi gaji 60 karyawan & rumus TER',
          href: '/workspace/payroll',
          icon: ReceiptText,
        },
        {
          label: 'Konfigurasi PnP & Kebijakan',
          desc: 'Ubah rumus pajak, jam masuk & aturan kontrak',
          href: '/workspace/policies',
          icon: Sliders,
        },
        {
          label: 'Struktur Organisasi & Cabang',
          desc: 'Kelola kantor, departemen & direksi',
          href: '/perusahaan',
          icon: Building2,
        },
      ],
    };
  }

  if (role === 'ADMIN') {
    return {
      eyebrow: `SYSTEM ADMINISTRATOR DESK • ${role} (${level})`,
      badgeTone: 'Full Access & PnP Engine',
      subtitle: `${posTitle} — Konfigurasi rumus pajak PPh 21, parameter jam kerja, struktur organisasi, dan pemantauan seluruh modul ERP.`,
      focusLinks: [
        {
          label: 'Pusat Konfigurasi PnP & Kebijakan',
          desc: 'Ubah rumus pajak, jam kerja, masa kontrak & aturan',
          href: '/workspace/policies',
          icon: Sliders,
        },
        {
          label: 'Slip Gaji & Kalkulator Pajak',
          desc: 'Simulasi PPh 21 TER seluruh karyawan',
          href: '/workspace/payroll',
          icon: ReceiptText,
        },
        {
          label: 'Monitoring Kehadiran Perusahaan',
          desc: 'Rekapitulasi absensi harian & bulanan',
          href: '/absensi',
          icon: Fingerprint,
        },
        {
          label: 'Pusat Data Karyawan & Kontrak',
          desc: 'Kelola akun, NIP, jabatan & mutasi',
          href: '/karyawan',
          icon: Users,
        },
      ],
    };
  }

  if (role === 'HR') {
    return {
      eyebrow: `PEOPLE & CULTURE OPERATIONS • ${role} (${level})`,
      badgeTone: 'HRD & Kepegawaian',
      subtitle: `${posTitle} — Pusat pengelolaan 60 karyawan, kontrak PKWT/PKWTT, kuota cuti, rekap absensi, dan penerbitan slip gaji.`,
      focusLinks: [
        {
          label: 'Monitoring Kehadiran & Absensi',
          desc: 'Pantau jam masuk/pulang seluruh cabang & absen pribadi',
          href: '/absensi',
          icon: Fingerprint,
        },
        {
          label: 'Pusat Data Karyawan & Kontrak',
          desc: 'Profil pegawai, dokumen KTP/NPWP & komponen gaji',
          href: '/karyawan',
          icon: Users,
        },
        {
          label: 'Slip Gaji & Pajak PPh 21 (TER)',
          desc: 'Cetak e-kwitansi gaji & verifikasi potongan BPJS',
          href: '/workspace/payroll',
          icon: ReceiptText,
        },
        {
          label: 'Atur Jam Kerja, Kontrak & PnP',
          desc: 'Sesuaikan kebijakan cuti, denda telat & jadwal',
          href: '/workspace/policies',
          icon: Sliders,
        },
      ],
    };
  }

  if (role === 'FINANCE') {
    return {
      eyebrow: `TREASURY, TAX & PAYROLL DESK • ${role} (${level})`,
      badgeTone: 'Keuangan & Perpajakan',
      subtitle: `${posTitle} — Verifikasi slip gaji & perhitungan PPh 21 TER PP 58/2023, pencairan uang muka perjalanan dinas, serta realisasi biaya.`,
      focusLinks: [
        {
          label: 'Slip Gaji & Kalkulator PPh 21',
          desc: 'Audit kwitansi gaji, BPJS & rumus pajak TER',
          href: '/workspace/payroll',
          icon: ReceiptText,
        },
        {
          label: 'Verifikasi & Pencairan Uang Muka Dinas',
          desc: 'Proses pencairan anggaran perjalanan dinas',
          href: '/dinas/finance/pengajuan',
          icon: Wallet,
        },
        {
          label: 'Rumus Pajak & Parameter PnP',
          desc: 'Sesuaikan tarif TER, Pasal 17, atau rumus custom',
          href: '/workspace/policies',
          icon: Sliders,
        },
        {
          label: 'Kehadiran & Absensi Saya',
          desc: 'Absen masuk/pulang & rekap kehadiran',
          href: '/absensi',
          icon: Fingerprint,
        },
      ],
    };
  }

  if (level === 'DIRECTOR') {
    return {
      eyebrow: `DIRECTORATE COMMAND DESK • ${level}`,
      badgeTone: 'Direksi Divisi',
      subtitle: `${posTitle} — Pengawasan strategis direktorat, persetujuan berjenjang level direksi, anggaran dinas, dan pemantauan kinerja tim.`,
      focusLinks: [
        {
          label: 'Kotak Persetujuan Direktorat',
          desc: 'Tinjau pengajuan izin & cuti yang menunggu persetujuan',
          href: '/workspace/approvals',
          icon: Inbox,
        },
        {
          label: 'Kehadiran Saya & Rekap Divisi',
          desc: 'Lakukan absensi harian & pantau kehadiran',
          href: '/absensi',
          icon: Fingerprint,
        },
        {
          label: 'Slip Gaji & Pajak Eksekutif',
          desc: 'Lihat e-kwitansi gaji & rincian PPh 21',
          href: '/workspace/payroll',
          icon: ReceiptText,
        },
        {
          label: 'Kebijakan Perusahaan & Kontrak',
          desc: 'Tinjau regulasi internal & jam operasional',
          href: '/workspace/policies',
          icon: Sliders,
        },
      ],
    };
  }

  if (level === 'MANAGER' || level === 'SUPERVISOR') {
    return {
      eyebrow: `TEAM LEADERSHIP & APPROVAL DESK • ${level}`,
      badgeTone: level === 'MANAGER' ? 'Manajer Departemen' : 'Supervisor Tim',
      subtitle: `${posTitle} — Koordinasi operasional tim harian, persetujuan izin/cuti anggota divisi, serta layanan mandiri kehadiran & slip gaji.`,
      focusLinks: [
        {
          label: 'Kotak Persetujuan Tim',
          desc: 'Setujui atau tolak pengajuan izin & cuti bawahan',
          href: '/workspace/approvals',
          icon: Inbox,
        },
        {
          label: 'Kehadiran & Absensi Harian',
          desc: 'Absen masuk/pulang dengan foto & lokasi GPS',
          href: '/absensi',
          icon: Fingerprint,
        },
        {
          label: 'Slip Gaji & Rincian Pajak Saya',
          desc: 'Unduh kwitansi gaji bulanan & rincian PPh 21',
          href: '/workspace/payroll',
          icon: ReceiptText,
        },
        {
          label: 'Perjalanan Dinas & Ruang Meeting',
          desc: 'Kelola penugasan dinas & reservasi ruang rapat',
          href: '/dinas/pengajuan',
          icon: Wallet,
        },
      ],
    };
  }

  return {
    eyebrow: `EMPLOYEE SELF-SERVICE WORKSPACE • ${level}`,
    badgeTone: 'Staf & Spesialis',
    subtitle: `${posTitle} — Ruang kerja harian untuk absen masuk/pulang, unduh kwitansi slip gaji, ajukan izin/cuti, dan klaim perjalanan dinas.`,
    focusLinks: [
      {
        label: 'Kehadiran & Riwayat Absensi',
        desc: 'Absen masuk/pulang & pantau rekap bulanan',
        href: '/absensi',
        icon: Fingerprint,
      },
      {
        label: 'Slip Gaji Online (E-Kwitansi)',
        desc: 'Lihat rincian gaji, tunjangan, BPJS & pajak PPh 21',
        href: '/workspace/payroll',
        icon: ReceiptText,
      },
      {
        label: 'Ajukan Izin atau Cuti Baru',
        desc: 'Kirim permohonan ke Supervisor & Manager',
        href: '/workspace/requests/new',
        icon: FilePlus2,
      },
      {
        label: 'Perjalanan Dinas & Klaim Biaya',
        desc: 'Pengajuan surat tugas & realisasi anggaran',
        href: '/dinas/pengajuan',
        icon: Wallet,
      },
    ],
  };
}

export default function Dashboard() {
  const { user, contract } = useAuthContext();
  const { role, positionLevel, isApprover, isAdmin, isHR, isFinance } = usePermissionContext();
  const { config } = usePnpConfig();
  const alert = useAlert();

  // Attendance Today Hook & Camera Dialog
  const {
    today: todayAtt,
    attendanceId,
    sudahMasuk,
    sudahPulang,
    disableMasuk,
    disablePulang,
    attendanceLoading,
    refetchAttendanceToday,
  } = useGetAttendanceMeToday();
  const [photoOpen, setPhotoOpen] = useState(false);
  const [photoMode, setPhotoMode] = useState<'in' | 'out'>('in');
  const isSubmittingRef = useRef(false);

  const jamMasuk = todayAtt?.check_in?.taken_at
    ? format(new Date(todayAtt.check_in.taken_at), 'HH:mm:ss', { locale: localeID })
    : null;
  const jamPulang = todayAtt?.check_out?.taken_at
    ? format(new Date(todayAtt.check_out.taken_at), 'HH:mm:ss', { locale: localeID })
    : null;

  const handleOpenClock = (mode: 'in' | 'out') => {
    setPhotoMode(mode);
    setPhotoOpen(true);
  };

  const handleSubmitPhoto = async ({ photoDataUrl, coords }: any) => {
    if (isSubmittingRef.current) return;
    if (!coords) {
      alert.error('Lokasi GPS belum terdeteksi. Pastikan izin lokasi browser aktif.');
      return;
    }
    isSubmittingRef.current = true;
    try {
      if (photoMode === 'in') {
        await checkIn({ photoDataUrl, lat: coords.lat, lng: coords.lng });
        alert.success('Absen masuk berhasil tercatat!');
      } else {
        if (!attendanceId) {
          alert.error('Data absen masuk hari ini tidak ditemukan.');
          return;
        }
        await checkOut({ id: attendanceId, photoDataUrl, lat: coords.lat, lng: coords.lng });
        alert.success('Absen pulang berhasil tercatat!');
      }
      await refetchAttendanceToday();
      setPhotoOpen(false);
    } catch (e: any) {
      alert.error(e?.response?.data?.message || e?.message || 'Gagal menyimpan absensi.');
    } finally {
      isSubmittingRef.current = false;
    }
  };

  const { data, error, isLoading, mutate } = useSWR(
    user?.id ? ['erp-dashboard', user.id] : null,
    async () =>
      Promise.all(
        ['permit', 'leave'].map(async (kind) => {
          const [mine, inbox] = await Promise.all([
            axios.get(`/v1/${kind}/me`, { params: { page: 1, per_page: 4 } }),
            axios.get(`/v1/${kind}/request-me`, {
              params: { only_pending: true, page: 1, per_page: 4 },
            }),
          ]);
          return {
            kind,
            mine: { ...mine.data, data: (mine.data.data || []).map(normalizeRequest) } as {
              data: WorkRequest[];
              meta: { total: number };
            },
            inbox: { ...inbox.data, data: (inbox.data.data || []).map(normalizeRequest) } as {
              data: WorkRequest[];
              meta: { total: number };
            },
          };
        })
      )
  );

  const tasks = (data || [])
    .flatMap((d) =>
      (d.inbox.data || [])
        .filter((row) => canDecide(row, user?.id))
        .map((row) => ({ ...row, requestKind: d.kind }))
    )
    .slice(0, 4);

  const recent = (data || [])
    .flatMap((d) => (d.mine.data || []).map((row) => ({ ...row, requestKind: d.kind })))
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    .slice(0, 4);

  const count = (key: 'mine' | 'inbox') =>
    error ? '—' : isLoading ? '…' : (data || []).reduce((n, d) => n + (d[key].meta?.total || 0), 0);

  const posTitle = contract?.position?.name || `Pejabat ${positionLevel}`;
  const deskMeta = getRolePositionDeskMeta(role, positionLevel, posTitle);

  return (
    <div className="erp-page">
      <PhotoCheckDialog
        open={photoOpen}
        onOpenChange={setPhotoOpen}
        mode={photoMode}
        onSubmit={handleSubmitPhoto}
      />

      <PageTitle
        eyebrow={deskMeta.eyebrow}
        title={`Selamat bekerja, ${user?.first_name || 'Rekan'}.`}
        description={deskMeta.subtitle}
        action={
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link className="erp-button secondary" href="/workspace/payroll">
              <ReceiptText size={16} />
              Slip Gaji Saya
            </Link>
            {isApprover ? (
              <Link className="erp-button" href="/workspace/approvals">
                <Inbox size={16} />
                Kotak Persetujuan ({count('inbox')})
              </Link>
            ) : (
              <Link className="erp-button" href="/workspace/requests/new">
                <FilePlus2 size={16} />
                Buat Pengajuan
              </Link>
            )}
          </div>
        }
      />

      {/* QUICK ATTENDANCE CLOCK-IN / CLOCK-OUT STRIP */}
      <section className="erp-attendance-strip" aria-label="Panel Absensi Cepat Hari Ini">
        <div className="erp-attendance-info">
          <div className="erp-attendance-icon">
            <Fingerprint size={22} />
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <strong>Kehadiran & Absensi Hari Ini</strong>
              <span className={`erp-badge ${sudahMasuk ? 'success' : 'warning'}`}>
                <i />
                {sudahPulang
                  ? 'Selesai Bekerja (Sudah Pulang)'
                  : sudahMasuk
                    ? `Sudah Absen Masuk (${jamMasuk})`
                    : 'Belum Absen Masuk'}
              </span>
            </div>
            <p>
              Jadwal Operasional: <strong>{config.attendance.defaultCheckIn}</strong> –{' '}
              <strong>{config.attendance.defaultCheckOut} WIB</strong> (Toleransi{' '}
              {config.attendance.gracePeriodMinutes} menit) •{' '}
              {format(new Date(), 'EEEE, dd MMMM yyyy', { locale: localeID })}
            </p>
          </div>
        </div>

        <div className="erp-attendance-actions">
          <button
            type="button"
            className={`erp-button ${!sudahMasuk ? '' : 'secondary'}`}
            disabled={attendanceLoading || disableMasuk || sudahMasuk}
            onClick={() => handleOpenClock('in')}
          >
            <LogIn size={16} />
            {sudahMasuk ? `Masuk: ${jamMasuk || 'Tercatat'}` : 'Absen Masuk Sekarang'}
          </button>

          <button
            type="button"
            className={`erp-button ${sudahMasuk && !sudahPulang ? '' : 'secondary'}`}
            disabled={attendanceLoading || disablePulang || !sudahMasuk || sudahPulang}
            onClick={() => handleOpenClock('out')}
          >
            <LogOut size={16} />
            {sudahPulang ? `Pulang: ${jamPulang || 'Tercatat'}` : 'Absen Pulang'}
          </button>

          <Link className="erp-button secondary" href="/absensi">
            Riwayat & Rekap
            <ArrowUpRight size={15} />
          </Link>
        </div>
      </section>

      {/* 4-CARD SUMMARY KPI GRID */}
      <div className="erp-summary-grid erp-summary-grid-4">
        <Link className="erp-stat" href="/absensi">
          <div>
            <span>Status Absensi Hari Ini</span>
            <Fingerprint size={19} />
          </div>
          <strong style={{ fontSize: 22 }}>
            {sudahPulang ? 'Lengkap' : sudahMasuk ? 'Hadir' : 'Belum Absen'}
          </strong>
          <small>
            <span className="erp-mini-dot" />
            Masuk: {jamMasuk || '—'} • Pulang: {jamPulang || '—'} <ArrowUpRight size={14} />
          </small>
        </Link>

        <Link
          className="erp-stat"
          href={isApprover ? '/workspace/approvals' : '/workspace/requests'}
        >
          <div>
            <span>{isApprover ? 'Menunggu Keputusan Anda' : 'Pengajuan Izin & Cuti Saya'}</span>
            <Inbox size={19} />
          </div>
          <strong>{isApprover ? count('inbox') : count('mine')}</strong>
          <small>
            <span className="erp-mini-dot" />
            {isApprover ? `Antrean persetujuan ${positionLevel}` : 'Seluruh riwayat pengajuan'}{' '}
            <ArrowUpRight size={14} />
          </small>
        </Link>

        <Link className="erp-stat" href="/workspace/payroll">
          <div>
            <span>Slip Gaji & Pajak PPh 21</span>
            <ReceiptText size={19} />
          </div>
          <strong style={{ fontSize: 20 }}>E-Kwitansi</strong>
          <small>
            Metode Aktif: {config.taxAndBpjs.taxMethod} <ArrowUpRight size={14} />
          </small>
        </Link>

        <div className="erp-stat organization">
          <div>
            <span>Jabatan & Penempatan</span>
            <Users size={19} />
          </div>
          <strong>{posTitle}</strong>
          <small>
            {contract?.department?.name || 'Korporat'} • {contract?.office?.name || 'Head Office'}
          </small>
        </div>
      </div>

      <div className="erp-dashboard-grid">
        <section className="erp-panel">
          <div className="erp-panel-heading">
            <div className="erp-heading-icon">
              <Inbox size={19} />
            </div>
            <div>
              <h2>
                {isApprover
                  ? `Antrean Persetujuan (${positionLevel} / ${role})`
                  : 'Status Pengajuan Terbaru Saya'}
              </h2>
              <p>
                {isApprover
                  ? 'Pengajuan izin dan cuti anggota tim yang memerlukan keputusan Anda.'
                  : 'Pantau progres persetujuan berjenjang dari Supervisor, Manager, hingga HR.'}
              </p>
            </div>
            <Link href={isApprover ? '/workspace/approvals' : '/workspace/requests'}>
              Lihat semua <ArrowRight size={14} />
            </Link>
          </div>
          {error ? (
            <ErrorState retry={() => mutate()} />
          ) : isLoading ? (
            <div className="erp-loading">Memuat tugas…</div>
          ) : isApprover ? (
            tasks.length ? (
              <div>
                {tasks.map((row) => (
                  <Link
                    key={row.id}
                    href={`/workspace/requests/${row.requestKind}/${row.id}`}
                    className="erp-task"
                  >
                    <span className="erp-task-avatar">{personName(row.requester).charAt(0)}</span>
                    <div>
                      <strong>{personName(row.requester)}</strong>
                      <p>
                        {row.type?.name || row.requestKind} · #{row.id.slice(0, 8)}
                      </p>
                    </div>
                    <StatusBadge row={row} />
                    <ArrowRight size={16} />
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                title="Tidak ada pengajuan tertunda"
                description="Seluruh permohonan izin dan cuti di unit Anda telah ditindaklanjuti."
              />
            )
          ) : recent.length ? (
            <div>
              {recent.map((row) => (
                <Link
                  key={row.id}
                  href={`/workspace/requests/${row.requestKind}/${row.id}`}
                  className="erp-task"
                >
                  <span className="erp-task-avatar">{user?.first_name?.charAt(0) || 'K'}</span>
                  <div>
                    <strong>{row.type?.name || row.requestKind}</strong>
                    <p>{row.note || `Nomor #${row.id.slice(0, 8)}`}</p>
                  </div>
                  <StatusBadge row={row} />
                  <ArrowRight size={16} />
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Belum ada pengajuan aktif"
              description="Gunakan tombol Buat Pengajuan untuk mengajukan izin atau cuti."
            />
          )}
          <div className="erp-panel-note">
            <CheckCheck size={15} />
            Alur persetujuan mengikuti struktur Supervisor → Manager → Director → HR.
          </div>
        </section>

        {/* ROLE & POSITION SPECIFIC QUICK ACTIONS */}
        <section className="erp-panel erp-quick-panel">
          <p className="erp-eyebrow">AKSES CEPAT ({deskMeta.badgeTone.toUpperCase()})</p>
          <h2>Menu Prioritas Jabatan Anda</h2>
          {deskMeta.focusLinks.map((item) => (
            <Link href={item.href} key={item.href}>
              <span className="erp-quick-icon">
                <item.icon size={18} />
              </span>
              <div>
                <strong>{item.label}</strong>
                <small>{item.desc}</small>
              </div>
              <ArrowUpRight size={17} />
            </Link>
          ))}
        </section>
      </div>

      {/* PLUG-AND-PLAY POLICY HIGHLIGHT */}
      <section className="erp-panel" style={{ padding: 22 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
            marginBottom: 14,
          }}
        >
          <div>
            <p className="erp-eyebrow" style={{ marginBottom: 4 }}>
              KEBIJAKAN PERUSAHAAN & PARAMETER PLUG-AND-PLAY (PnP)
            </p>
            <h2 style={{ fontSize: 14, fontWeight: 650, margin: 0 }}>
              Aturan Jam Kerja, Masa Kontrak & Regulasi Pajak Aktif
            </h2>
          </div>
          <Link className="erp-button secondary" href="/workspace/policies">
            <Sliders size={15} />
            {isAdmin || isHR || isFinance
              ? 'Kelola Parameter & Rumus PnP'
              : 'Lihat Detail Kebijakan'}
          </Link>
        </div>

        <div className="erp-policy-strip-grid">
          {config.policies.slice(0, 3).map((pol) => (
            <div className="erp-policy-card" key={pol.id}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <span className="erp-badge">{pol.code}</span>
                <span className="erp-badge success">{pol.category}</span>
              </div>
              <strong>{pol.title}</strong>
              <p>{pol.summary}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="erp-section-heading">
        <div>
          <h2>Jelajahi modul bisnis</h2>
          <p>Terhubung dalam satu struktur, berkembang sesuai kebutuhan perusahaan.</p>
        </div>
        <span>5 area bisnis</span>
      </div>
      <div className="erp-modules-grid">
        {modules.map((m) => (
          <Link className="erp-module-card" href={`/workspace/modules/${m.href}`} key={m.href}>
            <div>
              <span className={`erp-module-icon ${m.tone}`}>
                <m.icon size={21} />
              </span>
              <ArrowUpRight size={17} />
            </div>
            <h3>{m.name}</h3>
            <p>{m.description}</p>
            <span className={`erp-module-state ${m.status === 'Operasional' ? 'live' : ''}`}>
              {m.status}
            </span>
          </Link>
        ))}
      </div>

      <section className="erp-panel">
        <div className="erp-panel-heading">
          <div>
            <h2>Pengajuan terakhir saya</h2>
            <p>Perubahan status dan tindak lanjut selalu terlihat di sini.</p>
          </div>
          <Link href="/workspace/requests">
            Semua pengajuan <ArrowRight size={14} />
          </Link>
        </div>
        {error ? (
          <ErrorState retry={() => mutate()} />
        ) : isLoading ? (
          <div className="erp-loading">Memuat riwayat…</div>
        ) : recent.length ? (
          <div className="erp-table-scroll">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Nomor</th>
                  <th>Pengajuan</th>
                  <th>Catatan</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {recent.map((row) => (
                  <tr key={row.id}>
                    <td className="erp-mono">#{row.id.slice(0, 8).toUpperCase()}</td>
                    <td>
                      <strong>{row.type?.name || row.requestKind}</strong>
                    </td>
                    <td className="erp-truncate">{row.note || '—'}</td>
                    <td>
                      <StatusBadge row={row} />
                    </td>
                    <td>
                      <Link
                        href={`/workspace/requests/${row.requestKind}/${row.id}`}
                        className="erp-row-action"
                      >
                        Detail
                        <ArrowRight size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="Riwayat Anda masih kosong"
            description="Buat pengajuan pertama untuk mulai melihat prosesnya di sini."
          />
        )}
      </section>
    </div>
  );
}
