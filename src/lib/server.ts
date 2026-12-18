import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import type { Server } from './sharing';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

interface Row { opponent: string; goals_for: number; goals_against: number; overtime: boolean; played_at: string; confirmed: boolean }

function connect(address: string, publicKey: string): Server {
  const db = createClient(address, publicKey, { auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } });
  const check = ({ error }: { error: { message: string } | null }) => { if (error) throw new Error(error.message); };
  /** A random id, made the first time the user shares. No name, email or device details. */
  async function signIn() {
    const { data } = await db.auth.getSession();
    if (!data.session) check(await db.auth.signInAnonymously());
  }
  return {
    async upload(games) { await signIn(); check(await db.from('shared_games').upsert(games, { onConflict: 'uploader,id' })); },
    async remove(ids) { await signIn(); check(await db.from('shared_games').delete().in('id', ids)); },
    // Row security limits this to the user's own rows. The filter is only there because the API requires one.
    async removeAll() { await signIn(); check(await db.from('shared_games').delete().neq('id', '')); },
    async clubGames(name) {
      const { data, error } = await db.rpc('club_games', { club_name: name });
      if (error) throw new Error(error.message);
      return (data as Row[]).map((r) => ({ opponent: r.opponent, us: r.goals_for, them: r.goals_against, overtime: r.overtime, playedAt: Date.parse(r.played_at), confirmed: r.confirmed }));
    },
  };
}

/** Null until a server is set up. The app then hides everything about sharing. */
export const server: Server | null = url && key ? connect(url, key) : null;
