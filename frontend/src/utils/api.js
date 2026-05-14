/**
 * Fetch wrapper to replace Axios
 */
import { auth } from '../config/firebase';

const BASE_URL = import.meta.env.VITE_API_URL || '';

async function getToken(forceRefresh = false) {
  if (!auth?.currentUser) return null;
  try {
    return await auth.currentUser.getIdToken(forceRefresh);
  } catch (err) {
    console.error("Error getting auth token", err);
    return null;
  }
}

async function fetchWithAuth(endpoint, options = {}, forceRefresh = false) {
  const token = await getToken(forceRefresh);
  
  const headers = {
    ...options.headers,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  // Auto-set Content-Type for JSON if not FormData
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 401 && !forceRefresh) {
    // Token might be expired or invalid, force a refresh and retry once
    console.warn("Received 401, forcing token refresh and retrying...");
    return fetchWithAuth(endpoint, options, true);
  }

  if (!response.ok) {
    let errorData;
    try {
      errorData = await response.json();
    } catch {
      errorData = { detail: response.statusText };
    }
    throw new Error(errorData.detail || 'API Error');
  }

  // Handle empty responses
  if (response.status === 204) return null;
  
  // Return blob if requested
  if (options.responseType === 'blob') {
    return response.blob();
  }

  return response.json();
}

export const api = {
  get: (endpoint) => fetchWithAuth(endpoint, { method: 'GET' }),
  
  post: (endpoint, data) => fetchWithAuth(endpoint, {
    method: 'POST',
    body: data instanceof FormData ? data : JSON.stringify(data),
  }),
  
  delete: (endpoint) => fetchWithAuth(endpoint, { method: 'DELETE' }),
  
  // Special method for downloading files
  download: async (endpoint, filename) => {
    try {
      const blob = await fetchWithAuth(endpoint, { method: 'GET', responseType: 'blob' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();
    } catch (err) {
      console.error("Download failed", err);
      throw err;
    }
  }
};
