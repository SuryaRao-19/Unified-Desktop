// A random data key encrypts the journal. Only its password-wrapped form is persisted.
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const bytes = (n) => crypto.getRandomValues(new Uint8Array(n));
function encode(data) {
  const view = new Uint8Array(data);
  let s = "";
  for (let i = 0; i < view.length; i += 8192)
    s += String.fromCharCode(...view.subarray(i, i + 8192));
  return btoa(s);
}
const decode = (value) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
async function wrappingKey(password, salt) {
  const source = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: decode(salt), hash: "SHA-256", iterations: 600000 },
    source,
    { name: "AES-GCM", length: 256 },
    false,
    ["wrapKey", "unwrapKey"],
  );
}
export async function seal(key, entries) {
  const iv = bytes(12);
  const data = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoder.encode(JSON.stringify(entries)),
  );
  return { iv: encode(iv), ciphertext: encode(data) };
}
export async function createVault(password) {
  const salt = encode(bytes(16)),
    iv = bytes(12);
  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"],
  );
  const wrapped = await crypto.subtle.wrapKey(
    "raw",
    key,
    await wrappingKey(password, salt),
    { name: "AES-GCM", iv },
  );
  const record = {
    version: 1,
    salt,
    wrapIv: encode(iv),
    wrapped: encode(wrapped),
    ...(await seal(key, {})),
  };
  return { record, key, entries: {} };
}
export async function openVault(record, password) {
  if (record.version !== 1) throw Error("Unknown journal format");
  const key = await crypto.subtle.unwrapKey(
    "raw",
    decode(record.wrapped),
    await wrappingKey(password, record.salt),
    { name: "AES-GCM", iv: decode(record.wrapIv) },
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  const entries = JSON.parse(
    decoder.decode(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: decode(record.iv) },
        key,
        decode(record.ciphertext),
      ),
    ),
  );
  if (!entries || typeof entries !== "object" || Array.isArray(entries))
    throw Error("Invalid journal");
  for (const [day, value] of Object.entries(entries)) {
    if (
      !/^\d{4}-\d{2}-\d{2}(?:~[a-f0-9-]{36})?$/.test(day) ||
      (value.notebook !== undefined && typeof value.notebook !== "string") ||
      (value.emotion !== undefined && typeof value.emotion !== "string") ||
      (value.time !== undefined && typeof value.time !== "string") ||
      (value.media !== undefined &&
        (!Array.isArray(value.media) ||
          !value.media.every(
            (m) =>
              m &&
              typeof m.name === "string" &&
              typeof m.src === "string" &&
              /^data:(?:image\/(?:png|jpeg|webp)|audio\/(?:webm|mpeg|ogg|wav)|application\/pdf);base64,[A-Za-z0-9+/=]+$/.test(
                m.src,
              ),
          ))) ||
      typeof value.text !== "string" ||
      typeof value.mood !== "string" ||
      (value.title !== undefined && typeof value.title !== "string") ||
      (value.tags !== undefined && typeof value.tags !== "string") ||
      (value.favorite !== undefined && typeof value.favorite !== "boolean")
    )
      throw Error("Invalid entry");
  }
  return { key, entries, record };
}

// Reauthenticate and rotate both keys. Previously exported copies keep their original password.
export async function rotateVault(record, oldPassword, newPassword) {
  if (newPassword.length < 12 || oldPassword === newPassword)
    throw Error("Enter a new passphrase.");
  const { entries } = await openVault(record, oldPassword);
  const fresh = await createVault(newPassword);
  const next = { ...fresh.record, ...(await seal(fresh.key, entries)) };
  await openVault(next, newPassword);
  return next;
}

// A second, independent wrapping key. Only the user keeps the recovery code.
// Reissue by rotating the vault key so the previous code cannot unlock new saves.
export async function issueRecovery(record, password) {
  const { entries } = await openVault(record, password);
  const fresh = await createVault(password);
  const code = encode(bytes(32))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
  const salt = encode(bytes(16)),
    iv = bytes(12);
  const wrapped = await crypto.subtle.wrapKey(
    "raw",
    fresh.key,
    await wrappingKey(code, salt),
    { name: "AES-GCM", iv },
  );
  const updated = {
    ...fresh.record,
    ...(await seal(fresh.key, entries)),
    recovery: { salt, wrapIv: encode(iv), wrapped: encode(wrapped) },
  };
  await openVault({ ...updated, ...updated.recovery }, code);
  return { code, record: updated, key: fresh.key };
}
export async function recoverJournal(record, code, password) {
  if (!record.recovery || password.length < 12)
    throw Error("A recovery code and new password are required.");
  const { salt, wrapIv, wrapped } = record.recovery;
  return rotateVault(
    { ...record, salt, wrapIv, wrapped },
    code.trim(),
    password,
  );
}
