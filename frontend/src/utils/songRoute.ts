import type { Health } from "../api/types";
import type { PostOptions } from "../context/StudioContext";

export type SongVia = "official" | "session";

const KEY = "insta.songVia";

/** The song source chosen last time (kept between visits). */
export function savedSongVia(): SongVia {
  try {
    return localStorage.getItem(KEY) === "session" ? "session" : "official";
  } catch {
    return "official";
  }
}

export function saveSongVia(via: SongVia) {
  try {
    localStorage.setItem(KEY, via);
  } catch {
    /* private mode: the choice just isn't remembered */
  }
}

/**
 * Where songs come from for this post. Accounts on a Unified login token can use Meta's official Audio API;
 * the user may still switch to the Instagram Login session (full library, choose the part of the song).
 * Every other account always uses the session.
 */
export function songRoute(health: Health | null | undefined, o: PostOptions) {
  const accounts = health?.keys.instagram.official_accounts ?? [];
  const target = accounts.find((a) => a.id === o.account) ?? accounts.find((a) => a.default) ?? accounts[0];
  const canOfficial = !!target?.songs;
  const via: SongVia = canOfficial ? o.songVia : "session";
  return { canOfficial, via, target, sessionUser: sessionAccount(health) };
}

/** The account the Instagram Login session posts as: the real session account, else the saved login username. */
export function sessionAccount(health: Health | null | undefined): string | null {
  const ig = health?.keys.instagram;
  return ig?.session_username?.trim() || ig?.username?.trim() || null;
}

/** The account a post will actually appear on, for previews and messages. */
export function postingAccount(health: Health | null | undefined, o: PostOptions): string | null {
  const r = songRoute(health, o);
  const songViaSession = o.audio === "instagram" && r.via === "session";
  if (!songViaSession && r.target && health?.keys.instagram.official_api) return r.target.username ?? r.target.id;
  return r.sessionUser;
}
