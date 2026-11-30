// Sports Club Management System - API Layer
(function() {
  const API_BASE = (window.APP_CONFIG && typeof window.APP_CONFIG.API_BASE === 'string')
    ? window.APP_CONFIG.API_BASE
    : (window.location.protocol === 'file:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? (window.location.port === '5000' ? '' : 'http://127.0.0.1:5000')
      : 'https://sports-club-management-system-imee.onrender.com');
  const TOKEN_KEY = 'authToken';

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function setToken(token) {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  function clearToken() {
    localStorage.removeItem(TOKEN_KEY);
  }

  function isAuthenticated() {
    return Boolean(getToken());
  }

  function authHeaders() {
    const token = getToken();
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = 'Bearer ' + token;
    }
    return headers;
  }

  async function fetchJson(url, method = 'GET', body = null) {
    try {
      const upperMethod = String(method || 'GET').toUpperCase();
      const targetUrl = /^https?:\/\//i.test(url) ? url : (API_BASE + url);
      const opts = { method: upperMethod, headers: authHeaders() };

      if (body !== null && body !== undefined && upperMethod !== 'GET' && upperMethod !== 'HEAD') {
        opts.body = typeof body === 'string' ? body : JSON.stringify(body);
      }

      const res = await fetch(targetUrl, opts);
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      const text = await res.text();

      if (!contentType.includes('application/json') && text && !text.trim().startsWith('{') && !text.trim().startsWith('[')) {
        const unavailableMsg = (res.status === 502 || res.status === 503 || res.status === 504)
          ? `Backend service is temporarily unavailable or starting up (HTTP ${res.status}). Please try again shortly.`
          : `Unexpected non-JSON response from server (HTTP ${res.status}).`;
        return {
          error: unavailableMsg,
          status: res.status,
          success: false
        };
      }

      let data;
      try {
        data = text ? JSON.parse(text) : {};
      } catch (_) {
        return {
          error: res.ok ? 'Invalid JSON response from server' : `HTTP ${res.status}: ${res.statusText || 'Request failed'}`,
          status: res.status,
          success: false
        };
      }

      if (!res.ok && data && typeof data === 'object' && !Array.isArray(data)) {
        if (!data.error) {
          data.error = `HTTP ${res.status}: ${res.statusText || 'Request failed'}`;
        }
        if (data.success === undefined) {
          data.success = false;
        }
      }

      return data;
    } catch (e) {
      return { error: e.message || 'Network request failed', success: false };
    }
  }

  // Convenience HTTP methods
  async function get(url) {
    return fetchJson(url, 'GET');
  }

  async function post(url, data) {
    return fetchJson(url, 'POST', data);
  }

  async function put(url, data) {
    return fetchJson(url, 'PUT', data);
  }

  async function del(url, data = null) {
    return fetchJson(url, 'DELETE', data);
  }

  // Domain endpoint helpers
  async function query(sql) {
    return post('/api/query', { sql });
  }

  async function smartSql(prompt, sql = null) {
    return post('/api/smart_sql', sql ? { sql } : { prompt });
  }

  async function getSummary() {
    return get('/api/summary');
  }

  async function getTables() {
    return get('/api/tables');
  }

  async function getTable(name, params = {}) {
    const qs = new URLSearchParams();
    if (params.page !== undefined) qs.set('page', String(params.page));
    if (params.limit !== undefined) qs.set('limit', String(params.limit));
    if (params.search) qs.set('search', String(params.search));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return get(`/api/table/${encodeURIComponent(name)}${suffix}`);
  }

  async function getSchema() {
    return get('/api/schema');
  }

  async function getPredefinedQueries() {
    return get('/api/predefined_queries');
  }

  async function getSports() {
    return get('/api/sports');
  }

  async function getClubs() {
    return get('/api/clubs');
  }

  async function getPlans() {
    return get('/api/plans');
  }

  async function getFacilities() {
    return get('/api/facilities');
  }

  async function getMemberProfile() {
    return get('/api/member/profile');
  }

  async function getMemberClubs() {
    return get('/api/member/clubs');
  }

  async function getMemberPayments() {
    return get('/api/member/payments');
  }

  async function getMemberSessions() {
    return get('/api/member/sessions');
  }

  async function getMemberFixtures() {
    return get('/api/member/fixtures');
  }

  async function getAdminMembers() {
    return get('/api/admin/members');
  }

  async function updateMemberStatus(memberId, status) {
    return post('/api/admin/member/status', { member_id: memberId, status });
  }

  window.API = {
    fetchJson,
    get,
    post,
    put,
    del,
    getToken,
    setToken,
    clearToken,
    isAuthenticated,
    authHeaders,
    query,
    smartSql,
    getSummary,
    getTables,
    getTable,
    getSchema,
    getPredefinedQueries,
    getSports,
    getClubs,
    getPlans,
    getFacilities,
    getMemberProfile,
    getMemberClubs,
    getMemberPayments,
    getMemberSessions,
    getMemberFixtures,
    getAdminMembers,
    updateMemberStatus
  };
})();
