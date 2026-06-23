export interface User {
  id: string;
  username: string;
  name?: string;
  displayName?: string | null;
  email?: string | null;
}
