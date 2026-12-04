import SummaryPDFClient from './SummaryPDFClient';

interface PageProps {
  searchParams: Promise<{
    from: string;
    to: string;
    userIds?: string;
  }>;
}

export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;

  const { from, to, userIds } = params;

  const parsedUserIds = userIds?.split(',') || [];

  return <SummaryPDFClient from={from} to={to} userIds={parsedUserIds} />;
}
