'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Plus, ChevronRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useGetAllContract } from '@/api/contract';
import { paths } from '@/routes/paths';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { IContract } from '@/types/contract';
import Link from 'next/link';
import { encodeId } from '@/utils/encode';
import { View } from 'lucide-react';
import { usePermission } from '@/auth/permission/use-permission';

/* =========================
   Page Component
   ========================= */
export default function Page() {
  const router = useRouter();
  const { canCreate, canView, canDelete, canEdit } = usePermission();
  const handleSelect = (type: string) => {
    let url = '';

    switch (type) {
      case 'REGULAR':
        url = paths.karyawan.kontrak.createContractRegular;
        break;
      case 'PROMOTION':
        url = paths.karyawan.kontrak.promotion;
        break;
      case 'TRANSFER':
        url = paths.karyawan.kontrak.transfer;
        break;
      case 'TERMINATION':
        url = paths.karyawan.kontrak.termination;
        break;
      default:
        url = paths.karyawan.kontrak.createContractRegular;
    }

    router.push(`${url}`);
  };

  const {
    contract,
    totalActive,
    expiringIn7Days,
    expiringIn14Days,
    expiringIn30Days,
    totalInactive,
    contractLoading,
    totalContractPerUser,
  } = useGetAllContract('?status=ACTIVE');

  const container = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.05 },
    },
  };

  const row = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0 },
  };

  if (contractLoading) return <div>Loading...</div>;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Kontrak Kerja</h2>
          <p className="text-muted-foreground text-sm">
            Monitoring masa berlaku kontrak dan perpanjangan.
          </p>
        </div>
        <div className="flex gap-2">
          {canView('CONTRACT_COMPONENT_TYPE') && (
            <Link href={paths.karyawan.kontrak.ContractComponentType.root}>
              <Button
                variant="outline-general"
                className="inline-flex items-center rounded-md px-4 py-4 font-medium"
              >
                Komponen Kontrak
              </Button>
            </Link>
          )}
          {canView('CONTRACT') && (
            <DropdownMenu>
              <DropdownMenuTrigger className="inline-flex items-center rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">
                <Plus className="mr-2 h-4 w-4" />
                Create New Contract
              </DropdownMenuTrigger>

              <DropdownMenuContent sideOffset={6} className="min-w-[200px]">
                {canCreate('CONTRACT') && (
                  <>
                    <DropdownMenuItem onClick={() => handleSelect('REGULAR')}>
                      Kontrak Reguler
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => handleSelect('PROMOTION')}>
                      Kontrak Lanjutan
                    </DropdownMenuItem>
                  </>
                )}
                {canEdit('CONTRACT') && (
                  <>
                    <DropdownMenuItem onClick={() => handleSelect('TRANSFER')}>
                      Transfer
                    </DropdownMenuItem>
                  </>
                )}
                {canDelete('CONTRACT') && (
                  <>
                    <DropdownMenuItem onClick={() => handleSelect('TERMINATION')}>
                      Termination
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>

      {/* Info cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-6">
        <InfoCard title="Aktif" value={totalActive} />
        <InfoCard title="Habis ≤ 30 hari" value={expiringIn30Days} />
        <InfoCard title="Habis ≤ 14 hari" value={expiringIn14Days} />
        <InfoCard title="Habis ≤ 7 hari" value={expiringIn7Days} />
        <InfoCard title="Expired" value={totalInactive} />
      </div>
      {/* Bar chart */}
      {/* <Card className="p-4">
        <div className="text-muted-foreground text-sm">Kontrak berakhir per minggu (6 minggu)</div>
        <div className="mt-2">
          <ContractsEndingBarChart data={weeklyData} heightClassName="h-48" />
        </div>
      </Card> */}

      {/* Table */}
      <Card className="overflow-hidden p-0">
        <div className="border-b p-4">
          <div className="text-sm font-medium">Daftar Kontrak</div>
          <div className="text-muted-foreground text-xs">
            Tips: Urutkan berdasarkan “Sisa (hari)” untuk prioritas perpanjangan.
          </div>
        </div>

        <motion.div
          className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm"
          variants={container}
          initial="hidden"
          animate="visible"
        >
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Karyawan</TableHead>
                <TableHead>Mulai</TableHead>
                <TableHead>Berakhir</TableHead>
                <TableHead>sisa</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-[180px] text-center">Aksi</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              <AnimatePresence initial={false}>
                {contract.map((item: IContract) => (
                  <motion.tr
                    key={item.id}
                    variants={row}
                    initial="hidden"
                    animate="visible"
                    exit={{ opacity: 0 }}
                    className="border-t border-gray-200 transition-colors hover:bg-gray-50"
                  >
                    <TableCell>
                      {item.user?.first_name} {item.user?.last_name}
                      <Badge variant="success" className="ml-2 rounded px-1 py-0 text-xs">
                        {totalContractPerUser[item.user?.id] ?? 1}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {' '}
                      {item.start_date ? new Date(item.start_date).toLocaleDateString() : '—'}
                    </TableCell>
                    <TableCell>
                      {' '}
                      {item.end_date ? new Date(item.end_date).toLocaleDateString() : '—'}
                    </TableCell>
                    <TableCell>
                      {item.sisa_kontrak !== null && item.sisa_kontrak !== undefined
                        ? `${item.sisa_kontrak} hari`
                        : '—'}
                    </TableCell>
                    <TableCell>
                      {' '}
                      <Badge variant={item.status === 'ACTIVE' ? 'green' : 'red'} size="small">
                        {item.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center gap-2">
                        <Button size="small" variant="black" asChild>
                          <Link
                            href={`${paths.karyawan.kontrak.employee}/${encodeId(item.user.id)}`}
                            prefetch={false}
                          >
                            <View size={14} />
                            Detail
                          </Link>
                        </Button>
                      </div>
                    </TableCell>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </TableBody>
          </Table>
          {/* ---------- FOOTER ---------- */}
          <div className="flex items-center justify-between border-t px-4 py-3 text-sm text-gray-500">
            <div>
              Menampilkan {contract.length} kontrak yang segera berakhir dari total{' '}
              {totalActive + totalInactive} kontrak
            </div>

            {contract.length > 2 && (
              <Button size="small" variant="black" className="flex items-center" asChild>
                <Link href={paths.karyawan.kontrak.listContract}>
                  <span>Lihat Semua</span>
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </Button>
            )}
          </div>
        </motion.div>
      </Card>
    </div>
  );
}

/* ====== InfoCard ====== */
function InfoCard({ title, value }: { title: string; value: number }) {
  return (
    <Card className="p-4">
      <div className="text-muted-foreground text-sm">{title}</div>
      <div className="mt-1 text-2xl font-semibold">{value}</div>
    </Card>
  );
}
