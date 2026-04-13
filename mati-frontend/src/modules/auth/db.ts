// M.A.T.I — Auth: simple in-memory user store (no WASM, no external deps)
// For a real deployment, replace with a proper backend auth call.

interface User {
  username: string;
  password: string;
}

// Predefined users — add more here as needed
const USERS: User[] = [
  { username: 'admin', password: 'admin123' },
  { username: 'asesor', password: 'mati2024' },
];

export interface AuthResult {
  success: boolean;
  username?: string;
  error?: string;
}

export function login(username: string, password: string): AuthResult {
  if (!username.trim() || !password.trim()) {
    return { success: false, error: 'Usuario y contraseña son requeridos.' };
  }

  const user = USERS.find(
    (u) => u.username === username.trim() && u.password === password
  );

  if (user) {
    return { success: true, username: user.username };
  }

  return { success: false, error: 'Usuario o contraseña incorrectos.' };
}
