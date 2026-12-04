'use client';

import { useCallback, useState } from 'react';
import { updateBusinessTripDestinationAsHC } from '@/api/dinas';
import type { BusinessTripUpdateDestinationPayload, BusinessTrip } from '@/types/dinas';

export function useUpdateBusinessTripDestination() {
  const [updating, setUpdating] = useState(false);

  const updateDestination = useCallback(
    async (id: string, payload: BusinessTripUpdateDestinationPayload): Promise<BusinessTrip> => {
      setUpdating(true);
      try {
        return await updateBusinessTripDestinationAsHC(id, payload);
      } finally {
        setUpdating(false);
      }
    },
    []
  );

  return { updateDestination, updating };
}
