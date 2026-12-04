'use client';

import { ArrowLeft, FileArchive, Download } from 'lucide-react';
import { encodeId } from '@/utils/encode';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PDFDownloadLink } from '@react-pdf/renderer';
import { useGetOneBusinessTripFinance } from '@/api/attendance';
import BusinessTripPdfFinal from '@/components/print-out/attendance/business-trip/BusinessTripFinalFinance';

type Props = {
  id: string;

  title?: string;
  subtitle?: string;

  statusLabel?: string;

  statusVariant?: any;

  statusClassName?: string;

  onBack: () => void;
  onRefresh: () => void | Promise<any>;

  onPrint?: () => void;
  disablePrint?: boolean;

  disableRefresh?: boolean;
  isRefreshing?: boolean;
};

export default function FinanceHeader({
  id,
  title = 'Detail Pengajuan Dinas (Finance)',
  subtitle,

  statusLabel,
  statusVariant = 'outline',
  statusClassName,

  onBack,
}: Props) {
  const { businessTripOne, userByEmployee, businessTripOneError } =
    useGetOneBusinessTripFinance(id);
  if (businessTripOneError || !businessTripOne) {
    return (
      <div className="space-y-4">
        <div className="rounded-3xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-700">
          Data Dinas tidak ditemukan.
        </div>
        <Button variant="outline-general" onClick={() => onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>
      </div>
    );
  }
  return (
    <div
      className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between"
      data-hide-on-print
    >
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-[18px] font-semibold tracking-tight text-black sm:text-[22px]">
            {title}
          </h1>

          {statusLabel ? (
            statusClassName ? (
              <span className={statusClassName}>{statusLabel}</span>
            ) : (
              <Badge variant={statusVariant} size="small">
                {statusLabel}
              </Badge>
            )
          ) : null}
        </div>

        {subtitle ? <p className="text-sm font-medium text-black/50">{subtitle}</p> : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {/* BACK */}
        <Button type="button" variant="outline-general" size="small" onClick={onBack}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Kembali
        </Button>

        {/* LIHAT BERKAS – HIDE DI MOBILE */}
        <Button
          type="button"
          variant="black"
          size="small"
          className="hidden sm:inline-flex"
          onClick={() => {
            if (typeof window === 'undefined') return;
            window.open(`/business-trip/finance/${encodeId(String(id))}`);
          }}
        >
          <FileArchive className="mr-2 h-4 w-4" />
          Lihat Berkas
        </Button>

        {/* DOWNLOAD PDF */}
        {userByEmployee ? (
          <PDFDownloadLink
            document={<BusinessTripPdfFinal user={userByEmployee} businessTrip={businessTripOne} />}
            fileName={`Dinas-${userByEmployee.nip}-${userByEmployee.first_name}${
              userByEmployee.last_name ? '-' + userByEmployee.last_name : ''
            }.pdf`}
          >
            {({ loading }) => (
              <Button variant="outline-black" size="small" disabled={loading}>
                <Download className="mr-2 h-4 w-4" />
                {loading ? 'Menyiapkan…' : 'Download PDF'}
              </Button>
            )}
          </PDFDownloadLink>
        ) : (
          <Button size="small" disabled className="opacity-50">
            <Download className="mr-2 h-4 w-4" />
            Download PDF
          </Button>
        )}
      </div>
    </div>
  );
}
