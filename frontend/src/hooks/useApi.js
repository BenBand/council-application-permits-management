import { useState } from 'react';

const API_BASE = '/api';

export const useApi = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchApi = async (endpoint, options = {}) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
        ...options,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Request failed');
      }

      return { data, error: null };
    } catch (err) {
      setError(err.message || 'Request failed');
      return { data: null, error: err.message };
    } finally {
      setLoading(false);
    }
  };

  const post = async (endpoint, body) => {
    return fetchApi(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  };

  const get = async (endpoint, params = {}) => {
    const query = new URLSearchParams(params).toString();
    const url = query ? `${API_BASE}${endpoint}?${query}` : `${API_BASE}${endpoint}`;
    return fetchApi(url, { method: 'GET' });
  };

  const patch = async (endpoint, body) => {
    return fetchApi(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  };

  const del = async (endpoint) => {
    return fetchApi(endpoint, { method: 'DELETE' });
  };

  return {
    loading,
    error,
    fetchApi,
    post,
    get,
    patch,
    del,
  };
};