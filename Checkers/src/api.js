const API_BASE = 'http://localhost:3000/api';

export function getToken()  { return localStorage.getItem('checkers_token'); }
export function getUser()   { const u = localStorage.getItem('checkers_user'); return u ? JSON.parse(u) : null; }
export function isLoggedIn(){ return !!getToken(); }

export function setAuth(token, user) {
    localStorage.setItem('checkers_token', token);
    localStorage.setItem('checkers_user', JSON.stringify(user));
}

export function clearAuth() {
    localStorage.removeItem('checkers_token');
    localStorage.removeItem('checkers_user');
}

export async function apiCall(endpoint, method = 'GET', body = null) {
    const headers = { 'Content-Type': 'application/json' };
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const opts = { method, headers };
    if (body) opts.body = JSON.stringify(body);
    const res  = await fetch(`${API_BASE}${endpoint}`, opts);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'API error');
    return data;
}

export const api = {
    login:       (username, password)        => apiCall('/auth/login',    'POST', { username, password }),
    register:    (username, email, password) => apiCall('/auth/register', 'POST', { username, email, password }),
    me:          ()                          => apiCall('/auth/me'),
    leaderboard: ()                          => apiCall('/players/leaderboard'),
    myStats:     ()                          => apiCall('/players/me/stats'),
    saveGame:    (data)                      => apiCall('/games/result', 'POST', data),
    gameHistory: ()                          => apiCall('/games/history'),
};
