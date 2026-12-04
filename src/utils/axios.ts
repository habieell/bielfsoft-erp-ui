import { installTokenRefresh } from './token-refresh';
import axios, { AxiosRequestConfig } from 'axios';
import { HOST_API } from '@/config-global';

export const endpoints = {
  bucket: {
    public: 'v1/bucket/public/upload',
    private: 'v1/bucket/private/upload',
  },
  auth: {
    login: 'v1/auth/login',
    logout: 'v1/auth/logout',
    refresh: 'v1/auth/refresh',
    changePassword: '/v1/auth/change-password',
    changeStatus: '/v1/auth',
  },
  user: {
    users: '/v1/user',
    me: 'v1/user/me',
    byemployee: 'v1/user/by-employee',
    adresses: 'v1/address',
    contacts: 'v1/contact',
    educations: 'v1/education',
    document: 'v1/document',
    status: 'v1/status',
    family: 'v1/family',
  },
  Company: {
    companies: 'v1/company',
    departments: 'v1/department',
    offices: 'v1/office',
    positions: 'v1/position',
    positionsLevel: 'v1/position-level',
    officeAddress: 'v1/office-address',
    jobdesk: 'v1/jobdesk',
    contract: 'v1/contract',
    workSchedule: 'v1/work-schedule',
    workScheduleDay: 'v1/work-schedule-day',
    holiday: 'v1/holiday',
  },
  Contract: {
    contract: 'v1/contract',
    me: 'v1/contract/me',
    contractComponent: 'v1/contract-component',
    contractComponentMe: 'v1/contract-component/me',
    componentType: 'v1/component-type',
  },
  Calendar: {
    calendar: 'v1/calendar/days',
    reset: 'v1/calendar/days/bulk',
    generateYear: 'v1/calendar/years',
  },
  attendance: {
    attendance: 'v1/attendance',
    checkIn: 'v1/attendance/check-in',
    checkOut: (id: string) => `v1/attendance/${id}/check-out`,
    list: 'v1/attendance',
    me: 'v1/attendance/me',
    detail: (id: string) => `v1/attendance/${id}`,
    updateNote: (id: string) => `v1/attendance/${id}/note`,
    requestType: 'v1/request-type',
    //leave
    leave: 'v1/leave',
    annualLeave: 'v1/annual-leave-balance',
    attendanceCorrection: 'v1/attendance-correction',
  },

  leave: {
    leave: 'v1/leave',
    list: 'v1/leave',
    me: 'v1/leave/me',
    requestMe: 'v1/leave/request-me',
    history: 'v1/leave/history',
    detail: (id: string) => `v1/leave/${id}`,
    create: 'v1/leave',
    approve: (id: string) => `v1/leave/${id}/approve`,
    reject: (id: string) => `v1/leave/${id}/reject`,
  },

  requestType: {
    list: 'v1/request-type',
    detail: (id: string) => `v1/request-type/${id}`,
    create: 'v1/request-type',
    update: (id: string) => `v1/request-type/${id}`,
    delete: (id: string) => `v1/request-type/${id}`,
  },

  permit: {
    permit: 'v1/permit',
    list: 'v1/permit',
    me: 'v1/permit/me',
    requestMe: 'v1/permit/request-me',
    history: 'v1/permit/history',
    detail: (id: string) => `v1/permit/${id}`,
    create: 'v1/permit',
    approve: (id: string) => `v1/permit/${id}/approve`,
    reject: (id: string) => `v1/permit/${id}/reject`,
  },

  contract: {
    list: 'v1/contract',
    detail: (id: string) => `v1/contract/${id}`,
    create: 'v1/contract',
    update: (id: string) => `v1/contract/${id}`,
    delete: (id: string) => `v1/contract/${id}`,
  },
  contractComponent: {
    list: 'v1/contract-component',
    detail: (id: string) => `v1/contract-component/${id}`,
    create: 'v1/contract-component',
    update: (id: string) => `v1/contract-component/${id}`,
    delete: (id: string) => `v1/contract-component/${id}`,
  },
  // ================== DINAS / BUSINESS TRIP ==================

  vehicle: {
    list: 'v1/vehicle',
    detail: (id: string) => `v1/vehicle/${id}`,
    create: 'v1/vehicle',
    update: (id: string) => `v1/vehicle/${id}`,
    delete: (id: string) => `v1/vehicle/${id}`,
  },

  vehicleUsage: {
    list: 'v1/vehicle-usage',
    detail: (id: string) => `v1/vehicle-usage/${id}`,
    create: 'v1/vehicle-usage',
    update: (id: string) => `v1/vehicle-usage/${id}`,
    delete: (id: string) => `v1/vehicle-usage/${id}`,

    availability: 'v1/vehicle-usage/availability',
    driver: 'v1/vehicle-usage/driver',
  },
  dinas: {
    employee: {
      list: 'v1/business-trip/employee',
      me: 'v1/business-trip/employee/me',
      detail: (id: string) => `v1/business-trip/employee/${id}`,
      create: 'v1/business-trip/employee',
      requestMe: 'v1/business-trip/employee/request-me',
      // alias
      requestToApprove: 'v1/business-trip/employee/request-me',

      approve: (id: string) => `v1/business-trip/employee/${id}/approve`,
      reject: (id: string) => `v1/business-trip/employee/${id}/reject`,
      cancel: (id: string) => `v1/business-trip/employee/${id}/cancel`,

      report: (id: string) => `v1/business-trip/employee/${id}/report`,
      proofs: (id: string) => `v1/business-trip/employee/${id}/proofs`,

      reimbursementCreate: (tripId: string) => `v1/business-trip/employee/${tripId}/reimbursements`,
      reimbursementListMe: 'v1/business-trip/employee/reimbursements/me',
      reimbursementDetail: (reimbursementId: string) =>
        `v1/business-trip/employee/reimbursements/${reimbursementId}`,

      history: 'v1/business-trip/employee/history',
      historyAdmin: 'v1/business-trip/admin',
    },

    hr: {
      list: 'v1/business-trip/hr',
      requestMe: 'v1/business-trip/hr/request-me',
      detail: (id: string) => `v1/business-trip/hr/${id}`,
      approve: (id: string) => `v1/business-trip/hr/${id}/approve`,
      reject: (id: string) => `v1/business-trip/hr/${id}/reject`,

      history: 'v1/business-trip/hr/history',
      updateDestination: (id: string) => `v1/business-trip/hr/${id}/destination`,
    },

    admin: 'v1/business-trip/admin',

    finance: {
      list: 'v1/business-trip/finance',
      detail: (id: string) => `v1/business-trip/finance/${id}`,

      historyList: (params?: {
        page?: number;
        per_page?: number;
        sort?: string;
        order?: 'asc' | 'desc';
        status?: string;
        search?: string;
      }) => {
        const sp = new URLSearchParams();
        sp.set('type', 'history');

        if (params?.page != null) sp.set('page', String(params.page));
        if (params?.per_page != null) sp.set('per_page', String(params.per_page));
        if (params?.sort) sp.set('sort', params.sort);
        if (params?.order) sp.set('order', params.order);
        if (params?.status) sp.set('status', params.status);
        if (params?.search) sp.set('search', params.search);

        return `v1/business-trip/finance?${sp.toString()}`;
      },

      approveAdvance: (advanceId: string) =>
        `v1/business-trip/finance/advance/${advanceId}/approve`,
      payAdvance: (advanceId: string) => `v1/business-trip/finance/advance/${advanceId}/pay`,

      realization: (advanceId: string) =>
        `v1/business-trip/finance/advance/${advanceId}/realization`,
      payRealization: (advanceId: string) =>
        `v1/business-trip/finance/advance/${advanceId}/realization/pay`,

      approveReimbursement: (reimbursementId: string) =>
        `v1/business-trip/finance/${reimbursementId}/reimbursement/approve`,
      reimbursementPayment: (reimbursementId: string) =>
        `v1/business-trip/finance/${reimbursementId}/payment`,
    },
  },
  summary: {
    user: 'v1/summary/user',
    company: 'v1/summary/company',
    attendance: 'v1/summary/attendance',
    attendanceMe: 'v1/summary/attendance/me',
    attendanceReport: 'v1/summary/attendance/report',
  },

  compensation: {
    employee: {
      list: 'v1/compensation-employee',
      detail: (id: string) => `v1/compensation-employee/${id}`,
      create: 'v1/compensation-employee',
      update: (id: string) => `v1/compensation-employee/${id}`,
      delete: (id: string) => `v1/compensation-employee/${id}`,
    },
    hr: {
      list: 'v1/compensation-hr',
      detail: (id: string) => `v1/compensation-hr/${id}`,
      decision: (id: string) => `v1/compensation-hr/${id}/decision`,
    },
    owner: {
      list: 'v1/compensation-owner',
      detail: (id: string) => `v1/compensation-owner/${id}`,
      decision: (id: string) => `v1/compensation-owner/${id}/decision`,
    },
    // Default aliases mapped to valid employee CRUD routes (replaces legacy 404 v1/compensation-events)
    list: 'v1/compensation-employee',
    detail: (id: string) => `v1/compensation-employee/${id}`,
    create: 'v1/compensation-employee',
    update: (id: string) => `v1/compensation-employee/${id}`,
    delete: (id: string) => `v1/compensation-employee/${id}`,
  },

  assets: {
    base: 'v1/asset',
    categories: 'v1/asset-category',
    assignment: 'v1/asset-assignment',
    file: 'v1/asset-file',
    vehicle: 'v1/vehicle',
    summaryCompany: 'v1/asset-summary/company',
  },
  activityLog: 'v1/activity-log',
  checkApproval: 'v1/attendance/public/approval',
};

const axiosInstance = axios.create({
  baseURL: HOST_API,
  withCredentials: true,
});

// ----------------- Refresh Token Interceptor -----------------
export type ApiError = Error & {
  status?: number;
  data?: any;
  type?: 'SESSION_EXPIRED' | string;
};

installTokenRefresh(axiosInstance, endpoints.auth.refresh, endpoints.auth.login);

export const fetcher = async (args: string | [string, AxiosRequestConfig]) => {
  const [url, config] = Array.isArray(args) ? args : [args];
  const res = await axiosInstance.get(url, { ...config });
  return res.data;
};

export default axiosInstance;
