/* Export chiffré facultatif : AES-GCM avec clé dérivée par PBKDF2. */
(() => {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  const FORMAT = "multisport-plan-partage-chiffre";
  const VERSION = 1;
  const ITERATIONS = 310000;
  function toBase64(bytes) {
    let binary = "";
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return btoa(binary);
  }
  function fromBase64(text) {
    if (typeof text !== "string" || !/^[A-Za-z0-9+/]*={0,2}$/.test(text) || text.length % 4 === 1) throw new Error("Fichier chiffré invalide.");
    return Uint8Array.from(atob(text), c => c.charCodeAt(0));
  }
  async function keyFromPassword(password, salt) {
    const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITERATIONS, hash: "SHA-256" }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function encrypt(payload, password) {
    if (typeof password !== "string" || password.length < 12) throw new Error("Choisis un mot de passe d’au moins 12 caractères.");
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await keyFromPassword(password, salt);
    return encryptWithKey(payload, key, salt);
  }
  async function encryptWithKey(payload, key, salt) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, encoder.encode(JSON.stringify(payload)));
    return { format: FORMAT, version: VERSION, algorithme: "AES-GCM", derivation: "PBKDF2-SHA-256", iterations: ITERATIONS, sel: toBase64(salt), iv: toBase64(iv), donnees: toBase64(new Uint8Array(data)) };
  }
  async function decrypt(envelope, password) {
    if (!envelope || envelope.format !== FORMAT || envelope.version !== VERSION || envelope.algorithme !== "AES-GCM" || envelope.derivation !== "PBKDF2-SHA-256" || envelope.iterations !== ITERATIONS) throw new Error("Format de fichier chiffré non pris en charge.");
    if (typeof password !== "string" || !password) throw new Error("Saisis le mot de passe de cet export.");
    const salt = fromBase64(envelope.sel), iv = fromBase64(envelope.iv), data = fromBase64(envelope.donnees);
    if (salt.length !== 16 || iv.length !== 12 || data.length < 16 || data.length > 5 * 1024 * 1024) throw new Error("Fichier chiffré invalide.");
    try {
      const key = await keyFromPassword(password, salt);
      const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, key, data);
      return JSON.parse(decoder.decode(plain));
    } catch { throw new Error("Mot de passe incorrect ou fichier chiffré endommagé."); }
  }
  async function createVault(payload, password) {
    if (typeof password !== "string" || password.length < 12) throw new Error("Choisis un mot de passe d’au moins 12 caractères.");
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const key = await keyFromPassword(password, salt);
    return { envelope: await encryptWithKey(payload, key, salt), key };
  }
  async function openVault(envelope, password) {
    const payload = await decrypt(envelope, password);
    const salt = fromBase64(envelope.sel), key = await keyFromPassword(password, salt);
    return { payload, key };
  }
  async function resealVault(payload, key, envelope) {
    if (!envelope || envelope.format !== FORMAT || envelope.version !== VERSION) throw new Error("Format de coffre non pris en charge.");
    return encryptWithKey(payload, key, fromBase64(envelope.sel));
  }
  window.partageChiffre = { encrypt, decrypt, createVault, openVault, resealVault, FORMAT, VERSION };
})();
