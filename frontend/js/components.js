// Sports Club Management System - Reusable UI Components
(function() {
  const paginationCallbacks = new Map();
  let paginationSeq = 0;
  let paginationListenerBound = false;
  let activeModalOnClose = null;
  let modalEscBound = false;

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/[&<>"']/g, function(m) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      }[m];
    });
  }

  function formatCurrency(value) {
    const num = Number(value);
    if (value === null || value === undefined || value === '' || Number.isNaN(num)) {
      return '₹0.00';
    }
    const sign = num < 0 ? '-' : '';
    return sign + '₹' + Math.abs(num).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  function formatDate(value) {
    if (value === null || value === undefined || value === '') return '—';
    const str = String(value).trim();
    // Parse YYYY-MM-DD safely without UTC timezone offset shifts
    const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
    let dateObj;
    if (isoDateMatch) {
      dateObj = new Date(Number(isoDateMatch[1]), Number(isoDateMatch[2]) - 1, Number(isoDateMatch[3]));
    } else {
      dateObj = new Date(str);
    }
    if (Number.isNaN(dateObj.getTime())) {
      return escapeHtml(str);
    }
    return dateObj.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }

  function getStatusClass(value) {
    const s = String(value || '').trim().toLowerCase();
    if (['active', 'paid', 'available', 'completed', 'confirmed', 'approved', 'online'].includes(s)) {
      return 'status-active';
    }
    if (['suspended', 'failed', 'cancelled', 'revoked', 'blocked', 'declined', 'error'].includes(s)) {
      return 'status-suspended';
    }
    if (['expired', 'under maintenance', 'maintenance', 'overdue', 'refunded'].includes(s)) {
      return 'status-expired';
    }
    if (['pending', 'booked', 'scheduled', 'upcoming', 'in progress', 'ongoing'].includes(s)) {
      return 'status-pending';
    }
    return 'status-inactive';
  }

  function getTagClass(value) {
    const s = String(value || '').trim().toLowerCase();
    if (['active', 'paid', 'available', 'completed', 'yes', 'confirmed'].includes(s)) {
      return 'tag-green';
    }
    if (['pending', 'booked', 'scheduled', 'league', 'upcoming', 'under maintenance'].includes(s)) {
      return 'tag-yellow';
    }
    if (['suspended', 'expired', 'failed', 'cancelled', 'inactive', 'revoked', 'no'].includes(s)) {
      return 'tag-red';
    }
    return 'tag-blue';
  }

  function formatCellValue(value, col, row) {
    if (typeof col.format === 'function') {
      return col.format(value, row);
    }
    if (typeof col.render === 'function') {
      return col.render(value, row);
    }

    if (value === null || value === undefined || value === '') {
      return '<span style="color:var(--text-muted);">—</span>';
    }

    switch (col.format) {
      case 'currency':
        return `<span style="font-family:var(--font-mono);font-weight:600;">${escapeHtml(formatCurrency(value))}</span>`;

      case 'status': {
        const cls = getStatusClass(value);
        return `<span class="badge-status ${cls}">● ${escapeHtml(value)}</span>`;
      }

      case 'date':
        return `<span style="font-family:var(--font-mono);font-size:0.8rem;white-space:nowrap;">${escapeHtml(formatDate(value))}</span>`;

      case 'tag': {
        const tagCls = getTagClass(value);
        return `<span class="tag ${tagCls}">${escapeHtml(value)}</span>`;
      }

      case 'password':
        return `<span class="tag tag-blue" title="Encrypted password hash">••••••••</span>`;

      case 'code':
        return `<code style="font-family:var(--font-mono);font-size:0.8rem;font-weight:600;color:var(--primary);">${escapeHtml(value)}</code>`;

      default:
        return escapeHtml(value);
    }
  }

  function resolveColorTokens(color) {
    const c = String(color || 'primary').trim();
    const map = {
      primary: { accent: 'var(--primary)', bg: 'var(--primary-light)' },
      blue: { accent: 'var(--primary)', bg: 'var(--primary-light)' },
      'var(--primary)': { accent: 'var(--primary)', bg: 'var(--primary-light)' },
      cyan: { accent: 'var(--cyan)', bg: 'var(--cyan-light)' },
      'var(--cyan)': { accent: 'var(--cyan)', bg: 'var(--cyan-light)' },
      emerald: { accent: 'var(--emerald)', bg: 'var(--emerald-light)' },
      green: { accent: 'var(--emerald)', bg: 'var(--emerald-light)' },
      'var(--emerald)': { accent: 'var(--emerald)', bg: 'var(--emerald-light)' },
      amber: { accent: 'var(--amber)', bg: 'var(--amber-light)' },
      yellow: { accent: 'var(--amber)', bg: 'var(--amber-light)' },
      'var(--amber)': { accent: 'var(--amber)', bg: 'var(--amber-light)' },
      rose: { accent: 'var(--rose)', bg: 'var(--rose-light)' },
      red: { accent: 'var(--rose)', bg: 'var(--rose-light)' },
      'var(--rose)': { accent: 'var(--rose)', bg: 'var(--rose-light)' },
      purple: { accent: 'var(--purple)', bg: 'var(--purple-light)' },
      'var(--purple)': { accent: 'var(--purple)', bg: 'var(--purple-light)' }
    };

    const key = c.toLowerCase();
    if (map[key]) return map[key];

    const hexMatch = /^#([0-9a-f]{6})$/i.exec(c);
    if (hexMatch) {
      const hex = hexMatch[1];
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      return { accent: c, bg: `rgba(${r}, ${g}, ${b}, 0.1)` };
    }

    return { accent: c, bg: 'var(--primary-light)' };
  }

  function renderStatsGrid(containerId, stats) {
    const container = typeof containerId === 'string'
      ? document.getElementById(containerId)
      : containerId;
    if (!container) return;

    const items = Array.isArray(stats) ? stats : [];
    const cardsHtml = items.map(stat => {
      const tokens = resolveColorTokens(stat.color);
      const iconName = stat.icon || 'activity';
      const subHtml = stat.sub ? `<div class="stat-sub">${escapeHtml(stat.sub)}</div>` : '';
      return `
        <div class="stat-card" style="--card-accent:${escapeHtml(tokens.accent)};--icon-bg:${escapeHtml(tokens.bg)};">
          <div class="stat-top">
            <span class="stat-label">${escapeHtml(stat.label)}</span>
            <div class="stat-icon">
              <i data-lucide="${escapeHtml(iconName)}" style="width:20px;height:20px;"></i>
            </div>
          </div>
          <div class="stat-value">${escapeHtml(stat.value)}</div>
          ${subHtml}
        </div>
      `;
    }).join('');

    if (container.classList.contains('stats-grid')) {
      container.innerHTML = cardsHtml;
    } else {
      container.innerHTML = `<div class="stats-grid">${cardsHtml}</div>`;
    }

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }
  }

  function bindGlobalPaginationListener() {
    if (paginationListenerBound) return;
    paginationListenerBound = true;
    document.addEventListener('click', function(e) {
      const btn = e.target.closest('.pagination button[data-pagination-id]');
      if (!btn || btn.disabled) return;
      const pid = btn.getAttribute('data-pagination-id');
      const targetPage = Number(btn.getAttribute('data-page'));
      const cb = paginationCallbacks.get(pid);
      if (typeof cb === 'function' && !Number.isNaN(targetPage)) {
        cb(targetPage);
      }
    });
  }

  function getPageNumbers(current, total) {
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages = [1];
    if (current > 3) pages.push('...');
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    if (current < total - 2) pages.push('...');
    pages.push(total);
    return pages;
  }

  function renderPagination(config = {}) {
    bindGlobalPaginationListener();

    const totalPages = Math.max(1, Number(config.totalPages) || 1);
    const currentPage = Math.min(totalPages, Math.max(1, Number(config.currentPage) || 1));
    const pid = config.id || ('pg-' + (++paginationSeq));

    if (typeof config.onPageChange === 'function') {
      if (!paginationCallbacks.has(pid) && paginationCallbacks.size >= 100) {
        const oldestKey = paginationCallbacks.keys().next().value;
        paginationCallbacks.delete(oldestKey);
      }
      paginationCallbacks.set(pid, config.onPageChange);
    }

    const pages = getPageNumbers(currentPage, totalPages);
    const pageButtonsHtml = pages.map(p => {
      if (p === '...') {
        return `<span style="padding:0 6px;color:var(--text-muted);font-weight:600;">…</span>`;
      }
      const isActive = p === currentPage;
      return `<button type="button" class="${isActive ? 'active' : ''}" data-pagination-id="${escapeHtml(pid)}" data-page="${p}" ${isActive ? 'aria-current="page"' : ''}>${p}</button>`;
    }).join('');

    return `
      <div class="pagination" data-pagination-group="${escapeHtml(pid)}">
        <button type="button" data-pagination-id="${escapeHtml(pid)}" data-page="${currentPage - 1}" ${currentPage <= 1 ? 'disabled' : ''} aria-label="Previous page">
          &lsaquo; Prev
        </button>
        ${pageButtonsHtml}
        <button type="button" data-pagination-id="${escapeHtml(pid)}" data-page="${currentPage + 1}" ${currentPage >= totalPages ? 'disabled' : ''} aria-label="Next page">
          Next &rsaquo;
        </button>
      </div>
    `;
  }

  function renderDataTable(config = {}) {
    const container = typeof config.containerId === 'string'
      ? document.getElementById(config.containerId)
      : config.containerId;

    if (!container) {
      return {
        refresh: function() {},
        getData: function() { return []; },
        setPage: function() {},
        setSearch: function() {}
      };
    }

    const instanceId = (typeof config.containerId === 'string' && config.containerId)
      ? config.containerId
      : ('tbl-' + (++paginationSeq));

    const searchable = Boolean(config.searchable);
    const sortable = config.sortable !== false;
    const paginated = config.paginated !== undefined
      ? Boolean(config.paginated)
      : Boolean(config.pageSize);
    const pageSize = Number(config.pageSize) > 0 ? Number(config.pageSize) : 10;
    const emptyMessage = config.emptyMessage || 'No records found.';
    const hasActions = Array.isArray(config.actions) && config.actions.length > 0;

    let rawData = Array.isArray(config.data) ? config.data.slice() : [];
    let columns = Array.isArray(config.columns) && config.columns.length
      ? config.columns
      : (rawData.length
        ? Object.keys(rawData[0]).map(k => ({ key: k, label: k.replace(/_/g, ' ') }))
        : []);

    const state = {
      searchQuery: '',
      sortKey: config.defaultSortKey || null,
      sortDir: config.defaultSortDir || 'asc',
      currentPage: 1
    };

    // Build structural scaffold once so toolbar search input never loses focus
    const toolbarHtml = searchable ? `
      <div class="table-toolbar">
        <div class="search-box">
          <i data-lucide="search" style="width:15px;height:15px;"></i>
          <input type="text" class="dt-search-input" placeholder="${escapeHtml(config.searchPlaceholder || 'Search records...')}" autocomplete="off">
        </div>
        <div class="dt-toolbar-right" style="display:flex;align-items:center;gap:8px;">
          ${config.toolbarExtra || ''}
        </div>
      </div>
    ` : '';

    const footerHtml = paginated ? `
      <div class="table-footer">
        <span class="dt-page-info">Showing 0 records</span>
        <div class="dt-pagination-mount"></div>
      </div>
    ` : '';

    container.innerHTML = `
      ${toolbarHtml}
      <div class="data-table-container">
        <table class="data-table">
          <thead></thead>
          <tbody></tbody>
        </table>
        ${footerHtml}
      </div>
    `;

    const searchInput = container.querySelector('.dt-search-input');
    const thead = container.querySelector('thead');
    const tbody = container.querySelector('tbody');
    const pageInfoEl = container.querySelector('.dt-page-info');
    const paginationMount = container.querySelector('.dt-pagination-mount');

    function getFilteredAndSorted() {
      let list = rawData.slice();

      // Client-side search across visible columns
      const q = state.searchQuery.trim().toLowerCase();
      if (q) {
        list = list.filter(row => {
          return columns.some(col => {
            if (col.format === 'password') return false;
            const val = row[col.key];
            if (val === null || val === undefined) return false;
            if (String(val).toLowerCase().includes(q)) return true;
            if (col.format === 'date' && formatDate(val).toLowerCase().includes(q)) return true;
            return false;
          });
        });
      }

      // Sorting
      if (state.sortKey) {
        const dir = state.sortDir === 'desc' ? -1 : 1;
        const sortCol = columns.find(c => c.key === state.sortKey);
        list.sort((a, b) => {
          const av = a[state.sortKey];
          const bv = b[state.sortKey];

          const aEmpty = av === null || av === undefined || av === '';
          const bEmpty = bv === null || bv === undefined || bv === '';
          if (aEmpty && bEmpty) return 0;
          if (aEmpty) return 1;
          if (bEmpty) return -1;

          // Numeric comparison when both values are finite numbers
          const aNum = typeof av === 'number' ? av : (sortCol && sortCol.format === 'currency' ? Number(av) : NaN);
          const bNum = typeof bv === 'number' ? bv : (sortCol && sortCol.format === 'currency' ? Number(bv) : NaN);
          if (!Number.isNaN(aNum) && !Number.isNaN(bNum)) {
            return (aNum - bNum) * dir;
          }
          if (!Number.isNaN(Number(av)) && !Number.isNaN(Number(bv)) && String(av).trim() !== '' && String(bv).trim() !== '') {
            return (Number(av) - Number(bv)) * dir;
          }

          return String(av).localeCompare(String(bv), undefined, { numeric: true, sensitivity: 'base' }) * dir;
        });
      }

      return list;
    }

    function renderHeader() {
      if (!columns.length) {
        thead.innerHTML = '';
        return;
      }

      const ths = columns.map(col => {
        const canSort = sortable && col.sortable !== false;
        const normalizedWidth = (typeof col.width === 'number' || /^\d+$/.test(String(col.width || '').trim()))
          ? (String(col.width).trim() + 'px')
          : String(col.width || '');
        const widthStyle = col.width ? `width:${escapeHtml(normalizedWidth)};` : '';
        const alignStyle = col.align ? `text-align:${escapeHtml(col.align)};` : '';
        const styleAttr = (widthStyle || alignStyle) ? ` style="${widthStyle}${alignStyle}"` : '';

        let indicator = '';
        if (canSort) {
          if (state.sortKey === col.key) {
            indicator = state.sortDir === 'asc'
              ? ' <span style="color:var(--primary);font-size:0.75rem;">▲</span>'
              : ' <span style="color:var(--primary);font-size:0.75rem;">▼</span>';
          } else {
            indicator = ' <span style="opacity:0.4;font-size:0.72rem;">⇅</span>';
          }
        }

        const sortAttr = canSort ? ` data-sort="${escapeHtml(col.key)}"` : '';
        return `<th${sortAttr}${styleAttr}>${escapeHtml(col.label || col.key)}${indicator}</th>`;
      }).join('');

      const actionTh = hasActions ? '<th style="text-align:right;">Actions</th>' : '';
      thead.innerHTML = `<tr>${ths}${actionTh}</tr>`;
    }

    let currentSlice = [];

    function renderBodyAndFooter() {
      const processed = getFilteredAndSorted();
      const total = processed.length;
      const totalPages = paginated ? Math.max(1, Math.ceil(total / pageSize)) : 1;

      if (state.currentPage > totalPages) {
        state.currentPage = totalPages;
      }
      if (state.currentPage < 1) {
        state.currentPage = 1;
      }

      const startIdx = paginated ? (state.currentPage - 1) * pageSize : 0;
      const endIdx = paginated ? Math.min(startIdx + pageSize, total) : total;
      currentSlice = processed.slice(startIdx, endIdx);

      const colCount = Math.max(1, columns.length + (hasActions ? 1 : 0));

      if (!currentSlice.length) {
        tbody.innerHTML = `
          <tr>
            <td colspan="${colCount}" style="text-align:center;padding:2.5rem 1rem;color:var(--text-muted);">
              ${escapeHtml(emptyMessage)}
            </td>
          </tr>
        `;
      } else {
        const clickableStyle = typeof config.onRowClick === 'function' ? ' style="cursor:pointer;"' : '';
        tbody.innerHTML = currentSlice.map((row, sliceIdx) => {
          const tds = columns.map(col => {
            const alignStyle = col.align ? ` style="text-align:${escapeHtml(col.align)};"` : '';
            return `<td${alignStyle}>${formatCellValue(row[col.key], col, row)}</td>`;
          }).join('');

          let actionsTd = '';
          if (hasActions) {
            const btnsHtml = config.actions.map((act, actIdx) => {
              if (typeof act.visible === 'function' && !act.visible(row)) {
                return '';
              }
              const lbl = typeof act.label === 'function' ? act.label(row) : act.label;
              const iconName = typeof act.icon === 'function' ? act.icon(row) : act.icon;
              const cls = typeof act.class === 'function' ? act.class(row) : (act.class || 'btn-secondary');
              const clsTokens = String(cls || 'btn-secondary').trim().split(/\s+/).filter(Boolean);
              if (!clsTokens.includes('btn')) clsTokens.unshift('btn');
              if (!clsTokens.includes('btn-sm') && !clsTokens.includes('btn-lg')) clsTokens.splice(1, 0, 'btn-sm');
              const btnClass = clsTokens.join(' ');
              const isDisabled = typeof act.disabled === 'function' ? act.disabled(row) : Boolean(act.disabled);
              const iconHtml = iconName ? `<i data-lucide="${escapeHtml(iconName)}" style="width:14px;height:14px;"></i>` : '';
              return `<button type="button" class="${escapeHtml(btnClass)}" data-row-idx="${sliceIdx}" data-act-idx="${actIdx}" ${isDisabled ? 'disabled' : ''}>${iconHtml}${lbl ? `<span>${escapeHtml(lbl)}</span>` : ''}</button>`;
            }).join('');
            actionsTd = `<td class="table-actions" style="text-align:right;white-space:nowrap;"><div style="display:inline-flex;align-items:center;gap:6px;">${btnsHtml}</div></td>`;
          }

          return `<tr data-row-idx="${sliceIdx}"${clickableStyle}>${tds}${actionsTd}</tr>`;
        }).join('');
      }

      if (paginated && pageInfoEl && paginationMount) {
        const from = total === 0 ? 0 : startIdx + 1;
        pageInfoEl.textContent = `Showing ${from}–${endIdx} of ${total} entries (Page ${state.currentPage} of ${totalPages})`;
        paginationMount.innerHTML = renderPagination({
          id: instanceId + '-pg',
          currentPage: state.currentPage,
          totalPages: totalPages,
          onPageChange: function(newPage) {
            state.currentPage = newPage;
            renderBodyAndFooter();
          }
        });
      }

      if (window.lucide && typeof window.lucide.createIcons === 'function') {
        window.lucide.createIcons();
      }
    }

    // Event bindings
    if (searchInput) {
      searchInput.addEventListener('input', function(e) {
        state.searchQuery = e.target.value || '';
        state.currentPage = 1;
        renderBodyAndFooter();
      });
    }

    if (sortable) {
      thead.addEventListener('click', function(e) {
        const th = e.target.closest('th[data-sort]');
        if (!th) return;
        const key = th.getAttribute('data-sort');
        if (!key) return;
        if (state.sortKey === key) {
          state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
        } else {
          state.sortKey = key;
          state.sortDir = 'asc';
        }
        state.currentPage = 1;
        renderHeader();
        renderBodyAndFooter();
      });
    }

    tbody.addEventListener('click', function(e) {
      const actionBtn = e.target.closest('button[data-act-idx]');
      if (actionBtn) {
        e.stopPropagation();
        const rowIdx = Number(actionBtn.getAttribute('data-row-idx'));
        const actIdx = Number(actionBtn.getAttribute('data-act-idx'));
        const row = currentSlice[rowIdx];
        const act = config.actions[actIdx];
        if (row && act && typeof act.onClick === 'function') {
          act.onClick(row, rowIdx, e);
        }
        return;
      }

      if (typeof config.onRowClick === 'function') {
        if (e.target.closest('button, a, input, select, .table-actions')) return;
        const tr = e.target.closest('tr[data-row-idx]');
        if (!tr) return;
        const rowIdx = Number(tr.getAttribute('data-row-idx'));
        const row = currentSlice[rowIdx];
        if (row) {
          config.onRowClick(row, rowIdx, e);
        }
      }
    });

    // Initial render
    renderHeader();
    renderBodyAndFooter();

    return {
      refresh: function(newData, newColumns) {
        rawData = Array.isArray(newData) ? newData.slice() : [];
        if (Array.isArray(newColumns) && newColumns.length) {
          columns = newColumns.slice();
          renderHeader();
        } else if ((!config.columns || !config.columns.length) && rawData.length) {
          columns = Object.keys(rawData[0]).map(k => ({ key: k, label: k.replace(/_/g, ' ') }));
          renderHeader();
        }
        renderBodyAndFooter();
      },
      getData: function() {
        return getFilteredAndSorted();
      },
      setPage: function(page) {
        state.currentPage = Number(page) || 1;
        renderBodyAndFooter();
      },
      setSearch: function(query) {
        state.searchQuery = String(query || '');
        if (searchInput) searchInput.value = state.searchQuery;
        state.currentPage = 1;
        renderBodyAndFooter();
      }
    };
  }

  function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container') || document.querySelector('.toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const normalizedType = type === 'danger' ? 'error' : (['success', 'error', 'warning', 'info'].includes(type) ? type : 'info');
    const iconMap = {
      success: 'check-circle-2',
      error: 'alert-circle',
      warning: 'alert-triangle',
      info: 'info'
    };

    const toast = document.createElement('div');
    toast.className = `toast ${normalizedType}`;
    toast.setAttribute('role', 'status');
    toast.innerHTML = `
      <i data-lucide="${iconMap[normalizedType]}" style="width:18px;height:18px;flex-shrink:0;"></i>
      <span style="flex:1;">${escapeHtml(message)}</span>
      <button type="button" aria-label="Dismiss" style="background:none;border:none;color:inherit;cursor:pointer;opacity:0.7;padding:2px;display:inline-flex;align-items:center;">
        <i data-lucide="x" style="width:14px;height:14px;"></i>
      </button>
    `;

    const dismiss = () => {
      if (!toast.parentNode) return;
      toast.style.transition = 'opacity 0.2s ease, transform 0.2s ease';
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(16px)';
      setTimeout(() => {
        if (toast.parentNode) toast.remove();
      }, 200);
    };

    toast.querySelector('button').addEventListener('click', dismiss);
    container.appendChild(toast);

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }

    setTimeout(dismiss, 4000);
    return toast;
  }

  function hideModal() {
    const dynamicModal = document.getElementById('app-modal-overlay');
    const cb = activeModalOnClose;
    activeModalOnClose = null;

    if (dynamicModal) {
      dynamicModal.classList.remove('active');
      dynamicModal.remove();
    }

    document.querySelectorAll('.modal-overlay.active').forEach(el => {
      el.classList.remove('active');
    });

    if (typeof cb === 'function') {
      try {
        cb();
      } catch (err) {
        console.error('Modal onClose error:', err);
      }
    }
  }

  function showModal(config = {}) {
    // Close any previously open dynamic modal without triggering double errors
    const existing = document.getElementById('app-modal-overlay');
    if (existing) {
      existing.remove();
    }
    activeModalOnClose = typeof config.onClose === 'function' ? config.onClose : null;

    const overlay = document.createElement('div');
    overlay.id = 'app-modal-overlay';
    overlay.className = 'modal-overlay active';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    const actions = Array.isArray(config.actions) ? config.actions : [];
    const actionsHtml = actions.length
      ? `<div class="modal-footer">${actions.map((act, idx) => {
          const rawCls = String(act.class || 'btn-secondary').trim();
          const clsTokens = rawCls.split(/\s+/).filter(Boolean);
          if (!clsTokens.includes('btn')) clsTokens.unshift('btn');
          const cls = clsTokens.join(' ');
          return `<button type="button" class="${escapeHtml(cls)}" data-modal-act="${idx}">${escapeHtml(act.label || 'OK')}</button>`;
        }).join('')}</div>`
      : '';

    const cardWidthStyle = config.maxWidth ? ` style="max-width:${escapeHtml(String(config.maxWidth))};"` : '';

    overlay.innerHTML = `
      <div class="modal-card"${cardWidthStyle}>
        <div class="modal-header">
          <h3 class="modal-title">${escapeHtml(config.title || '')}</h3>
          <button type="button" class="modal-close" aria-label="Close modal">
            <i data-lucide="x" style="width:18px;height:18px;"></i>
          </button>
        </div>
        <div class="modal-body">${config.body || ''}</div>
        ${actionsHtml}
      </div>
    `;

    overlay.querySelector('.modal-close').addEventListener('click', function() {
      hideModal();
    });

    if (config.closeOnBackdrop !== false) {
      overlay.addEventListener('click', function(e) {
        if (e.target === overlay) {
          hideModal();
        }
      });
    }

    actions.forEach((act, idx) => {
      const btn = overlay.querySelector(`button[data-modal-act="${idx}"]`);
      if (!btn) return;
      btn.addEventListener('click', function(e) {
        if (typeof act.onClick === 'function') {
          const res = act.onClick(overlay, e);
          if (act.closeOnClick === true && res !== false) {
            hideModal();
          }
        } else {
          hideModal();
        }
      });
    });

    if (!modalEscBound) {
      modalEscBound = true;
      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && document.getElementById('app-modal-overlay')) {
          hideModal();
        }
      });
    }

    document.body.appendChild(overlay);

    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      window.lucide.createIcons();
    }

    return overlay;
  }

  function csvEscape(val) {
    if (val === null || val === undefined) return '""';
    const str = String(val);
    return '"' + str.replace(/"/g, '""') + '"';
  }

  function downloadCSV(filename, columns, rows) {
    const cols = Array.isArray(columns) ? columns : [];
    const dataRows = Array.isArray(rows) ? rows : [];

    const headerLine = cols.map(c => {
      const label = typeof c === 'string' ? c : (c.label || c.key || '');
      return csvEscape(label);
    }).join(',');

    const bodyLines = dataRows.map(row => {
      return cols.map(c => {
        const key = typeof c === 'string' ? c : c.key;
        return csvEscape(row ? row[key] : '');
      }).join(',');
    });

    const csvContent = [headerLine, ...bodyLines].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    const safeFilename = filename
      ? (/\.[a-z0-9]+$/i.test(filename) ? filename : `${filename}.csv`)
      : 'export.csv';
    link.download = safeFilename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  window.Components = {
    renderDataTable,
    renderStatsGrid,
    showToast,
    showModal,
    hideModal,
    escapeHtml,
    downloadCSV,
    renderPagination,
    formatCurrency,
    formatDate
  };
})();
