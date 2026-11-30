// Centralized API Base URL configuration for Sports Club Management System
(function(global) {
  const PRODUCTION_API_URL = 'https://sports-club-management-system-imee.onrender.com';
  const LOCAL_API_URL = 'http://127.0.0.1:5000';

  function resolveApiBase() {
    // Optional override via window.__APP_CONFIG__ or <meta name="api-base-url" content="...">
    const metaEl = typeof document !== 'undefined'
      ? document.querySelector('meta[name="api-base-url"]')
      : null;
    const metaVal = metaEl ? metaEl.getAttribute('content') : '';
    const override = (global.__APP_CONFIG__ && global.__APP_CONFIG__.API_BASE) || metaVal || '';
    if (override && override.trim()) {
      return override.trim().replace(/\/+$/, '');
    }

    const proto = global.location ? global.location.protocol : '';
    const host = global.location ? global.location.hostname : '';
    const port = global.location ? global.location.port : '';

    if (proto === 'file:' || !host) {
      return LOCAL_API_URL;
    }

    const isLocalHost = host === 'localhost' || host === '127.0.0.1' || host === '::1';
    if (isLocalHost) {
      // Same-origin when served by backend/app.py on port 5000; otherwise target local backend :5000
      return port === '5000' ? '' : `http://${host}:5000`;
    }

    return PRODUCTION_API_URL;
  }

  global.APP_CONFIG = {
    PRODUCTION_API_URL,
    LOCAL_API_URL,
    API_BASE: resolveApiBase()
  };
})(window);
