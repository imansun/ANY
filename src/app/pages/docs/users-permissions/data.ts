export interface Server {
  name: string;
  host: string;
}

export interface ColumnMeta {
  name: string;
  type: string;
  maxLen: number | null;
  nullable: string;
  description: string;
}

export interface DiscoveredTables {
  userTable?: string;
  groupTable?: string;
  permissionTable?: string;
  roleTable?: string;
  allFound?: string[];
}

export interface PaginationInfo {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface UsersPermissionsResponse {
  users: any[];
  userColumns: ColumnMeta[];
  discoveredTables?: DiscoveredTables;
  pagination?: PaginationInfo;
}
