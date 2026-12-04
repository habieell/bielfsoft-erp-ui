'use client';
import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, FilePlus2, RefreshCw, Search } from 'lucide-react';
import { useAuthContext } from '@/auth/hooks';
import { EmptyState, ErrorState, PageTitle, StatusBadge } from './components';
import { useWorkRequests } from './useWorkRequests';
import { canDecide, dateLabel, periodLabel, personName, RequestKind } from './workflow';
export default function RequestsPage({ inbox = false }: { inbox?: boolean }) {
  const { user } = useAuthContext();
  const [kind, setKind] = useState<RequestKind>('permit');
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const { rows, meta, error, loading, refresh } = useWorkRequests(kind, inbox, page, status);
  const visible = rows.filter(
    (row) =>
      (!inbox || canDecide(row, user?.id)) &&
      `${personName(row.requester)} ${row.note || ''} ${row.id}`
        .toLowerCase()
        .includes(query.toLowerCase())
  );
  return (
    <div className="erp-page">
      <PageTitle
        eyebrow={inbox ? 'TUGAS SAYA' : 'LAYANAN MANDIRI'}
        title={inbox ? 'Kotak persetujuan' : 'Pengajuan saya'}
        description={
          inbox
            ? 'Tinjau pengajuan yang saat ini menunggu keputusan Anda.'
            : 'Ajukan kebutuhan, pantau proses, dan temukan semua riwayat Anda.'
        }
        action={
          !inbox && user?.role === 'EMPLOYEE' ? (
            <Link className="erp-button" href={`/workspace/requests/new?kind=${kind}`}>
              <FilePlus2 size={17} />
              Buat pengajuan
            </Link>
          ) : undefined
        }
      />
      <div className="erp-flow-strip">
        <span className="complete">
          01 <b>Pengajuan</b>
        </span>
        <i />
        <span className={inbox ? 'current' : ''}>
          02 <b>Persetujuan</b>
        </span>
        <i />
        <span>
          03 <b>Selesai & tercatat</b>
        </span>
      </div>
      <section className="erp-panel">
        <div className="erp-tabs">
          <button
            className={kind === 'permit' ? 'active' : ''}
            onClick={() => {
              setKind('permit');
              setPage(1);
              setStatus('');
            }}
          >
            Izin
          </button>
          <button
            className={kind === 'leave' ? 'active' : ''}
            onClick={() => {
              setKind('leave');
              setPage(1);
              setStatus('');
            }}
          >
            Cuti
          </button>
          <Link
            href={
              inbox
                ? user?.role === 'HR'
                  ? '/dinas/pengajuan'
                  : '/dinas/persetujuan-manager'
                : '/dinas/pengajuan'
            }
          >
            Perjalanan dinas <ArrowRight size={14} />
          </Link>
        </div>
        <div className="erp-table-toolbar">
          <div className="erp-search-field">
            <Search size={16} />
            <input
              aria-label="Cari pada halaman ini"
              placeholder="Cari nama, catatan, atau nomor…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {!inbox && (
            <select
              aria-label="Filter status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="">Semua status</option>
              <option value="SUBMITTED">Dalam proses</option>
              <option value="APPROVED">Disetujui</option>
              <option value="REJECTED">Ditolak</option>
            </select>
          )}
          <button
            className="erp-icon-button"
            aria-label="Muat ulang pengajuan"
            onClick={() => refresh()}
          >
            <RefreshCw size={17} />
          </button>
        </div>
        {error ? (
          <ErrorState retry={() => refresh()} />
        ) : loading ? (
          <div className="erp-loading" role="status">
            Memuat pengajuan…
          </div>
        ) : !visible.length ? (
          <EmptyState
            title={inbox ? 'Semua tugas sudah tertangani' : 'Tidak ada pengajuan yang cocok'}
            description={
              inbox
                ? 'Pengajuan akan muncul saat giliran persetujuan Anda tiba.'
                : 'Coba ubah filter atau buat pengajuan baru.'
            }
          />
        ) : (
          <div className="erp-table-scroll">
            <table className="erp-table">
              <thead>
                <tr>
                  <th>Pengajuan</th>
                  <th>Pemohon</th>
                  <th>Tanggal</th>
                  <th>Status proses</th>
                  <th>Dibuat</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <strong>{row.type?.name || (kind === 'permit' ? 'Izin' : 'Cuti')}</strong>
                      <small>#{row.id.slice(0, 8).toUpperCase()}</small>
                    </td>
                    <td>
                      {personName(row.requester)}
                      <small>{row.requester?.nip}</small>
                    </td>
                    <td>{periodLabel(row)}</td>
                    <td>
                      <StatusBadge row={row} />
                    </td>
                    <td>{dateLabel(row.created_at)}</td>
                    <td>
                      <Link
                        className="erp-row-action"
                        href={`/workspace/requests/${kind}/${row.id}`}
                      >
                        {inbox ? 'Tinjau' : 'Lihat detail'}
                        <ArrowRight size={14} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="erp-pagination">
          <span>
            {meta?.total ?? 0} pengajuan · Halaman {page}
            {query ? ' · pencarian pada halaman ini' : ''}
          </span>
          <div>
            <button disabled={page === 1 || loading} onClick={() => setPage((p) => p - 1)}>
              Sebelumnya
            </button>
            <button disabled={!meta?.has_next || loading} onClick={() => setPage((p) => p + 1)}>
              Berikutnya
            </button>
          </div>
        </div>
      </section>
      <p className="erp-footnote">
        {inbox
          ? 'Tombol keputusan hanya tersedia untuk approver yang mendapat giliran.'
          : 'Status menunjukkan tahap berikutnya. Keputusan dan catatan dapat dilihat pada detail pengajuan.'}
      </p>
    </div>
  );
}
