export interface MockCompany {
  code: string;
  name: string;
  logoUrl?: string;
}

export interface MockUser {
  id: number;
  companyCode: string;
  username: string;
  password: string;
}

export const MOCK_COMPANIES: MockCompany[] = [
  {
    code: '1',
    name: 'Solaris Demo Company',
    logoUrl: 'solaris-logo.svg',
  },
];

export const MOCK_USERS: MockUser[] = [
  {
    id: 1,
    companyCode: '1',
    username: 'admin',
    password: '123',
  },
];
