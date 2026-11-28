export type MovieInput = {
  title: string;
  description: string | null;
  releaseDate: string | null;
  durationMinutes: number | null;
  genre: string | null;
};

export type Movie = MovieInput & { id: string };

export type CopyStatus = "available" | "rented" | "maintenance";

export type Copy = { id: string; movieId: string; status: CopyStatus };

export type MovieChange =
  | { kind: "removeMovie" | "removeCopy"; id: string }
  | {
      kind: "createCopies";
      id: string;
      quantity: number;
      status: Exclude<CopyStatus, "rented">;
    }
  | { kind: "updateCopy"; id: string; status: Exclude<CopyStatus, "rented"> };
