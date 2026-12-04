// src/api/vehicle.ts

import axiosInstance, { endpoints } from '@/utils/axios';
import type {
  ApiListResponse,
  ApiDetailResponse,
  Vehicle,
  GetVehiclesParams,
  VehicleCreatePayload,
  VehicleUpdatePayload,
} from '@/types/vehicle';

export async function getVehicles(params?: GetVehiclesParams) {
  const res = await axiosInstance.get<ApiListResponse<Vehicle>>(endpoints.vehicle.list, { params });
  return res.data;
}

export async function getVehicleById(id: string) {
  const res = await axiosInstance.get<ApiDetailResponse<Vehicle>>(endpoints.vehicle.detail(id));
  return res.data;
}

export async function createVehicle(payload: VehicleCreatePayload) {
  const res = await axiosInstance.post(endpoints.vehicle.create, payload);
  return res.data;
}

export async function updateVehicle(id: string, payload: VehicleUpdatePayload) {
  const res = await axiosInstance.patch(endpoints.vehicle.update(id), payload);
  return res.data;
}

export async function deleteVehicle(id: string) {
  const res = await axiosInstance.delete(endpoints.vehicle.delete(id));
  return res.data;
}
