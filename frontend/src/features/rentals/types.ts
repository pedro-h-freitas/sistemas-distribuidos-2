export type Rental = {
  id: string;
  userId: string;
  rentedAt: string;
  returnedAt: string | null;
  items: {
    id: string;
    rentalId: string;
    copyId: string;
    movieTitle?: string | null;
  }[];
};

export type Selection = { id: string; title: string };
export type Cart = {
  items: Selection[];
  toggle: (item: Selection) => void;
  clear: () => void;
};
