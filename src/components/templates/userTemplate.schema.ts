export const TAX_STATUS_LABEL: Record<string, string> = {
  'TK/0': 'Tidak Kawin, 0 Tanggungan',
  'TK/1': 'Tidak Kawin, 1 Tanggungan',
  'TK/2': 'Tidak Kawin, 2 Tanggungan',
  'TK/3': 'Tidak Kawin, 3 Tanggungan',
  'K/0': 'Kawin, 0 Tanggungan',
  'K/1': 'Kawin, 1 Tanggungan',
  'K/2': 'Kawin, 2 Tanggungan',
  'K/3': 'Kawin, 3 Tanggungan',
};

export const ADDRESS_TYPE_LABEL: Record<string, string> = {
  OWN_HOME: 'Rumah Sendiri',
  PARENT_HOME: 'Rumah Orang Tua',
  RENTED: 'Sewa',
  DORM: 'Asrama',
  OTHER: 'Lainnya',
};

export const userExcelTemplate = [
  // base
  { key: 'nip', label: 'NIP', required: true },
  { key: 'first_name', label: 'Nama Depan', required: true },
  { key: 'last_name', label: 'Nama Belakang', required: true },
  { key: 'nickname', label: 'Nama Panggilan' },

  { key: 'gender', label: 'Jenis Kelamin', required: true, note: 'M / F' },
  { key: 'birth_place', label: 'Tempat Lahir', required: true },
  { key: 'birth_date', label: 'Tanggal Lahir', required: true, note: 'YYYY-MM-DD' },
  { key: 'blood_type', label: 'Gol. Darah', note: 'A / B / AB / O' },
  { key: 'height', label: 'Tinggi Badan' },
  { key: 'weight', label: 'Berat Badan' },

  // status
  { key: 'marital_status', label: 'Status Pernikahan', note: 'SINGLE / MARRIED' },
  {
    key: 'tax_status',
    label: 'Status Pajak',
    enum: TAX_STATUS_LABEL,
  },

  // contact
  { key: 'primary_mail', label: 'Email Utama' },
  { key: 'secondary_mail', label: 'Email Cadangan' },
  { key: 'primary_phone', label: 'No HP Utama' },
  { key: 'secondary_phone', label: 'No HP Cadangan' },
  { key: 'home_phone', label: 'Telepon Rumah' },

  // address
  {
    key: 'address_type',
    label: 'Tipe Alamat',
    enum: ADDRESS_TYPE_LABEL,
  },
  { key: 'street', label: 'Jalan' },
  { key: 'rt', label: 'RT' },
  { key: 'rw', label: 'RW' },
  { key: 'village', label: 'Desa' },
  { key: 'sub_district', label: 'Kecamatan' },
  { key: 'city', label: 'Kota', required: true },
  { key: 'province', label: 'Provinsi', required: true },
  { key: 'postal_code', label: 'Kode Pos', required: true },
];

//================================================================================================================
//Infromasi base user
export const AccessInformation = [
  { key: 'full_name', label: 'Nama' },
  { key: 'email', label: 'email' },
  { key: 'password', label: 'password' },
];
