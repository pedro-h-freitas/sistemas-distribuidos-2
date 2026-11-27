import { useState, type PropsWithChildren } from "react";

import type { Selection } from "../types";
import { CartContext } from "../contexts/CartContext";

export function CartState({ children }: PropsWithChildren) {
  const [items, setItems] = useState<Selection[]>([]);

  return (
    <CartContext.Provider
      value={{
        items,
        clear: () => setItems([]),
        toggle: (item) =>
          setItems((old) =>
            old.some((x) => x.id === item.id)
              ? old.filter((x) => x.id !== item.id)
              : [...old, item],
          ),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
