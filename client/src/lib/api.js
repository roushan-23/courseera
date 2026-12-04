const API_BASE = '/api';

export async function api(path, { method = 'GET', body, headers = {} } = {}) {
  const token = localStorage.getItem('cc_token');
  const config = {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
  };

  if (body !== undefined) {
    config.body = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE}${path}`, config);
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json() : await res.text();

  if (!res.ok) {
    const msg = typeof data === 'object' && data?.error ? data.error : 'Request failed';
    throw new Error(msg);
  }

  return data;
}

export function formatInr(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

export function getCourseImage(category = '') {
  const map = {
    'Programming Languages': '/images/courses/programming.svg',
    'Frontend Development': '/images/courses/frontend.svg',
    'Backend Development': '/images/courses/backend.svg',
    'Database Management': '/images/courses/database.svg',
    'Full Stack Development': '/images/courses/fullstack.svg',
    'Data Science and Artificial Intelligence': '/images/courses/ai.svg',
    'Development Tools and Other Skills': '/images/courses/tools.svg',
  };
  return map[category] || '/images/courses/programming.svg';
}
