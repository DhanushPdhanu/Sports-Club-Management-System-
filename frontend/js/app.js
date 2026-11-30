// Sports Club Management System - Application Bootstrap
(function() {
  const SERVER_CHECK_INTERVAL_MS = 15000;
  const DESKTOP_BREAKPOINT = 1024;

  let serverCheckTimer = null;
  let currentUser = null;

  function refreshIcons() {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function escapeStr(str) {
    if (window.Components && typeof window.Components.escapeHtml === 'function') {
      return window.Components.escapeHtml(str);
    }
    return String(str || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(el => {
      el.classList.remove('active');
    });

    const bareAppLayout = document.querySelector('.app-layout');
    if (bareAppLayout && !bareAppLayout.classList.contains('screen') && !bareAppLayout.closest('.screen')) {
      bareAppLayout.style.display = screenId === 'app' ? '' : 'none';
    }

    let target = document.getElementById('screen-' + screenId);

    // Fallback when app layout is identified via .app-layout or role-specific screens
    if (!target && screenId === 'app' && bareAppLayout) {
      target = bareAppLayout.closest('.screen') || bareAppLayout;
    }

    if (target) {
      target.classList.add('active');
      if (target.style.display === 'none') {
        target.style.display = '';
      }
    }

    refreshIcons();
  }

  function updateServerStatusBadges(isOnline, summaryData = null) {
    const badges = document.querySelectorAll('#server-status-pill, #server-status, #server-status-badge, .server-status-badge');
    if (!badges.length) return;

    badges.forEach(el => {
      if (isOnline) {
        const tableCount = summaryData && summaryData.counts
          ? Object.keys(summaryData.counts).length
          : 12;
        el.innerHTML = `<span style="color:var(--emerald);">●</span> Backend Online (${tableCount} Tables)`;
        el.style.borderColor = 'var(--status-active-border)';
        el.style.background = 'var(--status-active-bg)';
        el.style.color = 'var(--status-active-text)';
      } else {
        el.innerHTML = '<span style="color:var(--rose);">●</span> Backend Offline — Run: <code>python backend/app.py</code>';
        el.style.borderColor = 'var(--status-suspended-border)';
        el.style.background = 'var(--status-suspended-bg)';
        el.style.color = 'var(--status-suspended-text)';
      }
    });
  }

  async function checkServerConnection() {
    try {
      const data = await window.API.get('/api/summary');
      const ok = Boolean(data && !data.error && (data.counts || data.total_members !== undefined));
      updateServerStatusBadges(ok, ok ? data : null);
      if (ok && window.App && (!window.App.plans.length || !window.App.clubs.length)) {
        loadRegistrationOptions();
      }
      return ok;
    } catch (_) {
      updateServerStatusBadges(false, null);
      return false;
    }
  }

  function closeMobileSidebar() {
    if (window.Router && typeof window.Router.closeMobileSidebar === 'function') {
      window.Router.closeMobileSidebar();
      return;
    }
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    if (sidebar) sidebar.classList.remove('open');
    if (overlay) {
      overlay.classList.remove('active');
      if (overlay.style.display === 'block') overlay.style.display = '';
    }
  }

  function toggleMobileSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    if (!sidebar) return;

    const willOpen = !sidebar.classList.contains('open');
    sidebar.classList.toggle('open', willOpen);
    if (overlay) {
      overlay.classList.toggle('active', willOpen);
      if (willOpen && overlay.style.display === 'none') {
        overlay.style.display = '';
      }
    }
  }

  function setupMobileSidebar() {
    const toggleBtns = document.querySelectorAll('.sidebar-toggle, #sidebar-toggle, [data-sidebar-toggle]');
    toggleBtns.forEach(btn => {
      btn.addEventListener('click', function(e) {
        e.preventDefault();
        toggleMobileSidebar();
      });
    });

    const overlay = document.querySelector('.sidebar-overlay');
    if (overlay) {
      overlay.addEventListener('click', closeMobileSidebar);
    }

    window.addEventListener('resize', function() {
      if (window.innerWidth > DESKTOP_BREAKPOINT) {
        closeMobileSidebar();
      }
    });
  }

  async function loadRegistrationOptions() {
    try {
      const [plans, clubs] = await Promise.all([
        window.API.get('/api/plans'),
        window.API.get('/api/clubs')
      ]);

      if (Array.isArray(plans)) {
        window.App.plans = plans;
        const planSel = document.getElementById('reg-plan');
        if (planSel) {
          planSel.innerHTML = '<option value="">Choose plan (or subscribe at checkout)</option>' +
            plans.map(p => {
              const fee = Number(p.fee_amount || 0).toLocaleString('en-IN');
              return `<option value="${escapeStr(p.plan_id)}">${escapeStr(p.plan_name)} (₹${fee} / ${escapeStr(p.duration_months)} mo)</option>`;
            }).join('');
        }
      }

      if (Array.isArray(clubs)) {
        window.App.clubs = clubs;
        const clubSel = document.getElementById('reg-club');
        if (clubSel) {
          clubSel.innerHTML = '<option value="">Choose club (or join later)</option>' +
            clubs.map(c => `<option value="${escapeStr(c.club_id)}">${escapeStr(c.club_name)} (${escapeStr(c.sport_name)})</option>`).join('');
        }
      }
    } catch (err) {
      console.error('Failed to load registration options:', err);
    }
  }

  function applyUserProfileToShell(user) {
    if (!user) return;
    const name = user.name || (user.role === 'admin' ? 'Administrator' : 'Member');
    const roleLabel = user.role === 'admin' ? 'Administrator' : 'Member Athlete';
    const initial = name.charAt(0).toUpperCase() || 'U';

    const avatarEl = document.getElementById('sidebar-avatar') || document.querySelector('.sidebar-avatar');
    const nameEl = document.getElementById('sidebar-user-name') || document.querySelector('.sidebar-user-name');
    const roleEl = document.getElementById('sidebar-user-role') || document.querySelector('.sidebar-user-role');

    if (avatarEl) avatarEl.textContent = initial;
    if (nameEl) nameEl.textContent = name;
    if (roleEl) roleEl.textContent = roleLabel;

    document.body.dataset.userRole = user.role || '';

    // Respect optional data-roles filtering on sidebar items
    document.querySelectorAll('.sidebar-link[data-roles]').forEach(link => {
      const allowed = String(link.dataset.roles || '').split(',').map(r => r.trim().toLowerCase()).filter(Boolean);
      if (allowed.length && !allowed.includes(String(user.role || '').toLowerCase())) {
        link.style.display = 'none';
      } else {
        link.style.display = '';
      }
    });
  }

  function enterApp(user, initialPage = null) {
    currentUser = user;
    applyUserProfileToShell(user);

    // Activate unified app layout (or legacy role screen if #screen-app doesn't exist)
    if (document.getElementById('screen-app') || document.querySelector('.app-layout')) {
      showScreen('app');
    } else if (user.role === 'admin' && document.getElementById('screen-admin')) {
      showScreen('admin');
    } else if (document.getElementById('screen-member')) {
      showScreen('member');
    }

    if (window.Router && typeof window.Router.navigateTo === 'function') {
      const hashPage = window.location.hash ? window.location.hash.replace(/^#/, '') : '';
      const targetPage = initialPage || hashPage || 'dashboard';
      window.Router.navigateTo(targetPage);
    }
  }

  async function checkAndRouteAuth() {
    const token = window.API.getToken();
    if (!token) {
      currentUser = null;
      showScreen('login');
      return false;
    }

    try {
      const check = await window.API.post('/api/auth/check');
      if (check && check.authenticated) {
        const user = {
          authenticated: true,
          role: check.role,
          name: check.name,
          member_id: check.member_id || null
        };
        if (user.role === 'admin' || user.role === 'member') {
          enterApp(user);
          return true;
        }
      }

      // Invalid or revoked session
      window.API.clearToken();
      currentUser = null;
      if (check && check.error && window.Components && typeof window.Components.showToast === 'function') {
        window.Components.showToast(check.error, 'error');
      }
      showScreen('login');
      return false;
    } catch (_) {
      showScreen('login');
      return false;
    }
  }

  function getCurrentUser() {
    return currentUser;
  }

  async function init() {
    refreshIcons();
    setupMobileSidebar();

    // Server connection health check + 15s polling
    checkServerConnection();
    if (serverCheckTimer) clearInterval(serverCheckTimer);
    serverCheckTimer = setInterval(checkServerConnection, SERVER_CHECK_INTERVAL_MS);

    // Preload plans & clubs for registration and checkout
    loadRegistrationOptions();

    // Initialize router handlers before checking auth so hash & sidebar clicks are ready
    if (window.Router && typeof window.Router.init === 'function') {
      window.Router.init({ autoNavigate: false });
    }

    // Check auth token and route accordingly
    await checkAndRouteAuth();
  }

  window.App = {
    plans: [],
    clubs: [],
    init,
    showScreen,
    enterApp,
    checkAuth: checkAndRouteAuth,
    checkServerConnection,
    loadRegistrationOptions,
    toggleMobileSidebar,
    closeMobileSidebar,
    getCurrentUser
  };

  window.addEventListener('DOMContentLoaded', init);
})();
