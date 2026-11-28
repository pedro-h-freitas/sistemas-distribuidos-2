export type Tokens = {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
};

const key = "locadora.session";
let tokens: Tokens | null = null;

try {
  const raw = sessionStorage.getItem(key);
  if (raw) tokens = JSON.parse(raw) as Tokens;
} catch {
  /* storage unavailable */
}

let generation = 0;
const listeners = new Set<() => void>();

export const session = {
  get: () => tokens,
  generation: () => generation,
  subscribe: (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  set: (value: Tokens | null, renewal = false) => {
    if (!renewal) generation += 1;
    tokens = value;
    try {
      if (value) sessionStorage.setItem(key, JSON.stringify(value));
      else sessionStorage.removeItem(key);
    } catch {
      /* storage unavailable */
    }
    listeners.forEach((listener) => listener());
  },
};
