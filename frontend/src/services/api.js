const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

/**
 * Resolves an uploaded image path (e.g. "/uploads/pet-123.jpg") to a full URL.
 */
export function getImageUrl(imagePath) {
  if (!imagePath) return '';
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return imagePath;
  }
  return `${API_BASE_URL}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
}

/**
 * Centralized fetch wrapper for Forever Home API.
 * - Attaches Authorization Bearer token from localStorage if present
 * - Handles 401 responses by clearing auth state and redirecting to /login
 * - Supports both JSON and FormData payloads
 */
export async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const isFormData = options.body instanceof FormData;

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // Handle expired or invalid tokens globally (except on login/register attempts)
  if (response.status === 401 && !endpoint.startsWith('/api/auth/')) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.dispatchEvent(new CustomEvent('fh:unauthorized'));
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || 'Session expired. Please log in again.');
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Request failed with status ${response.status}`);
  }

  return data;
}

export { API_BASE_URL };
