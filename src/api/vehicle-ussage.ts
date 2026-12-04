// src/api/vehicle-usage.ts

import axiosInstance, { endpoints } from '@/utils/axios';
import type { ApiListResponse, ApiDetailResponse } from '@/types/vehicle';
import type {
  VehicleUsage,
  VehicleUsageCreatePayload,
  VehicleUsageUpdatePayload,
  GetVehicleUsageParams,
  GetVehicleAvailabilityParams,
  GetVehicleAvailabilityResponse,
  GetDriversParams,
  GetDriversResponse,
} from '@/types/vehicle-usage';

export async function getVehicleUsages(params?: GetVehicleUsageParams) {
  const res = await axiosInstance.get<ApiListResponse<VehicleUsage>>(endpoints.vehicleUsage.list, {
    params,
  });
  return res.data;
}

export async function getVehicleUsageById(id: string) {
  const res = await axiosInstance.get<ApiDetailResponse<VehicleUsage>>(
    endpoints.vehicleUsage.detail(id)
  );
  return res.data;
}

export async function createVehicleUsage(payload: VehicleUsageCreatePayload) {
  const res = await axiosInstance.post(endpoints.vehicleUsage.create, payload);
  return res.data;
}

export async function updateVehicleUsage(id: string, payload: VehicleUsageUpdatePayload) {
  const res = await axiosInstance.patch(endpoints.vehicleUsage.update(id), payload);
  return res.data;
}

export async function deleteVehicleUsage(id: string) {
  const res = await axiosInstance.delete(endpoints.vehicleUsage.delete(id));
  return res.data;
}

export async function checkVehicleAvailability(params: GetVehicleAvailabilityParams) {
  const res = await axiosInstance.get<GetVehicleAvailabilityResponse>(
    endpoints.vehicleUsage.availability,
    { params }
  );
  return res.data;
}

export async function getDrivers(params: GetDriversParams) {
  const res = await axiosInstance.get<GetDriversResponse>(endpoints.vehicleUsage.driver, {
    params,
  });
  return res.data;
}
