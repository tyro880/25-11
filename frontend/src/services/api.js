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

function uploadWithProgress(file, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();
    formData.append('pdf', file);

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && onProgress) {
        const percent = Math.round((event.loaded / event.total) * 100);
        onProgress(percent);
      }
    });

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        try {
          const response = JSON.parse(xhr.responseText);
          resolve(response);
        } catch (err) {
          reject(new Error('响应解析失败'));
        }
      } else {
        try {
          const error = JSON.parse(xhr.responseText);
          reject(new Error(error.error || `上传失败 (${xhr.status})`));
        } catch (err) {
          reject(new Error(`上传失败 (${xhr.status})`));
        }
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('网络错误'));
    });

    xhr.addEventListener('abort', () => {
      reject(new Error('上传被取消'));
    });

    xhr.open('POST', `${API_BASE}/references/parse`);
    xhr.send(formData);
  });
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

  parsePDFWithProgress: (file, onProgress) => {
    return uploadWithProgress(file, onProgress);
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
