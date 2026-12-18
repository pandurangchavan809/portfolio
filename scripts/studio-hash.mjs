// Prints the VITE_STUDIO_KEY_HASH value for a Resume Studio passphrase.
// Usage: npm run studio:hash -- "your long passphrase"
// Must match src/private/lock.ts.
import { pbkdf2Sync } from "node:crypto";

const passphrase = process.argv[2];
if (!passphrase || passphrase.length < 12) {
  console.error('Give a passphrase of at least 12 characters: npm run studio:hash -- "your long passphrase"');
  process.exit(1);
}

const hash = pbkdf2Sync(passphrase, "pandurang-resume-studio:v1", 310_000, 32, "sha256").toString("hex");
console.log(`VITE_STUDIO_KEY_HASH=${hash}`);
