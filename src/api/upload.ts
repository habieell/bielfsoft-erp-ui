// /lib/upload.ts
import axios, { endpoints } from '@/utils/axios';
import { cdnUrl } from '@/utils/cdn';

export async function uploadToPrivateBucket(file: File, directory?: string): Promise<string> {
  try {
    const formData = new FormData();
    formData.append('file', file);

    // tambahkan optional directory
    if (directory) formData.append('directory', directory);

    const url = endpoints.bucket.private;
    const response = await axios.post(url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    const key = response.data?.data?.key;
    if (!key) throw new Error("Respons backend tidak mengandung field 'key'");

    // Gunakan cdnUrl untuk membuat URL final
    return cdnUrl(key);
  } catch (error: any) {
    console.error('Gagal upload file:', error);
    throw new Error(error?.response?.data?.message || 'Gagal upload file');
  }
}

export async function uploadToPublicBucket(file: File, directory?: string): Promise<string> {
  try {
    const formData = new FormData();
    formData.append('file', file);

    // tambahkan optional directory
    if (directory) formData.append('directory', directory);

    const url = endpoints.bucket.public;
    const response = await axios.post(url, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });

    const key = response.data?.data?.key;
    if (!key) throw new Error("Respons backend tidak mengandung field 'key'");

    // Gunakan cdnUrl untuk membuat URL final
    return cdnUrl(key);
  } catch (error: any) {
    console.error('Gagal upload file:', error);
    throw new Error(error?.response?.data?.message || 'Gagal upload file');
  }
}
