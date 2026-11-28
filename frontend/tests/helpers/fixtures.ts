import type { User } from "@/features/users/types";
import type { Movie, Copy } from "@/features/movies/types";
import type { Rental } from "@/features/rentals/types";
import type { Tokens } from "@/lib/api/session";
import type { Page } from "@/lib/api/types";
export const customer: User = {
  id: "u1",
  name: "Ana Silva",
  email: "ana@example.com",
  role: "CUSTOMER",
  createdAt: "2026-01-01T12:00:00Z",
  deletedAt: null,
};
export const employee: User = { ...customer, id: "u2", role: "EMPLOYEE" };
export const movie: Movie = {
  id: "m1",
  title: "Matrix",
  genre: "Ficção",
  description: "Sinopse",
  releaseDate: "1999-03-31",
  durationMinutes: 136,
};
export const copy: Copy = { id: "c1", movieId: movie.id, status: "available" };
export const rental: Rental = {
  id: "r1",
  userId: customer.id,
  rentedAt: "2026-01-01T12:00:00Z",
  returnedAt: null,
  items: [
    { id: "i1", rentalId: "r1", copyId: copy.id, movieTitle: movie.title },
  ],
};
export const tokens: Tokens = {
  accessToken: "access",
  refreshToken: "refresh",
  tokenType: "bearer",
};
export const paged = <T>(items: T[]): Page<T> => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 20,
});
