import { demoRequest } from './demo.js';

const BASE = import.meta.env.VITE_API_URL || '/api';

export const backend = {
  mode: 'unknown', // 'live' | 'demo'
  listeners: new Set(),
  setMode(mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this.listeners.forEach((listener) => listener(mode));
  },
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  },
};

function isNetworkError(error) {
  if (!error) return false;
  const message = String(error.message || '');
  return (
    error.name === 'AbortError' ||
    message === 'Failed to fetch' ||
    message === 'Load failed' ||
    message === 'NetworkError when attempting to fetch resource.' ||
    message === 'offline'
  );
}

async function liveRequest(path, options) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await fetch(`${BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        ...(options && options.body ? { 'Content-Type': 'application/json' } : {}),
        ...((options && options.headers) || {}),
      },
    });

    const text = await response.text();
    let data = null;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        // The proxy sends an HTML page when the backend is not running.
        throw new Error('offline');
      }
    }

    if (!response.ok) {
      const unreachable = [500, 502, 503, 504].includes(response.status) && (!data || !data.message);
      if (unreachable) {
        throw new Error('offline');
      }
      const error = new Error((data && data.message) || `Request failed (${response.status})`);
      error.validation = data && data.errors;
      throw error;
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export async function request(path, options = {}) {
  if (backend.mode === 'demo') return demoRequest(path, options);
  try {
    const data = await liveRequest(path, options);
    backend.setMode('live');
    return data;
  } catch (error) {
    if (isNetworkError(error)) {
      backend.setMode('demo');
      return demoRequest(path, options);
    }
    throw error;
  }
}

const json = (method, body) => ({ method, body: JSON.stringify(body) });

export const api = {
  stats: () => request('/dashboard/stats'),
  devices: () => request('/devices'),
  device: (id) => request(`/devices/${id}`),
  createDevice: (payload) => request('/devices', json('POST', payload)),
  updateDevice: (id, payload) => request(`/devices/${id}`, json('PUT', payload)),
  deleteDevice: (id) => request(`/devices/${id}`, { method: 'DELETE' }),
  readings: (id) => request(`/devices/${id}/readings`),
  latestReading: (id) => request(`/devices/${id}/readings/latest`),
  latestReadings: () => request('/readings/latest'),
  addReading: (id, payload) => request(`/devices/${id}/readings`, json('POST', payload)),
  predictions: () => request('/predictions'),
  prediction: (id) => request(`/predictions/${id}`),
  services: () => request('/services'),
  createService: (deviceId, payload) => request(`/devices/${deviceId}/services`, json('POST', payload)),
  updateService: (id, payload) => request(`/services/${id}`, json('PUT', payload)),
  changeServiceStatus: (id, status) => request(`/services/${id}/status`, json('PATCH', { status })),
  deleteService: (id) => request(`/services/${id}`, { method: 'DELETE' }),
};
