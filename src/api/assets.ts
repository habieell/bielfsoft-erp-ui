import { useMemo } from 'react';
import useSWR, { mutate } from 'swr';
import { buildQuery } from './helper';

import {
  IVehicle,
  ICreateVehicle,
  IUpdateVehicle,
  ICategories,
  ICreateCategories,
  IUpdateCategories,
  IAsset,
  ICreateAsset,
  IUpdateAsset,
  IAssignment,
  ICreateAssignment,
  IUpdateAssignment,
  IAssetFile,
  ICreateAssetFile,
  IReturnAssignment,
  IAssetSummaryCompany,
} from '@/types/assets';

// utils
import axios, { fetcher, endpoints } from '@/utils/axios';

const options = {
  revalidateIfStale: true,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
};

const URL_Categories = endpoints.assets.categories;
const URL_Asset = endpoints.assets.base;
const URL_Vehicle = endpoints.assets.vehicle;
const URL_Assignment = endpoints.assets.assignment;
const URL_AssetFile = endpoints.assets.file;
const URL_AssetSummary_company = endpoints.assets.summaryCompany;

// =========================
// CATEGORIES
// =========================
export function useGetAllCategories(params?: { office_id?: string }) {
  const query = useMemo(() => {
    if (!params?.office_id) return '';
    return `?office_id=${params.office_id}`;
  }, [params]);
  const { data, error, isLoading, isValidating } = useSWR<{
    data: ICategories[];
  }>(`${URL_Categories}${query}`, fetcher, options);
  return useMemo(
    () => ({
      categories: data?.data || [],
      categoriesLoading: isLoading,
      categoriesIsValidating: isValidating,
      categoriesError: error,
    }),
    [data, isLoading, isValidating, error]
  );
}

