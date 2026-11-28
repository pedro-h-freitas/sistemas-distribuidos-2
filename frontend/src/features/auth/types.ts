import type { User } from "../users/types";

export type Credentials = { email: string; password: string };
export type { Tokens } from "../../lib/api/session";

export type Auth = {
  user: User | undefined;
  signedIn: boolean;
  loading: boolean;
  error: unknown;
  retry: () => void;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
};
