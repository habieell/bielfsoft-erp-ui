import useSWR from 'swr';

// utils
import { ICheckApproval } from '@/types/public';
import { endpoints, fetcher } from '@/utils/axios';

// const options = {
//   revalidateIfStale: true,
//   revalidateOnFocus: false,
//   revalidateOnReconnect: false,
// };
//

const URL_Check_Approval = endpoints.checkApproval;

export function useGetCheckApproval(id?: string) {
  const { data, error, isLoading } = useSWR<{ data: ICheckApproval }>(
    id ? `${URL_Check_Approval}/${id}` : null,
    fetcher
  );

  return {
    checkApproval: data?.data || null,
    checkApprovalLoading: isLoading,
    checkApprovalError: !!error,
  };
}
