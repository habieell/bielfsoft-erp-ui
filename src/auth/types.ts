export type AuthUserType = null | Record<string, any>;
export type AuthContract = {
  id?: string;
  status?: string;
  start_date?: string;
  end_date?: string | null;
  company?: {
    id: string;
    name: string;
  };
  office?: {
    id: string;
    name: string;
  };
  department?: {
    id: string;
    name: string;
  };
  position?: {
    id?: string;
    name?: string;
    level?: {
      id?: string;
      name?: string;
    };
  };
};

export type AuthStateType = {
  status?: string;
  loading: boolean;
  user: AuthUserType;
  contract: AuthContract;
};

export type JWTContextType = {
  user: AuthUserType;
  contract: AuthContract | null;
  method: string;
  loading: boolean;
  authenticated: boolean;
  unauthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  updateProfile: (profile: any) => Promise<boolean>;
  updatePassword: (data: { password: string; confirm_password: string }) => Promise<boolean>;
  logout: () => void;
};

//-----------------------------------------------------------------------------------------------------------
export type AuthReadiness = 'UNKNOWN' | 'READY' | 'REQUIRE_NIP';
