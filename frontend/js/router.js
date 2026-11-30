// Sports Club Management System - Client-Side Page Router
(function() {
  const SECTIONS = ['MAIN', 'MANAGEMENT', 'COMPETITIONS', 'TOOLS'];

  const PAGES = [
    // MAIN
    {
      id: 'dashboard',
      title: 'Dashboard',
      description: 'Club performance metrics, revenue overview, and upcoming activity.',
      icon: 'layout-dashboard',
      section: 'MAIN',
      loader: 'loadDashboard'
    },
    {
      id: 'members',
      title: 'Members',
      description: 'Athlete directory, membership profiles, and portal access management.',
      icon: 'users',
      section: 'MAIN',
      loader: 'loadMembers'
    },
    {
      id: 'sports',
      title: 'Sports & Clubs',
      description: 'Sports disciplines, active club franchises, and athlete enrollments.',
      icon: 'trophy',
      section: 'MAIN',
      loader: 'loadSports'
    },
    {
      id: 'coaches',
      title: 'Coaches',
      description: 'Certified head coaches, club assignments, and mentored athletes.',
      icon: 'user-check',
      section: 'MAIN',
      loader: 'loadCoaches'
    },
    {
      id: 'facilities',
      title: 'Facilities',
      description: 'Sports venues, stadium capacities, availability, and utilization.',
      icon: 'building-2',
      section: 'MAIN',
      loader: 'loadFacilities'
    },

    // MANAGEMENT
    {
      id: 'memberships',
      title: 'Memberships',
      description: 'Subscription tiers, plan durations, and member subscription status.',
      icon: 'credit-card',
      section: 'MANAGEMENT',
      loader: 'loadMemberships'
    },
    {
      id: 'payments',
      title: 'Payments',
      description: 'Payment ledger, transaction references, and plan renewals.',
      icon: 'indian-rupee',
      section: 'MANAGEMENT',
      loader: 'loadPayments'
    },
    {
      id: 'attendance',
      title: 'Attendance',
      description: 'Training session participation, capacity tracking, and check-ins.',
      icon: 'clipboard-check',
      section: 'MANAGEMENT',
      loader: 'loadAttendance'
    },
    {
      id: 'sessions',
      title: 'Training Sessions',
      description: 'Scheduled practice time slots, coaches, and allocated venues.',
      icon: 'calendar-clock',
      section: 'MANAGEMENT',
      loader: 'loadSessions'
    },

    // COMPETITIONS
    {
      id: 'teams',
      title: 'Teams',
      description: 'Competitive squads, club affiliations, and coaching assignments.',
      icon: 'users-round',
      section: 'COMPETITIONS',
      loader: 'loadTeams'
    },
    {
      id: 'tournaments',
      title: 'Tournaments',
      description: 'Knockout, round-robin, and league competitions across sports.',
      icon: 'award',
      section: 'COMPETITIONS',
      loader: 'loadTournaments'
    },
    {
      id: 'fixtures',
      title: 'Fixtures',
      description: 'Scheduled tournament matches, competing teams, and venues.',
      icon: 'swords',
      section: 'COMPETITIONS',
      loader: 'loadFixtures'
    },

    // TOOLS
    {
      id: 'studio',
      title: 'SQL Studio',
      description: 'Smart NL-to-SQL engine, predefined analytics, and direct SQL editor.',
      icon: 'database',
      section: 'TOOLS',
      loader: 'loadStudio'
    },
    {
      id: 'reports',
      title: 'Reports',
      description: 'Relational analytics, 3NF database views, and exportable reports.',
      icon: 'bar-chart-3',
      section: 'TOOLS',
      loader: 'loadReports'
    }
  ];

  const PAGE_MAP = Object.create(null);
  PAGES.forEach(p => {
    PAGE_MAP[p.id] = p;
  });

  let currentPage = 'dashboard';
  let initialized = false;
  const initializedPages = new Set();

  function normalizePageId(rawId) {
    if (!rawId) return null;
    const cleaned = String(rawId)
      .trim()
      .replace(/^#/, '')
      .replace(/^\/+/, '')
      .replace(/^page-/, '');
    return PAGE_MAP[cleaned] ? cleaned : null;
  }

  function getPageIdFromHash() {
    return normalizePageId(window.location.hash);
  }

  function resolveLinkPageId(linkEl) {
    if (!linkEl) return null;
    const candidates = [
      linkEl.dataset ? linkEl.dataset.page : null,
      linkEl.dataset ? linkEl.dataset.route : null,
      linkEl.getAttribute('href'),
      linkEl.id && linkEl.id.startsWith('nav-') ? linkEl.id.slice(4) : null
    ];
    for (let i = 0; i < candidates.length; i++) {
      const resolved = normalizePageId(candidates[i]);
      if (resolved) return resolved;
    }
    return null;
  }

  function closeMobileSidebar() {
    const sidebar = document.querySelector('.sidebar');
    const overlay = document.querySelector('.sidebar-overlay');
    if (sidebar) {
      sidebar.classList.remove('open');
    }
    if (overlay) {
      overlay.classList.remove('active');
      if (overlay.style.display === 'block') {
        overlay.style.display = '';
      }
    }
  }

  function updateSidebarActive(pageId) {
    document.querySelectorAll('.sidebar-link').forEach(link => {
      const linkPage = resolveLinkPageId(link);
      if (linkPage === pageId) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }
    });
  }

  function updatePageHeader(page) {
    const titleEl =
      document.getElementById('page-title') ||
      document.querySelector('.main-area > .page-header .page-title');
    const descEl =
      document.getElementById('page-desc') ||
      document.querySelector('.main-area > .page-header .page-desc');

    if (titleEl) titleEl.textContent = page.title;
    if (descEl) descEl.textContent = page.description;
  }

  async function invokePageLoader(page) {
    const pageModule = window.Pages && window.Pages[page.id];
    try {
      if (pageModule) {
        if (typeof pageModule.init === 'function' && !initializedPages.has(page.id)) {
          initializedPages.add(page.id);
          const initRes = pageModule.init();
          if (initRes && typeof initRes.then === 'function') {
            await initRes;
          }
        }
        if (typeof pageModule.load === 'function') {
          await pageModule.load();
        }
      } else if (page.loader && typeof window[page.loader] === 'function') {
        await window[page.loader]();
      }
    } catch (err) {
      console.error(`Router failed to load page "${page.id}":`, err);
      if (window.Components && typeof window.Components.showToast === 'function') {
        window.Components.showToast(`Failed to load ${page.title}: ${err.message || err}`, 'error');
      }
    }
  }

  function navigateTo(pageId, options = {}) {
    const resolvedId = normalizePageId(pageId) || 'dashboard';
    const page = PAGE_MAP[resolvedId];

    // Hide all page containers
    document.querySelectorAll('.page-container').forEach(container => {
      container.classList.remove('active');
    });

    // Show target page container
    const targetContainer = document.getElementById('page-' + resolvedId);
    if (targetContainer) {
      targetContainer.classList.add('active');
    }

    currentPage = resolvedId;

    // Update sidebar active state and close mobile sidebar
    updateSidebarActive(resolvedId);
    closeMobileSidebar();

    // Update header and document title
    updatePageHeader(page);
    document.title = `${page.title} — Sports Club Management System`;

    // Sync URL hash
    if (options.updateHash !== false) {
      const targetHash = '#' + resolvedId;
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
    }

    // Call page module lifecycle
    invokePageLoader(page);

    // Refresh Lucide icons
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }

    // Scroll content to top on navigation
    window.scrollTo(0, 0);

    return resolvedId;
  }

  function getCurrentPage() {
    return currentPage;
  }

  function getPageConfig(pageId) {
    const id = normalizePageId(pageId);
    return id ? PAGE_MAP[id] : null;
  }

  function renderSidebar(container) {
    const target = typeof container === 'string'
      ? document.querySelector(container)
      : (container || document.getElementById('sidebar-nav'));
    if (!target) return;

    const escape = (window.Components && window.Components.escapeHtml)
      ? window.Components.escapeHtml
      : (s => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m])));

    const html = SECTIONS.map(section => {
      const sectionPages = PAGES.filter(p => p.section === section);
      if (!sectionPages.length) return '';
      const linksHtml = sectionPages.map(p => `
        <button type="button" class="sidebar-link${p.id === currentPage ? ' active' : ''}" data-page="${p.id}" id="nav-${p.id}">
          <i data-lucide="${p.icon}"></i>
          <span>${escape(p.title)}</span>
        </button>
      `).join('');
      return `<div class="sidebar-section-label">${escape(section)}</div>${linksHtml}`;
    }).join('');

    target.innerHTML = html;

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function handleSidebarClick(e) {
    const link = e.target.closest('.sidebar-link');
    if (!link) return;
    const targetId = resolveLinkPageId(link);
    if (!targetId) return;
    e.preventDefault();
    navigateTo(targetId);
  }

  function handleHashChange() {
    const rawHash = window.location.hash;
    const hashId = getPageIdFromHash() || (!rawHash || rawHash === '#' ? 'dashboard' : null);
    if (hashId && hashId !== currentPage) {
      navigateTo(hashId, { updateHash: false });
    }
  }

  function init(options = {}) {
    // Optionally render sidebar links if #sidebar-nav exists and is empty
    const navContainer = document.getElementById('sidebar-nav');
    if (navContainer && !navContainer.querySelector('.sidebar-link')) {
      renderSidebar(navContainer);
    }

    if (!initialized) {
      initialized = true;

      // Delegated click handler on document (supports static, dynamic, or re-rendered sidebars)
      document.addEventListener('click', function(e) {
        if (e.target.closest('.sidebar .sidebar-link')) {
          handleSidebarClick(e);
        }
      });

      window.addEventListener('hashchange', handleHashChange);
    }

    // Determine initial page from URL hash (fallback to dashboard)
    const initialPage = getPageIdFromHash() || 'dashboard';
    currentPage = initialPage;
    updateSidebarActive(initialPage);

    if (options.autoNavigate !== false) {
      navigateTo(initialPage, { updateHash: Boolean(window.location.hash) });
    }

    return initialPage;
  }

  window.Router = {
    PAGES,
    SECTIONS,
    navigateTo,
    getCurrentPage,
    getPageConfig,
    renderSidebar,
    closeMobileSidebar,
    init
  };
})();
