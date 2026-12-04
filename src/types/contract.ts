export interface UseGetAllComponentTypeParams {
  page?: number;
  perPage?: number;
  search?: string;
  displayGroup?: string;
  code?: string;
}

export interface IContract {
  id: string;
  user: {
    id: string;
    first_name: string;
    last_name: string;
    nip: string;
    photo_url: string;
  };
  company: {
    id: string;
    name: string;
  };
  office: {
    id: string;
    name: string;
  };
  department: {
    id: string;
    name: string;
  };
  position: {
    id: string;
    name: string;
  };
  attendance_mode: string;
  work_schedule: {
    id: string;
    name: string;
  };
  work_schedules_id?: string;
  hr?: {
    id: string;
    nip: string;
    first_name: string;
    last_name: string;
    position?: string;
  };
  finance?: {
    id: string;
    nip: string;
    first_name: string;
    last_name: string;
  };
  director?: {
    id: string;
    nip: string;
    first_name: string;
    last_name: string;
  };
  manager?: {
    id: string;
    nip: string;
    first_name: string;
    last_name: string;
  };
  supervisor?: {
    id: string;
    nip: string;
    first_name: string;
    last_name: string;
  };
  has_annual_leave: boolean;
  start_date: string;
  end_date: string;
  status: string;
  bank_name: string;
  bank_account_no: string;
  sisa_kontrak: number | null;
  durasi_kontrak: number | null;
  created_at: Date;
  updated_at: string;
  components?: IContractComponent[];
  contract_type?: string;
}

export interface CreateContract {
  user_id: string;
  company_id: string;
  office_id: string;
  department_id: string;
  position_id: string;
  attendance_mode: string;
  work_schedules_id?: string | null;
  has_annual_leave: boolean;
  start_date: string;
  end_date: string;
  status: string;
  bank_name: string;
  bank_account_no: string;

  components?: CreateContractComponent[];
}

export interface UpdateContractInfo {
  id?: string;
  attendance_mode?: string;
  work_schedules_id?: string;
  work_schedule?: {
    id: string;
    name: string;
  };
  bank_name?: string;
  bank_account_no?: string;
  has_annual_leave?: boolean;
  start_date?: string | null;
  end_date?: string | null;
  status?: string;
}

export interface ContractTransfer {
  id?: string;
  company_id?: string;
  office_id?: string;
  department_id?: string;
  position_id?: string;
  attendance_mode?: string;
  work_schedules_id?: string | null;
}

export interface ContractTerminate {
  id?: string;
  status: string;
}

export interface IBank {
  code: string;
  name: string;
}

// Dummy data bank umum di Indonesia
export const BANK_LIST: IBank[] = [
  { code: 'BCA', name: 'Bank Central Asia (BCA)' },
  { code: 'MANDIRI', name: 'Bank Mandiri' },
  { code: 'BRI', name: 'Bank Rakyat Indonesia (BRI)' },
  { code: 'BNI', name: 'Bank Negara Indonesia (BNI)' },
  { code: 'BSI', name: 'Bank Syariah Indonesia (BSI)' },
  { code: 'CIMB', name: 'CIMB Niaga' },
  { code: 'DANAMON', name: 'Bank Danamon' },
  { code: 'PERMATA', name: 'Bank Permata' },
  { code: 'PANIN', name: 'Bank Panin' },
  { code: 'BTN', name: 'Bank Tabungan Negara (BTN)' },
];

export interface IContractComponentType {
  id: string;
  code: string;
  name: string;
  group_code: string;
  display_group: string;
  display_order: number;
  calc_basis: string;
  is_addition: boolean;
  taxable: boolean;
  is_active: boolean;
  default_amount: number;
  currency_code: string;
  note: string;
}

export interface IContractComponentTypeForm {
  id?: string;
  code?: string;
  name?: string;
  group_code?: string;
  display_group?: string;
  display_order?: number;
  calc_basis?: string;
  is_addition?: boolean;
  taxable?: boolean;
  is_active?: boolean;
  default_amount?: number;
  currency_code?: string;
  note?: string | null;
}

export interface IUpdateComponentType {
  id: string;
  code?: string;
  name?: string;
  group_code?: string;
  display_group?: string;
  display_order?: number;
  calc_basis?: string;
  is_addition?: boolean;
  taxable?: boolean;
  is_active?: boolean;
  default_amount?: number;
  currency_code?: string;
  note?: string | null;
}

export interface IContractComponent {
  id: string;
  contract: IContract[];
  component_type: IContractComponentType;
  amount: number;
  currency_code: string;
  note: string;
}

export interface CreateContractComponent {
  component_type_id: string;
  amount: number;
  currency_code: string; // bisa diperluas
  note?: string | null;
}

export interface IUserContractTable {
  id: string;

  first_name: string;
  last_name: string;

  nip?: string;

  office?: {
    name?: string;
  };

  department?: {
    name?: string;
  };

  auth?: {
    id: string;
    is_active: boolean;
  };
  status: string;
  totalContracts: number;
  contractType: string;

  sisaHariKontrak: number | null;
}
