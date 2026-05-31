import api from './axios';

export interface UserRecord {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'SALES_USER';
  department: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserDto {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'SALES_USER';
  department?: string;
}

export interface UpdateUserDto {
  firstName?: string;
  lastName?: string;
  email?: string;
  role?: 'SUPER_ADMIN' | 'ADMIN' | 'SALES_USER';
  department?: string;
}

export interface PaginatedUsersResponse {
  data: UserRecord[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

class UsersService {
  private readonly baseUrl = '/users';

  async getUsers(params?: {
    page?: number;
    limit?: number;
    search?: string;
    role?: string;
    isActive?: boolean;
  }): Promise<PaginatedUsersResponse> {
    const response = await api.get<PaginatedUsersResponse>(this.baseUrl, { params });
    return response.data;
  }

  async getUserById(id: string): Promise<UserRecord> {
    const response = await api.get<{ data: UserRecord }>(`${this.baseUrl}/${id}`);
    return response.data.data;
  }

  async createUser(data: CreateUserDto): Promise<UserRecord> {
    const response = await api.post<{ data: UserRecord }>(this.baseUrl, data);
    return response.data.data;
  }

  async updateUser(id: string, data: UpdateUserDto): Promise<UserRecord> {
    const response = await api.patch<{ data: UserRecord }>(`${this.baseUrl}/${id}`, data);
    return response.data.data;
  }

  async toggleUserStatus(id: string, isActive: boolean): Promise<UserRecord> {
    const response = await api.patch<{ data: UserRecord }>(`${this.baseUrl}/${id}/status`, { isActive });
    return response.data.data;
  }
}

export const usersService = new UsersService();
