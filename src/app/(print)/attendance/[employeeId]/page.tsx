import { decodeId } from '@/utils/encode';
import AttendancePDFClient from './AttendancePDFClient';

interface PageProps {
  params: Promise<{
    employeeId: string;
  }>;
  searchParams: Promise<{
    yearMonth: string;
  }>;
}

export default async function Page({ params, searchParams }: PageProps) {
  const decodedId = decodeId((await params).employeeId);
  const { yearMonth } = await searchParams;

  return <AttendancePDFClient employeeId={decodedId} yearMonth={yearMonth} />;
}
