import axios from 'axios';

// ── Demo data ─────────────────────────────────────────────────────────
let DEMO_COMPLAINTS = [
  { id: 1, title: 'Water leakage in Block A Room 12', description: 'The overhead pipe has been leaking continuously for 3 days causing damage to property.', category: 'Hostel', status: 'PENDING', resolutionNote: null, userName: 'John Doe', userId: 1, createdAt: '2026-02-20T09:00:00', updatedAt: null },
  { id: 2, title: 'Projector not working in Lab 3', description: 'The projector bulb is blown out. Classes are being disrupted.', category: 'Infrastructure', status: 'IN_PROGRESS', resolutionNote: null, userName: 'John Doe', userId: 1, createdAt: '2026-02-21T11:30:00', updatedAt: '2026-02-22T08:00:00' },
  { id: 3, title: 'Mess food quality issue', description: 'Food served on Wednesday was stale and caused stomach issues.', category: 'Food', status: 'RESOLVED', resolutionNote: 'Mess vendor has been warned and quality checks are now daily.', userName: 'John Doe', userId: 1, createdAt: '2026-02-18T07:00:00', updatedAt: '2026-02-19T14:00:00' },
  { id: 4, title: 'Wi-Fi down in Block B', description: 'No internet connectivity for the past 2 days affecting online submissions.', category: 'IT Support', status: 'PENDING', resolutionNote: null, userName: 'Jane Smith', userId: 3, createdAt: '2026-02-22T10:00:00', updatedAt: null },
  { id: 5, title: 'Bus route 4 skips main gate', description: 'Students are missing the bus because it no longer stops at the main gate.', category: 'Transport', status: 'IN_PROGRESS', resolutionNote: null, userName: 'Jane Smith', userId: 3, createdAt: '2026-02-23T08:00:00', updatedAt: '2026-02-23T10:00:00' },
  { id: 6, title: 'Library AC not working', description: 'Air conditioning in the library has been off for a week.', category: 'Infrastructure', status: 'RESOLVED', resolutionNote: 'AC unit has been repaired and is now functional.', userName: 'Alice Rao', userId: 4, createdAt: '2026-02-15T13:00:00', updatedAt: '2026-02-17T09:00:00' },
];

function isDemo() {
  return localStorage.getItem('token')?.startsWith('demo-');
}

function demoDelay(data) {
  return new Promise((res) => setTimeout(() => res({ data }), 300));
}
// ─────────────────────────────────────────────────────────────────────

const instance = axios.create({
  baseURL: 'http://localhost:8080',
  headers: { 'Content-Type': 'application/json' },
});

instance.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

instance.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.clear();
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

// ── Auth ──────────────────────────────────────────────────────────────
export const authService = {
  login: (body) => {
    if (body.email === 'user@demo.com' && body.password === 'user123') {
      return demoDelay({ token: 'demo-user-token', user: { id: 1, name: 'John Doe', email: 'user@demo.com', role: 'USER' } });
    }
    if (body.email === 'admin@demo.com' && body.password === 'admin123') {
      return demoDelay({ token: 'demo-admin-token', user: { id: 2, name: 'Admin User', email: 'admin@demo.com', role: 'ADMIN' } });
    }
    return instance.post('/api/auth/login', body);
  },

  register: (body) => {
    if (isDemo() || body.email.includes('demo')) {
      return demoDelay({ message: 'Registration successful' });
    }
    return instance.post('/api/auth/register', body);
  },
};

// ── User Complaints ───────────────────────────────────────────────────
export const userService = {
  getMyComplaints: () => {
    if (isDemo()) {
      const uid = parseInt(localStorage.getItem('userId') || '1');
      return demoDelay(DEMO_COMPLAINTS.filter((c) => c.userId === uid));
    }
    return instance.get('/api/user/complaints');
  },

  createComplaint: (body) => {
    if (isDemo()) {
      const uid = parseInt(localStorage.getItem('userId') || '1');
      const name = localStorage.getItem('userName') || 'Demo User';
      const newC = {
        id: Date.now(),
        ...body,
        status: 'PENDING',
        resolutionNote: null,
        userName: name,
        userId: uid,
        createdAt: new Date().toISOString(),
        updatedAt: null,
      };
      DEMO_COMPLAINTS.unshift(newC);
      return demoDelay(newC);
    }
    return instance.post('/api/user/complaints', body);
  },
};

// ── Admin Complaints ──────────────────────────────────────────────────
export const adminService = {
  getAllComplaints: (params = {}) => {
    if (isDemo()) {
      let list = [...DEMO_COMPLAINTS];
      if (params.status && params.status !== 'All') list = list.filter((c) => c.status === params.status);
      if (params.category && params.category !== 'All') list = list.filter((c) => c.category === params.category);
      const page = params.page || 0;
      const size = params.size || 8;
      const total = list.length;
      const content = list.slice(page * size, page * size + size);
      return demoDelay({ content, totalPages: Math.max(1, Math.ceil(total / size)), totalElements: total });
    }
    return instance.get('/api/admin/complaints', { params });
  },

  updateComplaint: (id, body) => {
    if (isDemo()) {
      const c = DEMO_COMPLAINTS.find((x) => x.id === id);
      if (c) { c.status = body.status; c.resolutionNote = body.resolutionNote; c.updatedAt = new Date().toISOString(); }
      return demoDelay(c);
    }
    return instance.put(`/api/admin/complaints/${id}`, body);
  },
};

export default instance;
