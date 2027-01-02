const SESSION_KEY = "xs_nobar";
const HOST_KEY = "xs_nobar_host";

/** Room yang sedang diikuti tab ini. `at` adalah "season:episode" terakhir yang sesuai room. */
export interface NobarSession {
  room: string;
  mediaKey: string;
  name: string;
  at: string;
  following: boolean;
}

function read<T>(storage: () => Storage, key: string): T | null {
  try {
    return JSON.parse(storage().getItem(key) ?? "null") as T | null;
  } catch {
    return null;
  }
}

function write(storage: () => Storage, key: string, value: unknown) {
  try {
    storage().setItem(key, JSON.stringify(value));
  } catch {
    // Penyimpanan diblokir: nobar tetap jalan, hanya tidak bertahan setelah refresh.
  }
}

const tab = () => window.sessionStorage;
const browser = () => window.localStorage;

export const getNobarSession = () => read<NobarSession>(tab, SESSION_KEY);
export const saveNobarSession = (session: NobarSession) => write(tab, SESSION_KEY, session);
export const clearNobarSession = () => write(tab, SESSION_KEY, null);

/** Token host untuk room ini, atau null bila browser ini bukan host-nya. */
export function getNobarHostToken(room: string): string | null {
  const saved = read<{ room: string; token: string }>(browser, HOST_KEY);
  return saved?.room === room ? saved.token : null;
}

export function saveNobarHostToken(room: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const token = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  write(browser, HOST_KEY, { room, token });
}
