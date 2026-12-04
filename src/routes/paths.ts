export const paths = {
  universal: {
    login: '/login',
    setting: '/setting',
    contactUs: '/contact-us',
    home: '/',
    api: {
      user: '/api/templates/user',
    },
    onBoarding: '/on-boarding',
  },
  karyawan: {
    pusatData: {
      root: '/karyawan',
      add: '/karyawan/add',
      edit: '/karyawan/edit',
    },
    kontrak: {
      root: '/karyawan/kontrak',
      createContractRegular: '/karyawan/kontrak/create-contract-regular',
      promotion: '/karyawan/kontrak/promotion',
      transfer: '/karyawan/kontrak/transfer',
      termination: '/karyawan/kontrak/termination',
      employee: '/karyawan/kontrak/employee',
      listContract: '/karyawan/kontrak/list-kontrak',
      ContractComponentType: {
        root: '/karyawan/kontrak/contract-component-type',
        create: '/karyawan/kontrak/contract-component-type/create-contract-component-type',
      },
    },
    kpi: '/karyawan/kpi',
    permintaanDokumen: '/karyawan/permintaan-dokumen',
    tindakDisiplin: '/karyawan/tindak-disiplin',
  },
  perusahaan: {
    ringkasanPerusahaan: '/perusahaan',
    office: '/perusahaan/office',
    department: '/perusahaan/department',
    position: '/perusahaan/position',
    //
    jadwalKerja: '/perusahaan/jadwal-kerja',
    jamKerja: '/perusahaan/jam-kerja',
    //
    positionLevel: '/perusahaan/position-level',
    holiday: '/perusahaan/holiday',
  },

  payroll: {
    ringkasanPayroll: '/payroll',
    calender: '/payroll/calender',
  },
  absensi: {
    root: '/absensi',
    attendanceCorrection: '/absensi/koreksi-absen',
    employee: '/absensi/employee',
    riwayat: '/absensi/riwayat',
    izin: {
      root: '/absensi/izin',
      add: '/absensi/izin/add',
      approval: '/absensi/izin/persetujuan',
    },
    cuti: {
      root: '/absensi/cuti',
      add: '/absensi/cuti/add',
      approval: '/absensi/cuti/persetujuan',
    },
    compensation: {
      root: '/absensi/compensation',
      add: '/absensi/compensation/add',
      detail: (id: string) => `/absensi/compensation/${id}`,
    },
    requestType: '/absensi/request-type',
    annualLeave: '/absensi/annual-leave',
  },
  dinas: {
    root: '/dinas',
    pengajuanDinas: '/dinas/pengajuan',
    pengajuanDinasFinance: '/dinas/finance/pengajuan',
    pembayaranDinas: '/dinas/finance/pembayaran',
    persetujuanManager: {
      root: '/dinas/persetujuan-manager',
      detail: (id: string) => `/dinas/persetujuan-manager/${id}`,
    },

    rekapDinas: '/dinas/rekap',
    realisasi: '/dinas/finance/realization',
    pembayaranRealisasi: '/dinas/finance/realization-payment',
    reimbursement: '/dinas/reimbursement',
    persetujuan: '/dinas/persetujuan',
    pembayaranReimbursement: '/dinas/pay-reimbursement',
    historyDinas: '/dinas/history',
  },
  keuangan: {
    root: '/keuangan',
    rekening: '/keuangan/rekening',
    reimbursement: '/keuangan/reimbursement',
  },
  recruitment: {
    recruitment: '/recruitment',
    manPowwerPlanning: '/recruitment/mpp',
    lowongan: '/recruitment/lowongan',
    pelamar: '/recruitment/pelamar',
    pipeline: '/recruitment/pipeline',
    jadwal: '/recruitment/jadwal',
    offers: '/recruitment/offers',
    onboarding: '/recruitment/onboarding',
    analytics: '/recruitment/analytics',
  },
  laporan: {
    laporan: '/laporan',
    laporanKaryawan: '/laporan/laporan-karyawan',
  },
  assets: {
    base: '/assets',
    create: '/assets/create',
    edit: '/assets/edit',
    categories: '/assets/categories',
    assignment: '/assets/assignment',
    file: '/assets/file',
    vehicle: '/assets/vehicle',
  },
  calendar: {
    calendar: '/calendar',
  },
  activityLog: '/activity-log',
  checkApproval: '/check-approval',
  meetingRoom: {
    root: '/ruang-meeting',
    room: '/ruang-meeting/ruangan',
  },
};