//create
export async function createCategories(data: Partial<ICreateCategories>) {
  try {
    const res = await axios.post(URL_Categories, data);
    await mutate((key) => typeof key === 'string' && key.startsWith(URL_Categories));
    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//update
export async function editCategories(id: string, data: Partial<IUpdateCategories>) {
  try {
    const res = await axios.patch(`${URL_Categories}/${id}`, data);

    await Promise.all([mutate(URL_Categories), mutate(`${URL_Categories}/${id}`)]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//delete
export async function deleteCategories(id: string) {
  try {
    const res = await axios.delete(`${URL_Categories}/${id}`);

    await Promise.all([mutate(URL_Categories), mutate(`${URL_Categories}/${id}`)]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

// =========================
// ASSET
// =========================
export function useGetAllAsset(params?: {
  office_id?: string;
  company_id?: string;
  category_id?: string;
}) {
  const query = useMemo(() => buildQuery(params || {}), [params]);

  const { data, error, isLoading, isValidating } = useSWR<{
    data: IAsset[];
  }>(`${URL_Asset}${query}`, fetcher, options);

  return useMemo(
    () => ({
      assets: data?.data || [],
      assetsLoading: isLoading,
      assetsIsValidating: isValidating,
      assetsError: error,
    }),
    [data, isLoading, isValidating, error]
  );
}

export function useGetOneAsset(id?: string) {
  const { data, error, isLoading } = useSWR<{ data: IAsset }>(
    id ? `${URL_Asset}/${id}` : null,
    fetcher
  );
  return {
    assetOne: data?.data || null,
    assetOneLoading: isLoading,
    assetOneError: !!error,
  };
}

//create
export async function createAsset(data: Partial<ICreateAsset>) {
  try {
    const res = await axios.post(URL_Asset, data);
    await mutate((key) => typeof key === 'string' && key.startsWith(URL_Asset));
    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//update
export async function editAsset(id: string, data: Partial<IUpdateAsset>) {
  try {
    const res = await axios.patch(`${URL_Asset}/${id}`, data);

    await Promise.all([mutate(URL_Asset), mutate(`${URL_Asset}/${id}`)]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//delete
export async function deleteAsset(id: string) {
  try {
    const res = await axios.delete(`${URL_Asset}/${id}`);

    await Promise.all([mutate(URL_Asset), mutate(`${URL_Asset}/${id}`)]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

// =========================
// ASSIGNMENT
// =========================
export function useGetAllAssignment(params?: {
  office_id?: string;
  company_id?: string;
  category_id?: string;
}) {
  const query = useMemo(() => buildQuery(params || {}), [params]);
  const { data, error, isLoading, isValidating } = useSWR<{
    data: IAssignment[];
  }>(`${URL_Assignment}${query}`, fetcher, options);

  return useMemo(
    () => ({
      assignments: data?.data || [],
      assignmentsLoading: isLoading,
      assignmentsIsValidating: isValidating,
      assignmentsError: error,
    }),
    [data, isLoading, isValidating, error]
  );
}

export function useGetOneAssignment(id?: string) {
  const { data, error, isLoading } = useSWR<{ data: IAssignment }>(
    id ? `${URL_Assignment}/${id}` : null,
    fetcher
  );
  return {
    assignmentOne: data?.data || null,
    assignmentOneLoading: isLoading,
    assignmentOneError: !!error,
  };
}

export async function createAssignment(data: Partial<ICreateAssignment>) {
  try {
    const res = await axios.post(URL_Assignment, data);
    await mutate((key) => typeof key === 'string' && key.startsWith(URL_Assignment));
    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//update
export async function editAssignment(id: string, data: Partial<IUpdateAssignment>) {
  try {
    const res = await axios.patch(`${URL_Assignment}/${id}`, data);

    await Promise.all([mutate(URL_Assignment), mutate(`${URL_Assignment}/${id}`)]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

export async function returnAssignment(id: string, data: Partial<IReturnAssignment>) {
  try {
    const res = await axios.post(`${URL_Assignment}/${id}/return`, data);

    await Promise.all([mutate(URL_Assignment), mutate(`${URL_Assignment}/${id}`)]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

//delete
export async function deleteAssignment(id: string) {
  try {
    const res = await axios.delete(`${URL_Assignment}/${id}`);

    await Promise.all([mutate(URL_Assignment), mutate(`${URL_Assignment}/${id}`)]);

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

// =========================
// ASSET FILE
// =========================
export function useGetAllAssetFile(params?: { asset_id?: string }) {
  const query = useMemo(() => buildQuery(params || {}), [params]);
  const { data, error, isLoading, isValidating } = useSWR<{
    data: IAssetFile[];
  }>(`${URL_AssetFile}${query}`, fetcher, options);

  return useMemo(
    () => ({
      assetFiles: data?.data || [],
      assetFilesLoading: isLoading,
      assetFilesIsValidating: isValidating,
      assetFilesError: error,
    }),
    [data, isLoading, isValidating, error]
  );
}

export async function createAssetFile(data: Partial<ICreateAssetFile>) {
  try {
    const formData = new FormData();

    if (data.asset_id) formData.append('asset_id', data.asset_id);
    if (data.file_type) formData.append('file_type', data.file_type);
    if (data.description) formData.append('description', data.description);

    // 🔥 FIX PENTING
    if (data.file instanceof File) {
      formData.append('file', data.file);
    } else {
      throw new Error('File tidak valid (bukan File)');
    }

    const res = await axios.post(URL_AssetFile, formData);

    await mutate((key) => typeof key === 'string' && key.startsWith(URL_AssetFile));

    return res.data;
  } catch (error: any) {
    throw error;
  }
}

export async function editAssetFile(id: string, data: Partial<ICreateAssetFile>) {
  try {
    const formData = new FormData();
    if (data.asset_id) formData.append('asset_id', data.asset_id);
    if (data.file_type) formData.append('file_type', data.file_type);
    if (data.description) formData.append('description', data.description);
    // optional replace file
    if (data.file) {
      formData.append('file', data.file);
    }
    const res = await axios.patch(`${URL_AssetFile}/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    await mutate((key) => typeof key === 'string' && key.startsWith(URL_AssetFile));
    return res.data;
  } catch (error: any) {
    throw error;
  }
}

export async function deleteAssetFile(id: string, asset_id?: string) {
  try {
    const res = await axios.delete(`${URL_AssetFile}/${id}`);
    const promises: Promise<any>[] = [mutate(URL_AssetFile), mutate(`${URL_AssetFile}/${id}`)];

    // ✅ TAMBAHAN (INI KUNCI)
    if (asset_id) {
      const key = `${URL_AssetFile}?asset_id=${asset_id}`;
      promises.push(mutate(key));
    }
    await Promise.all(promises);
    return res.data;
  } catch (error: any) {
    throw error;
  }
}

// =========================
// VEHICLE
// =========================
//get all
export function useGetAllVehicle(params?: string) {
  const { data, error, isLoading, isValidating } = useSWR<{ data: IVehicle[] }>(
    URL_Vehicle + (params ?? ''),
    fetcher,
    options
  );

  const memoized = useMemo(() => {
    return {
      vehicle: (data?.data || []) as IVehicle[],
      vehicleLoading: isLoading,
      vehicleIsValidating: isValidating,
      vehicleError: error,
    };
  }, [data, isLoading, isValidating, error]);

  return memoized;
}

//create vehicle
export async function createVehicle(data: Partial<ICreateVehicle>) {
  try {
    const res = await axios.post(URL_Vehicle, data);
    await mutate((key) => typeof key === 'string' && key.startsWith(URL_Vehicle));
    return res.data;
  } catch (error: any) {
    console.error('Error saat membuat vehicle:', error.response?.data || error.message);
    return false;
  }
}

//edit vehicle
export async function editVehicle(id: string, data: Partial<IUpdateVehicle>) {
  try {
    const res = await axios.patch(`${URL_Vehicle}/${id}`, data);
    mutate(
      URL_Vehicle,
      (existing: any) => {
        if (!existing?.data) return { data: [res.data] };
        return {
          ...existing,
          data: existing.data.map((item: any) => (item.id === id ? { ...item, ...data } : item)),
        };
      },
      false
    );

    await mutate((key) => typeof key === 'string' && key.startsWith(URL_Vehicle));
    return res.data;
  } catch (error) {
    console.error(error);
    return false;
  }
}

//delete vehicle
export async function deleteVehicle(id: string) {
  try {
    const res = await axios.delete(`${URL_Vehicle}/${id}`);
    await Promise.all([
      mutate(`${URL_Vehicle}/${id}`),
      mutate((key) => typeof key === 'string' && key.startsWith(URL_Vehicle)),
    ]);

    return { success: true, data: res.data };
  } catch (error: any) {
    console.error('Error saat menghapus vehicle:', error.response?.data || error.message);
    return {
      success: false,
      message: error.response?.data?.message || 'Terjadi kesalahan saat menghapus jadwal kerja.',
    };
  }
}

// =========================
// VEHICLE
// =========================
export function useGetAssetSummaryCompany(params?: { office_id?: string; company_id?: string }) {
  const query = useMemo(() => buildQuery(params || {}), [params]);

  const { data, error, isLoading, isValidating } = useSWR<{
    data: IAssetSummaryCompany[];
  }>(`${URL_AssetSummary_company}${query}`, fetcher, options);

  const selectedCompany = useMemo(() => {
    if (!params?.company_id) return null;
    return data?.data?.find((item) => item.id === params.company_id);
  }, [data, params]);

  return {
    assetSummaryCompany: selectedCompany,
    assetSummaryCompanyLoading: isLoading,
    assetSummaryCompanyIsValidating: isValidating,
    assetSummaryCompanyError: error,
  };
}
