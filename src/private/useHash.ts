import { useEffect, useState } from "react";

/** The current location.hash, kept in sync with navigation (links, back/forward, typed URLs). */
export function useHash() {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const onChange = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return hash;
}

/** Navigates within the site by changing the hash (adds a browser history entry). */
export const navigate = (hash: string) => {
  if (window.location.hash !== hash) window.location.hash = hash;
};
