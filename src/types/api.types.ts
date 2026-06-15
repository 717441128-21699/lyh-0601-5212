import type { User } from './model.types';

export interface ApiResponse<T = any> {
  code: number;
  data: T;
  message?: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: string;
    username: string;
    realName: string;
    role: User['role'];
    orgId: string;
    orgName: string;
    phone?: string;
    avatar?: string;
  };
}

export interface Page<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface LoginParams {
  username: string;
  password: string;
}

export interface AlertQueryParams {
  page?: number;
  pageSize?: number;
  status?: string;
  level?: string;
  type?: string;
  province?: string;
  keyword?: string;
}

export interface ApprovalCommentParams {
  comment?: string;
}

export interface ExecuteParams {
  type: '融冰' | '降压' | '其他';
  comment?: string;
}
