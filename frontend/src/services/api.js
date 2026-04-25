const API_BASE = '/api';

async function fetchAPI(endpoint, options = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.message || '请求失败');
  }

  return response.json();
}

export const api = {
  getReferences: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.append(key, value);
    });
    const query = params.toString();
    return fetchAPI(`/references${query ? `?${query}` : ''}`);
  },

  getReference: (id) => fetchAPI(`/references/${id}`),

  createReference: (data) =>
    fetchAPI('/references', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  updateReference: (id, data) =>
    fetchAPI(`/references/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  deleteReference: (id) =>
    fetchAPI(`/references/${id}`, { method: 'DELETE' }),

  deleteReferences: (ids) =>
    fetchAPI('/references', {
      method: 'DELETE',
      body: JSON.stringify({ ids }),
    }),

  parsePDF: (file) => {
    const formData = new FormData();
    formData.append('pdf', file);
    return fetch(`${API_BASE}/references/parse`, {
      method: 'POST',
      body: formData,
    }).then((res) => res.json());
  },

  formatCitation: (id, style) => fetchAPI(`/format/${style}/${id}`),

  formatBatch: (ids, style) =>
    fetchAPI(`/format/batch/${style}`, {
      method: 'POST',
      body: JSON.stringify({ ids }),
    }),

  getTags: () => fetchAPI('/tags'),

  createTag: (name, color) =>
    fetchAPI('/tags', {
      method: 'POST',
      body: JSON.stringify({ name, color }),
    }),

  getStats: () => fetchAPI('/stats'),
};
