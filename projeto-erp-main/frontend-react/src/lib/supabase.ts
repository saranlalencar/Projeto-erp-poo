import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

// When vtx_no_persist is set in sessionStorage (user unchecked "Lembrar de mim"),
// session tokens are stored in sessionStorage so they disappear when the browser closes.
const customStorage = {
  getItem: (k: string): string | null =>
    sessionStorage.getItem('vtx_no_persist')
      ? sessionStorage.getItem(k)
      : localStorage.getItem(k),
  setItem: (k: string, v: string): void => {
    if (sessionStorage.getItem('vtx_no_persist')) {
      sessionStorage.setItem(k, v);
    } else {
      localStorage.setItem(k, v);
    }
  },
  removeItem: (k: string): void => {
    localStorage.removeItem(k);
    sessionStorage.removeItem(k);
  },
};

export const supabase = createClient(url, key, { auth: { storage: customStorage } });
export const supabaseSession = supabase;
