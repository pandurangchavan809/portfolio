/**
 * Passphrase lock shared by the private pages (Resume Studio and Applications).
 * Must match scripts/studio-hash.mjs: do not change SALT or ITERATIONS.
 *
 * The private pages are only built into the site when VITE_STUDIO_KEY_HASH is set (see App.tsx).
 * The lock keeps visitors out of the pages. It does not encrypt code that ships in the bundle, which
 * is why application records and resume files never ship in it: they live in your browser (IndexedDB).
 */
export const KEY_HASH: string | undefined = import.meta.env.VITE_STUDIO_KEY_HASH || undefined;

const SALT = "pandurang-resume-studio:v1";
const ITERATIONS = 310_000;
const SESSION_KEY = "resume-studio-unlocked";

export async function hashPassphrase(passphrase: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(passphrase), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: enc.encode(SALT), iterations: ITERATIONS },
    key,
    256,
  );
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const isUnlocked = () => {
  if (!KEY_HASH) return true;
  try {
    return sessionStorage.getItem(SESSION_KEY) === KEY_HASH;
  } catch {
    return false;
  }
};

export async function unlock(passphrase: string) {
  if (!KEY_HASH || (await hashPassphrase(passphrase)) !== KEY_HASH) return false;
  try {
    sessionStorage.setItem(SESSION_KEY, KEY_HASH);
  } catch {
    // Unlock still applies until the page reloads.
  }
  return true;
}

export const lock = () => {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Nothing stored.
  }
};
