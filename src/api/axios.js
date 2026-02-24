import axios from 'axios';

// ── Demo data (remove when backend is live) ───────────────────────
const DEMO_COMPLAINTS = [
  { id: 1, title: 'Water leakage in room 12', description: 'Pipe has been leaking for 3 days.', category: 'Hostel', status: 'PENDING', resolutionNote: null, userName: 'Demo User', createdAt: '2026-02-20T09:00:00', updatedAt: null },
  { id: 2, title: 'Projector not working in Lab 3', description: 'The projector bulb is blown out.', category: 'Infrastructure', status: 'IN_PROGRESS', resolutionNote: null, userName: 'Demo User', createdAt: '2026-02-21T11:30:00', updatedAt: '2026-02-22T08:00:00' },
  { id: 3, title: 'Mess food quality issue', description: 'Food served was stale on Wednesday.', category: 'Food', status: 'RESOLVED', resolutionNote: 'Mess vendor has been warned and quality improved.', userName: 'Demo User', createdAt: '2026-02-18T07:00:00', updatedAt: '2026-02-19T14:00:00' },
  { id: 4, title: 'Wi-Fi down in Block B', description: 'No internet for 2 days.', category: 'IT Support', status: 'PENDING', resolutionNote: null, userName: 'Demo Admin', createdAt: '2026-02-22T10:00:00', updatedAt: null },
  { id: 5, title: 'Bus route change needed', description: 'Route 4 skips the main gate stop.', category: 'Transport', status: 'IN_PROGRESS', resolutionNote: null, userName: 'Demo Admin', createdAt: '2026-02-23T08:00:00', updatedAt: '2026-02-23T10:00:00' },
];

function isDemoToken() {
  return localStorage.getItem('token')?.startsWith('demo-token-');
}

function mockResponse(data) {
  return Promise.resolve({ data });
}

function handleDemoRequest(config) {
  const url = config.url || '';
  const method = (config.method || 'get').toLowerCase();

  // GET /complaints/my → user's own complaints (first 3)
  if (method === 'get' && url.includes('/complaints/my')) {
    return mockResponse(DEMO_COMPLAINTS.slice(0, 3));
  }
  // GET /complaints → all complaints (admin)
  if (method === 'get' && url.includes('/complaints')) {
    return mockResponse({ content: DEMO_COMPLAINTS, totalPages: 1 });
  }
  // POST /complaints → add new complaint
  if (method === 'post' && url.includes('/complaints')) {
    const body = JSON.parse(config.data || '{}');
    const newC = { id: Date.now(), ...body, status: 'PENDING', resolutionNote: null, userName: 'Demo User', createdAt: new Date().toISOString(), updatedAt: null };
    DEMO_COMPLAINTS.unshift(newC);
    return mockResponse(newC);
  }
  // PUT /complaints/:id/status → update status
  if (method === 'put' && url.includes('/complaints')) {
    const body = JSON.parse(config.data || '{}');
    const id = parseInt(url.split('/complaints/')[1]);
    const c = DEMO_COMPLAINTS.find((x) => x.id === id);
    if (c) { c.status = body.status; c.resolutionNote = body.resolutionNote; c.updatedAt = new Date().toISOString(); }
    return mockResponse(c);
  }

  return null;
}
// ─────────────────────────────────────────────────────────────────

const API = axios.create({
  baseURL: 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to every request + intercept demo calls
API.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (isDemoToken()) {
    config._isDemoHandled = handleDemoRequest(config);
  }
  return config;
});

// Handle 401 globally + return mock data for demo
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.config?._isDemoHandled) {
      return error.config._isDemoHandled;
    }
    if (error.response?.status === 401) {
      localStorage.clear();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Intercept before request is sent to return demo data immediately
const originalRequest = API.request.bind(API);
API.interceptors.request.use((config) => {
  if (isDemoToken()) {
    const result = handleDemoRequest(config);
    if (result) {
      config.adapter = () => result.then((res) => ({
        data: res.data,
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      }));
    }
  }
  return config;
});

export default API;

