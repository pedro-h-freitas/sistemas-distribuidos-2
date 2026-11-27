export type Role = "CUSTOMER" | "EMPLOYEE";

export type User = {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
  deletedAt: string | null;
};

export type UserCreate = { name: string; email: string; password: string };

export type UserUpdate = Pick<UserCreate, "name" | "email">;

export type UserChange =
  | { kind: "create"; data: UserCreate }
  | { kind: "update"; id: string; data: UserUpdate }
  | { kind: "remove"; id: string };
