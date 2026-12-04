import RequestDetail from '@/features/erp/RequestDetail';
export default async function Page({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  return <RequestDetail kind={kind} id={id} />;
}
