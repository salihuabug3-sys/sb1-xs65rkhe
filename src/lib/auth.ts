import { supabase } from './supabase';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
}

export async function signup(email: string, password: string, name: string) {
  try {
    const passwordHash = await hashPassword(password);

    const { data, error } = await supabase
      .from('admins')
      .insert([
        {
          email,
          password_hash: passwordHash,
          name,
        },
      ])
      .select()
      .single();

    if (error) throw error;

    return { success: true, user: data };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Signup failed' };
  }
}

export async function login(email: string, password: string) {
  try {
    const passwordHash = await hashPassword(password);

    const { data, error } = await supabase
      .from('admins')
      .select('*')
      .eq('email', email)
      .eq('password_hash', passwordHash)
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return { success: false, error: 'Invalid email or password' };
    }

    localStorage.setItem('auth_user', JSON.stringify(data));
    localStorage.setItem('auth_token', btoa(email + ':' + password));

    return { success: true, user: data };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Login failed' };
  }
}

export function logout() {
  localStorage.removeItem('auth_user');
  localStorage.removeItem('auth_token');
}

export function getAuthUser(): AuthUser | null {
  const user = localStorage.getItem('auth_user');
  return user ? JSON.parse(user) : null;
}

export function isAuthenticated(): boolean {
  return !!localStorage.getItem('auth_user');
}

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}
