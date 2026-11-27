import { useContext } from "react";

import { CartContext } from "../contexts/CartContext";

export function useCart() {
  const value = useContext(CartContext);

  if (!value) throw new Error("CartProvider ausente");

  return value;
}
