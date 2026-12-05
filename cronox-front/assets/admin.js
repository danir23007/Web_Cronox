(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const requestsBody = $('#requestsBody');
  const messageBox = $('#messageBox');
  const filterStatus = $('#filterStatus');
  const requestSearch = $('#requestSearch');
  const requestDateFrom = $('#requestDateFrom');
  const requestDateTo = $('#requestDateTo');
  const requestAttemptsMin = $('#requestAttemptsMin');
  const requestAttemptsMax = $('#requestAttemptsMax');
  const requestSocialNetwork = $('#requestSocialNetwork');
  const requestUserCircle = $('#requestUserCircle');
  const requestSortBy = $('#requestSortBy');
  const requestSortDir = $('#requestSortDir');
  const requestFiltersReset = $('#requestFiltersReset');
  const requestsPageInfo = $('#requestsPageInfo');
  const requestsPrev = $('#requestsPrev');
  const requestsNext = $('#requestsNext');
  const requestsPageSize = $('#requestsPageSize');
  const requestsBody23 = $('#requestsBody23');
  const messageBox23 = $('#messageBox23');
  const filterStatus23 = $('#filterStatus23');
  const requestSearch23 = $('#requestSearch23');
  const requestDateFrom23 = $('#requestDateFrom23');
  const requestDateTo23 = $('#requestDateTo23');
  const requestAttemptsMin23 = $('#requestAttemptsMin23');
  const requestAttemptsMax23 = $('#requestAttemptsMax23');
  const requestSocialNetwork23 = $('#requestSocialNetwork23');
  const requestUserCircle23 = $('#requestUserCircle23');
  const requestSortBy23 = $('#requestSortBy23');
  const requestSortDir23 = $('#requestSortDir23');
  const requestFiltersReset23 = $('#requestFiltersReset23');
  const requestsPageInfo23 = $('#requestsPageInfo23');
  const requestsPrev23 = $('#requestsPrev23');
  const requestsNext23 = $('#requestsNext23');
  const requestsPageSize23 = $('#requestsPageSize23');
  const navButtons = document.querySelectorAll('[data-nav-target]');
  const requestsBadge23 = $('#requestsBadge23');
  const requestsBadge34 = $('#requestsBadge34');
  const userDetailSection = $('#section-user');
  const userDetailBackBtn = $('#userDetailBack');
  const userDetailMessage = $('#userDetailMessage');
  const userAvatar = $('#userAvatar');
  const userName = $('#userName');
  const userEmail = $('#userEmail');
  const userBadges = $('#userBadges');
  const userOrdersCount = $('#userOrdersCount');
  const userTotalSpent = $('#userTotalSpent');
  const userRequestsCount = $('#userRequestsCount');
  const userLastActivity = $('#userLastActivity');
  const userLastActivityFull = $('#userLastActivityFull');
  const userDetailTabs = document.querySelectorAll('#userDetailTabs button');
  const userTabRequests = $('#userTabRequests');
  const userTabOrders = $('#userTabOrders');
  const userTabCodes = $('#userTabCodes');
  const userTabHistory = $('#userTabHistory');
  const userTabNotes = $('#userTabNotes');
  const userRequestsBody = $('#userRequestsBody');
  const userOrdersBody = $('#userOrdersBody');
  const userCodesBody = $('#userCodesBody');
  const userHistoryBody = $('#userHistoryBody');
  const userNotesList = $('#userNotesList');
  const userNoteInput = $('#userNoteInput');
  const userNoteSubmit = $('#userNoteSubmit');
  const userNotesMessage = $('#userNotesMessage');
  const activityBody = $('#activityBody');
  const activityMessage = $('#activityMessage');
  const activitySearch = $('#activitySearch');
  const activityActionType = $('#activityActionType');
  const activityTargetType = $('#activityTargetType');
  const activityDateFrom = $('#activityDateFrom');
  const activityDateTo = $('#activityDateTo');
  const activityFiltersReset = $('#activityFiltersReset');
  const activityPageInfo = $('#activityPageInfo');
  const activityPrev = $('#activityPrev');
  const activityNext = $('#activityNext');
  const usersBody = $('#usersBody');
  const usersMessage = $('#usersMessage');
  const usersPageInfo = $('#usersPageInfo');
  const usersPrev = $('#usersPrev');
  const usersNext = $('#usersNext');
  const usersSearch = $('#usersSearch');
  const usersRole = $('#usersRole');
  const usersAccountState = $('#usersAccountState');
  const usersCircle = $('#usersCircle');
  const usersSort = $('#usersSort');
  const usersOrder = $('#usersOrder');
  const usersFiltersReset = $('#usersFiltersReset');
  const usersPhoneHeader = $('#usersPhoneHeader');
  const apiUnavailable = $('#apiUnavailable');
  const statusArea = $('#statusArea');
  const logoutBtn = $('#logoutBtn');
  const adminAuthCheck = $('#adminAuthCheck');
  const adminShell = $('#adminShell');
  const backBtn = $('#backBtn');
  const refreshDashboardBtn = $('#refreshDashboardBtn');
  const dashboardMessage = $('#dashboardMessage');
  const totalUsers = $('#totalUsers');
  const usersByCircle = $('#usersByCircle');
  const pendingRequestsTotal = $('#pendingRequestsTotal');
  const pendingRequestsByType = $('#pendingRequestsByType');
  const ordersTotal = $('#ordersTotal');
  const ordersBreakdown = $('#ordersBreakdown');
  const revenueToday = $('#revenueToday');
  const revenueMonth = $('#revenueMonth');
  const alertLowStock = $('#alertLowStock');
  const alertOldRequests = $('#alertOldRequests');
  const loadingRow = '<tr><td colspan="9" class="empty">Cargando solicitudes…</td></tr>';
  const productsBody = $('#productsBody');
  const productsMessage = $('#productsMessage');
  const productSearch = $('#productSearch');
  const productStatusFilter = $('#productStatusFilter');
  const productDateFrom = $('#productDateFrom');
  const productDateTo = $('#productDateTo');
  const productStockState = $('#productStockState');
  const productCategory = $('#productCategory');
  const productSortBy = $('#productSortBy');
  const productSortDir = $('#productSortDir');
  const productFiltersReset = $('#productFiltersReset');
  const productsPageInfo = $('#productsPageInfo');
  const productsPrev = $('#productsPrev');
  const productsNext = $('#productsNext');
  const createProductBtn = $('#createProductBtn');
  const productModal = $('#productModal');
  const productModalTitle = $('#productModalTitle');
  const productForm = $('#productForm');
  const productImagesInput = $('#productImages');
  const productImagesPreview = $('#productImagesPreview');
  const productCardFramingFrame = $('#productCardFramingFrame');
  const productCardFramingImage = $('#productCardFramingImage');
  const productCardFramingName = $('#productCardFramingName');
  const productCardFramingPrice = $('#productCardFramingPrice');
  const productCardImagePositionX = $('#productCardImagePositionX');
  const productCardImagePositionY = $('#productCardImagePositionY');
  const productCardImageZoom = $('#productCardImageZoom');
  const productCardImagePositionXValue = $('#productCardImagePositionXValue');
  const productCardImagePositionYValue = $('#productCardImagePositionYValue');
  const productCardImageZoomValue = $('#productCardImageZoomValue');
  const productCardFramingReset = $('#productCardFramingReset');
  const productCancelBtn = $('#productCancelBtn');
  const productSubmitBtn = $('#productSubmitBtn');
  const deleteProductModal = $('#deleteProductModal');
  const deleteProductName = $('#deleteProductName');
  const deleteProductConfirmation = $('#deleteProductConfirmation');
  const deleteProductCancelBtn = $('#deleteProductCancelBtn');
  const deleteProductConfirmBtn = $('#deleteProductConfirmBtn');
  const MAX_PRODUCT_IMAGE_COUNT = 8;
  const MAX_PRODUCT_IMAGE_BYTES = 25 * 1024 * 1024;
  const PRODUCT_IMAGE_TOO_LARGE_MESSAGE = 'Cada imagen puede pesar como máximo 25 MB.';
  const ALLOWED_PRODUCT_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
  const PRODUCT_CARD_FRAMING_DEFAULTS = { cardImagePositionX: 50, cardImagePositionY: 50, cardImageZoom: 1 };
  const productCardFramingState = { ...PRODUCT_CARD_FRAMING_DEFAULTS };
  const categoryProductSearch = $('#categoryProductSearch');
  const categoryFilterDropdown = $('#categoryFilterDropdown');
  const categoryFilterToggle = $('#categoryFilterToggle');
  const categoryFilterSummary = $('#categoryFilterSummary');
  const categoryFilterPanel = $('#categoryFilterPanel');
  const categoryFilterOptions = $('#categoryFilterOptions');
  const categoryFilterClear = $('#categoryFilterClear');
  const categoryAssignmentFilter = $('#categoryAssignmentFilter');
  const categoryProductStatusFilter = $('#categoryProductStatusFilter');
  const categoryAssignmentsMessage = $('#categoryAssignmentsMessage');
  const categoryAssignmentList = $('#categoryAssignmentList');
  const codesBody = $('#codesBody');
  const codesMessage = $('#codesMessage');
  const codeSearch = $('#codeSearch');
  const codeStatusFilter = $('#codeStatusFilter');
  const codesPageInfo = $('#codesPageInfo');
  const codesPrev = $('#codesPrev');
  const codesNext = $('#codesNext');
  const createCodeBtn = $('#createCodeBtn');
  const codeModal = $('#codeModal');
  const codeModalTitle = $('#codeModalTitle');
  const codeForm = $('#codeForm');
  const codeCancelBtn = $('#codeCancelBtn');
  const codeSubmitBtn = $('#codeSubmitBtn');
  const notesModal = $('#notesModal');
  const notesModalTitle = $('#notesModalTitle');
  const notesModalMessage = $('#notesModalMessage');
  const notesModalList = $('#notesModalList');
  const notesModalTextarea = $('#notesModalTextarea');
  const notesModalSubmit = $('#notesModalSubmit');
  const notesModalClose = $('#notesModalClose');
  const toastContainer = $('#toastContainer');
  const ADMIN_PAGE_SIZES = window.CRONOX_ADMIN_PAGINATION?.PAGE_SIZES ||
    Object.freeze({ inventory: 50, products: 50, promoCodes: 50, activity: 100, users: 100 });
  const productsState = {
    page: 1,
    pageSize: ADMIN_PAGE_SIZES.products,
    totalPages: 1,
    q: '',
    dateFrom: '',
    dateTo: '',
    stockState: '',
    categoryId: '',
    isActive: '',
    sortBy: 'createdAt',
    sortDir: 'desc',
  };
  const codesState = {
    page: 1,
    limit: ADMIN_PAGE_SIZES.promoCodes,
    total: 0,
    totalPages: 1,
    search: '',
    isActive: '',
  };
  const categoryAssignmentsState = {
    products: [],
    categories: [],
    selectedFilterCategoryIds: new Set(),
    drafts: new Map(),
    saving: new Set(),
    loaded: false,
  };
  const requestsState = {
    page: 1,
    pageSize: 25,
    q: '',
    status: 'PENDING',
    dateFrom: '',
    dateTo: '',
    attemptsMin: '',
    attemptsMax: '',
    socialNetwork: '',
    userCircle: '',
    sortBy: 'createdAt',
    sortDir: 'desc',
  };
  const requests23State = {
    page: 1,
    pageSize: 25,
    q: '',
    status: 'PENDING',
    dateFrom: '',
    dateTo: '',
    attemptsMin: '',
    attemptsMax: '',
    socialNetwork: '',
    userCircle: '',
    sortBy: 'createdAt',
    sortDir: 'desc',
  };
  const activityState = {
    page: 1,
    pageSize: ADMIN_PAGE_SIZES.activity,
    totalPages: 1,
    q: '',
    actionType: '',
    targetType: '',
    dateFrom: '',
    dateTo: '',
  };
  const usersState = {
    page: 1,
    pageSize: ADMIN_PAGE_SIZES.users,
    total: 0,
    totalPages: 1,
    q: '',
    role: '',
    circle: '',
    sort: 'id',
    order: 'desc',
  };
  const userDetailState = {
    userId: null,
    activeTab: 'requests',
    data: null,
  };
  const userNotesState = {
    items: [],
    editingId: null,
    targetId: null,
  };
  const requestNotesState = {
    items: [],
    editingId: null,
    targetType: '',
    targetId: '',
  };
  let editingProductId = null;
  let editingCodeId = null;
  let cachedProductImages = [];
  let productSubmitInFlight = false;
  let productCreateIdempotencyKey = '';
  let pendingProductDeletion = null;
  let deleteModalPreviousFocus = null;
  const productActionsInFlight = new Set();
  const renderedProducts = new Map();
  let codesCache = [];
  const codesStatusUpdating = new Set();
  let pendingCodeDeletion = null;
  let codesLoadVersion = 0;
  let productSearchTimeout = null;
  let categoryStatusTimeout = null;
  let codeSearchTimeout = null;
  let requestSearchTimeout = null;
  let requestSearchTimeout23 = null;
  let activitySearchTimeout = null;
  let usersSearchTimeout = null;
  let currentSectionId = 'section-dashboard';
  let activeRouteHash = window.location.hash || '#section-dashboard';
  let lastSectionId = 'section-dashboard';
  let lastPendingCounts = { pending23: 0, pending34: 0 };
  const PENDING_STORAGE_KEY = 'cronox.admin.pendingCounts';
  const ADMIN_ROLES = new Set(['ADMIN', 'SUPERADMIN']);
  const PERMISSIONS = {
    labels: ['ADMIN', 'SUPERADMIN'],
    finance: ['ADMIN', 'SUPERADMIN'],
    requests: ['ADMIN', 'SUPERADMIN'],
    users: ['ADMIN', 'SUPERADMIN'],
    userDetail: ['ADMIN', 'SUPERADMIN'],
    products: ['ADMIN', 'SUPERADMIN'],
    inventory: ['ADMIN', 'SUPERADMIN'],
    waitlist: ['ADMIN', 'SUPERADMIN'],
    mails: ['ADMIN', 'SUPERADMIN'],
    keyScreen: ['ADMIN', 'SUPERADMIN'],
    newsletter: ['ADMIN', 'SUPERADMIN'],
    accreditations: ['ADMIN', 'SUPERADMIN'],
    qrEvents: ['ADMIN', 'SUPERADMIN'],
    orders: ['ADMIN', 'SUPERADMIN'],
    promoCodes: ['ADMIN', 'SUPERADMIN'],
    auditLog: ['ADMIN', 'SUPERADMIN'],
    notes: ['ADMIN', 'SUPERADMIN'],
  };
  const SECTION_PERMISSIONS = {
    'section-labels': 'labels',
    'section-register': 'labels',
    'section-sale-points': 'finance',
    'section-map': 'finance',
    'section-push': 'mails',
    'section-23': 'requests',
    'section-34': 'requests',
    'section-activity': 'auditLog',
    'section-users': 'users',
    'section-products-menu': 'products',
    'section-products': 'products',
    'section-inventory': 'inventory',
    'section-waitlist': 'waitlist',
    'section-favorites': 'products',
    'section-mails': 'mails',
    'section-key-screen': 'keyScreen',
    'section-newsletter': 'newsletter',
    'section-accreditations': 'accreditations',
    'section-qr-events': 'qrEvents',
    'section-product-categories': 'products',
    'section-codes': 'promoCodes',
    'section-user': 'userDetail',
  };
  let currentAdminUser = null;
  let currentAdminRole = '';

  const normalizeRole = (role) => {
    return ['USER', 'FRIEND', 'ADMIN', 'SUPERADMIN'].includes(role) ? role : '';
  };

  const hasAccess = (role, allowedRoles) => {
    const effective = normalizeRole(role);
    return Array.isArray(allowedRoles) && allowedRoles.includes(effective);
  };

  const canAccess = (key) => hasAccess(currentAdminRole, PERMISSIONS[key]);

  const ensureRestrictedNotice = (section) => {
    if (!section) return null;
    let notice = section.querySelector('.restricted-notice');
    if (!notice) {
      notice = document.createElement('div');
      notice.className = 'message error show restricted-notice';
      notice.textContent = 'No autorizado';
      section.prepend(notice);
    }
    return notice;
  };

  const applySectionAccess = (sectionId) => {
    const section = document.getElementById(sectionId);
    const permissionKey = SECTION_PERMISSIONS[sectionId];
    if (!permissionKey) {
      if (section) {
        section.classList.remove('restricted');
      }
      return true;
    }
    const allowed = canAccess(permissionKey);
    if (!section) return allowed;
    const notice = ensureRestrictedNotice(section);
    section.classList.toggle('restricted', !allowed);
    if (notice) {
      notice.hidden = allowed;
      notice.classList.toggle('show', !allowed);
    }
    return allowed;
  };

  const setNavVisibility = (sectionId, allowed) => {
    if (!navButtons?.length) return;
    const items = Array.from(navButtons).filter((btn) => btn.dataset.navTarget === sectionId);
    items.forEach((item) => {
      item.hidden = !allowed;
    });
  };

  const setUserTabVisibility = (tabId, allowed) => {
    if (!userDetailTabs?.length) return;
    const tab = Array.from(userDetailTabs).find((btn) => btn.dataset.userTab === tabId);
    if (tab) tab.hidden = !allowed;
  };

  const applyRoleVisibility = () => {
    window.CRONOX_ADMIN_NAVIGATION?.applyRole(currentAdminRole);
    setNavVisibility('section-sale-points', canAccess('finance'));
    setNavVisibility('section-map', canAccess('finance'));
    const clearActivityButton = document.getElementById('clearActivityBtn');
    if (clearActivityButton) clearActivityButton.hidden = currentAdminRole !== 'SUPERADMIN';
    setNavVisibility('section-push', canAccess('mails'));
    setNavVisibility('section-23', canAccess('requests'));
    setNavVisibility('section-34', canAccess('requests'));
    setNavVisibility('section-activity', canAccess('auditLog'));
    setNavVisibility('section-users', canAccess('users'));
    setNavVisibility('section-products-menu', canAccess('products'));
    setNavVisibility('section-products', canAccess('products'));
    setNavVisibility('section-inventory', canAccess('inventory'));
    setNavVisibility('section-waitlist', canAccess('waitlist'));
    setNavVisibility('section-favorites', canAccess('products'));
    setNavVisibility('section-mails', canAccess('mails'));
    setNavVisibility('section-key-screen', canAccess('keyScreen'));
    setNavVisibility('section-newsletter', canAccess('newsletter'));
    setNavVisibility('section-accreditations', canAccess('accreditations'));
    setNavVisibility('section-qr-events', canAccess('qrEvents'));
    setNavVisibility('section-product-categories', canAccess('products'));
    setNavVisibility('section-codes', canAccess('promoCodes'));
    setUserTabVisibility('notes', canAccess('notes'));
    setUserTabVisibility('orders', canAccess('orders'));
    setUserTabVisibility('history', canAccess('auditLog'));
    if (!canAccess('notes') && userDetailState.activeTab === 'notes') {
      setUserDetailTab('requests');
    }
    if (!canAccess('orders') && userDetailState.activeTab === 'orders') {
      setUserDetailTab('requests');
    }
    if (!canAccess('auditLog') && userDetailState.activeTab === 'history') {
      setUserDetailTab('requests');
    }
    if (createProductBtn) createProductBtn.hidden = !canAccess('products');
    if (createCodeBtn) createCodeBtn.hidden = !canAccess('promoCodes');
  };

  // Data-bearing Admin views only. Gallery, media/framing, Key Screen and
  // email templates are visual editors and intentionally have no export.
  const EXCEL_EXPORT_SECTIONS = {
    'section-activity': 'audit',
    'section-users': 'users',
    'section-23': 'circles',
    'section-34': 'circles',
    'section-orders': 'orders',
    'section-inventory': 'inventory',
    'section-products': 'products',
    'section-codes': 'promo-codes',
  };
  const excelExportsInFlight = new Set();

  const inputValue = (id) => document.getElementById(id)?.value?.trim() || '';
  const compactQuery = (query) =>
    Object.fromEntries(Object.entries(query).filter(([, value]) => value !== '' && value != null));

  const excelFiltersFor = (module, sectionId) => {
    const withoutPagination = ({ page, pageSize, ...filters }) => compactQuery(filters);
    if (module === 'users') return withoutPagination(buildUsersQuery(usersState));
    if (module === 'orders') return compactQuery({ email: inputValue('ordersEmailSearch') });
    if (module === 'inventory') return compactQuery({
      search: inputValue('inventorySearch'),
      isActive: inputValue('inventoryActiveFilter'),
      stockStatus: inputValue('inventoryStockFilter'),
    });
    if (module === 'products') return withoutPagination(buildProductQuery(productsState));
    if (module === 'promo-codes') return compactQuery({
      q: inputValue('codeSearch'),
      isActive: inputValue('codeStatusFilter'),
    });
    if (module === 'audit') return withoutPagination(buildActivityQuery(activityState));
    if (module === 'circles') {
      const is23 = sectionId === 'section-23';
      return compactQuery({
        ...withoutPagination(buildRequestQuery(is23 ? requests23State : requestsState)),
        requestType: is23 ? '2-3' : '3-4',
      });
    }
    return {};
  };

  const startExcelDownload = async (button) => {
    const module = button.dataset.exportModule;
    const scope = button.dataset.exportScope;
    const sectionId = button.closest('.admin-section')?.id || '';
    const key = `${module}:${scope}:${sectionId}`;
    if (!module || excelExportsInFlight.has(key)) return;
    const downloadExcel = window.CRONOX_API?.admin?.downloadExcel;
    if (typeof downloadExcel !== 'function') {
      showToast('La exportación Excel no está disponible.', 'error');
      return;
    }
    excelExportsInFlight.add(key);
    const originalText = button.textContent;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    button.textContent = 'Preparando Excel…';
    try {
      const filters = scope === 'all' ? {} : excelFiltersFor(module, sectionId);
      const result = await downloadExcel(module, { scope, ...filters });
      const url = URL.createObjectURL(result.blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = String(result.filename || `cronox_${module}.xlsx`).replace(/[\\/]/g, '_');
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      showToast('Excel generado correctamente.');
    } catch (error) {
      showToast('No se ha podido preparar el archivo Excel. Inténtalo de nuevo.', 'error');
    } finally {
      excelExportsInFlight.delete(key);
      button.disabled = false;
      button.removeAttribute('aria-busy');
      button.textContent = originalText;
    }
  };

  const setupExcelExports = () => {
    if (currentAdminRole !== 'SUPERADMIN') return;
    Object.entries(EXCEL_EXPORT_SECTIONS).forEach(([sectionId, module]) => {
      const section = document.getElementById(sectionId);
      if (!section || section.querySelector('.excel-export-actions')) return;
      const actions = document.createElement('div');
      actions.className = 'table-actions excel-export-actions';
      actions.setAttribute('aria-label', 'Descargar Excel');
      actions.innerHTML = `
        <button class="btn" type="button" data-export-module="${module}" data-export-scope="filtered">Descargar resultados filtrados</button>
        <button class="btn" type="button" data-export-module="${module}" data-export-scope="all">Descargar todos</button>
      `;
      const heading = section.querySelector('h2')?.parentElement?.parentElement || section.firstElementChild;
      heading?.insertAdjacentElement('afterend', actions);
      actions.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-export-module]');
        if (button) startExcelDownload(button);
      });
    });
  };

  const setMessage = (text = '', type = 'success') => {
    if (!messageBox) return;
    if (!text) {
      messageBox.className = 'message';
      messageBox.textContent = '';
      return;
    }
    messageBox.textContent = text;
    messageBox.className = `message show ${type === 'error' ? 'error' : 'success'}`;
  };

  const escapeHtml = (value) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\"/g, '&quot;')
      .replace(/'/g, '&#039;');
  const safeText = (value, fallback = '\u2014') =>
    escapeHtml(value == null || value === '' ? fallback : value);
  const ACTIVITY_REASON_PLACEHOLDERS = new Set([
    '\u2014',
    '\u00e2\u20ac\u201d',
    '\u00c3\u00a2\u00e2\u201a\u00ac\u00e2\u20ac\u009d',
  ]);
  const normalizeActivityReason = (value) => {
    const text = String(value ?? '').trim();
    return !text || ACTIVITY_REASON_PLACEHOLDERS.has(text) ? '\u2014' : text;
  };
  const safeImageUrl = (value) => {
    const helper = window.CRONOX_SECURITY?.productImageUrl;
    return typeof helper === 'function' ? helper(value, '') : '';
  };
  const safePreviewImageUrl = (value) => {
    if (typeof value === 'string' && value.startsWith('blob:')) {
      try {
        return new URL(value).origin === window.location.origin ? value : '';
      } catch (error) {
        return '';
      }
    }
    return safeImageUrl(value);
  };

  const setScopedMessage = (el, text = '', type = 'success') => {
    if (!el) return;
    if (!text) {
      el.className = 'message';
      el.textContent = '';
      return;
    }
    el.textContent = text;
    el.className = `message show ${type === 'error' ? 'error' : 'success'}`;
  };

  const setCategoryAssignmentsMessage = (text = '', type = 'success', autoHide = false) => {
    window.clearTimeout(categoryStatusTimeout);
    categoryStatusTimeout = null;
    if (!categoryAssignmentsMessage) return;
    categoryAssignmentsMessage.textContent = text;
    categoryAssignmentsMessage.className = text
      ? `message category-screen-status show ${type === 'error' ? 'error' : 'success'}`
      : 'message category-screen-status';
    if (text && type === 'success' && autoHide) {
      categoryStatusTimeout = window.setTimeout(() => {
        categoryAssignmentsMessage.textContent = '';
        categoryAssignmentsMessage.className = 'message category-screen-status';
        categoryStatusTimeout = null;
      }, 3500);
    }
  };

  const ui = window.CRONOX_UI || {};
  const renderBanner = ui.renderBanner;
  const renderEmptyState = ui.renderEmptyState;
  const setUiLoading = ui.setLoading;
  const classifyApiError = window.CRONOX_API?.classifyApiError || (() => ({
    severity: 'error',
    userMessage: 'No pudimos completar la solicitud.',
    isRetryable: true,
  }));

  const getErrorDetails = (error) => ({
    status: error?.status ?? error?.statusCode ?? 0,
    endpoint: error?.endpoint || '—',
    message: error?.message || 'Error desconocido',
  });

  const showGlobalStatus = (options) => {
    if (!renderBanner || !statusArea) return;
    renderBanner(statusArea, options);
  };

  const clearGlobalStatus = () => {
    if (!statusArea) return;
    statusArea.innerHTML = '';
  };

  const showModuleError = ({
    container,
    error,
    title,
    isCritical = false,
    retry,
    backLink,
    colSpan,
  }) => {
    if (!renderBanner || !container) return;
    const classification = classifyApiError(error);
    let severity = classification.severity || 'error';
    if (!isCritical && severity === 'error') {
      severity = 'warning';
    }
    const actions = [];
    if (typeof retry === 'function') {
      actions.push({ label: 'Reintentar', onClick: retry, variant: 'primary' });
    }
    if (backLink) {
      actions.push({ label: 'Volver', href: backLink });
    }
    if (classification.kind === 'auth') {
      actions.push({
        label: 'Iniciar sesión',
        onClick: () => {
          if (typeof redirectToLogin === 'function') {
            redirectToLogin();
            return;
          }
          window.CRONOX_ADMIN_AUTH?.redirectToLogin?.();
        },
        variant: 'primary',
      });
    }
    renderBanner(container, {
      type: severity,
      title: title || 'Ocurrió un problema',
      message: classification.userMessage,
      details: getErrorDetails(error),
      actions,
      colSpan,
    });
    if (isCritical) {
      showGlobalStatus({
        type: 'error',
        title: 'Problema crítico',
        message: classification.userMessage,
        details: getErrorDetails(error),
        actions,
      });
    }
  };

  const showEmptyTable = (container, options = {}) => {
    if (!renderEmptyState || !container) return;
    renderEmptyState(container, {
      title: options.title,
      message: options.message,
      actions: options.actions,
      colSpan: options.colSpan,
    });
  };

  const showToast = (message, type = 'success', title = '') => {
    if (!toastContainer || !message) return;
    const toast = document.createElement('div');
    const normalizedType = type === 'error' ? 'error' : 'success';
    const heading = title || (normalizedType === 'success' ? 'Listo' : 'Error');
    toast.className = `toast toast--${normalizedType}`;
    toast.innerHTML = `
      <strong>${escapeHtml(heading)}</strong>
      <div>${escapeHtml(message)}</div>
    `;
    toastContainer.appendChild(toast);
    const timeout = window.setTimeout(() => {
      toast.classList.add('toast--hide');
      window.setTimeout(() => toast.remove(), 220);
    }, 3200);
    toast.addEventListener('click', () => {
      window.clearTimeout(timeout);
      toast.remove();
    });
  };

  const readPendingStorage = () => {
    if (typeof localStorage === 'undefined') return {};
    try {
      return JSON.parse(localStorage.getItem(PENDING_STORAGE_KEY) || '{}') || {};
    } catch (error) {
      return {};
    }
  };

  const writePendingStorage = (payload) => {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(PENDING_STORAGE_KEY, JSON.stringify(payload || {}));
  };

  const setBadge = (el, count, pulse) => {
    if (!el) return;
    const safeCount = Number(count || 0);
    if (safeCount > 0) {
      el.hidden = false;
      el.textContent = String(safeCount);
      el.classList.toggle('tab-badge--pulse', Boolean(pulse));
      return;
    }
    el.hidden = true;
    el.classList.remove('tab-badge--pulse');
  };

  const updateRequestBadges = (counts = {}) => {
    const stored = readPendingStorage();
    const pending23 = Number(counts.pending23 || 0);
    const pending34 = Number(counts.pending34 || 0);
    const pulse23 = pending23 > Number(stored.pending23 || 0);
    const pulse34 = pending34 > Number(stored.pending34 || 0);
    setBadge(requestsBadge23, pending23, pulse23);
    setBadge(requestsBadge34, pending34, pulse34);
    lastPendingCounts = { pending23, pending34 };
  };

  const markRequestsSeen = () => {
    const stored = readPendingStorage();
    writePendingStorage({
      ...stored,
      pending23: lastPendingCounts.pending23,
      pending34: lastPendingCounts.pending34,
      updatedAt: new Date().toISOString(),
    });
    updateRequestBadges(lastPendingCounts);
  };

  const redirectToHome = () => {
    window.location.href = '/';
  };

  const redirectToLogin = () => {
    window.CRONOX_ADMIN_AUTH?.redirectToLogin?.();
  };

  const revealAdmin = () => {
    if (adminAuthCheck) adminAuthCheck.hidden = true;
    if (adminShell) adminShell.hidden = false;
    document.documentElement.dataset.adminAuthState = 'authorized';
  };

  const showApiUnavailable = (reason = '') => {
    const detail = reason ? ` ${reason}` : '';
    if (renderBanner && statusArea) {
      renderBanner(statusArea, {
        type: 'error',
        title: 'API no disponible',
        message: `No pudimos conectar con la API.${detail}`,
        details: { status: 0, endpoint: '—', message: reason || 'API no disponible' },
        actions: [
          { label: 'Recargar', onClick: () => window.location.reload(), variant: 'primary' },
          { label: 'Volver', onClick: () => window.history.back() },
        ],
      });
    }
    setScopedMessage(apiUnavailable, `API no disponible.${detail}`, 'error');
  };

  const ensureAdmin = async () => {
    if (!window.CRONOX_API?.getMe) {
      showApiUnavailable('No se encontró el cliente de API.');
      return null;
    }
    let user = null;
    try {
      user = await window.CRONOX_API.getMe();
    } catch (error) {
      showApiUnavailable(error?.message || 'No se pudo verificar la sesión.');
      if (adminAuthCheck) adminAuthCheck.textContent = 'No se pudo verificar el acceso.';
      document.documentElement.dataset.adminAuthState = 'error';
      return null;
    }
    const effectiveRole = normalizeRole(user?.role);
    if (!user || !ADMIN_ROLES.has(effectiveRole)) {
      redirectToLogin();
      return null;
    }
    currentAdminUser = user;
    currentAdminRole = effectiveRole;
    return user;
  };

  const STATUS_LABELS = {
    PENDING: 'PENDIENTE',
    APPROVED: 'APROBADA',
    DENIED: 'RECHAZADA',
    REJECTED: 'RECHAZADA',
    EXPIRED: 'EXPIRADA',
  };

  const buildChip = (label, variant = 'gray') => {
    const safeLabel = escapeHtml(label || '—');
    return `<span class="chip chip--${variant}">${safeLabel}</span>`;
  };

  const statusBadge = (status) => {
    const normalized = String(status || '').toUpperCase();
    const label = STATUS_LABELS[normalized] || normalized || '—';
    const variant =
      normalized === 'APPROVED'
        ? 'green'
        : normalized === 'DENIED' || normalized === 'REJECTED'
          ? 'red'
          : normalized === 'EXPIRED'
            ? 'gray'
            : 'yellow';
    return buildChip(label, variant);
  };

  const orderStatusChip = (status) => {
    const normalized = String(status || '').toUpperCase();
    const label = normalized || '—';
    const variant =
      normalized === 'PAID' || normalized === 'SHIPPED' || normalized === 'DELIVERED' || normalized === 'COMPLETED'
        ? 'green'
        : normalized === 'PENDING'
          ? 'yellow'
          : normalized === 'CANCELLED' || normalized === 'CANCELED'
            ? 'red'
            : 'gray';
    return buildChip(label, variant);
  };

  const promoStatusChip = (isActive) => {
    return buildChip(isActive ? 'ACTIVO' : 'INACTIVO', isActive ? 'green' : 'red');
  };

  const formatDate = (value) => {
    if (!value) return '';
    try {
      const date = new Date(value);
      return date.toLocaleString('es-ES');
    } catch (e) {
      return value;
    }
  };

  const formatDateShort = (value) => {
    if (!value) return '—';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return String(value);
    }
    return date.toLocaleDateString('es-ES');
  };

  const formatRelativeTime = (value) => {
    if (!value) return { label: '—', full: '—' };
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
      return { label: String(value), full: String(value) };
    }
    const diffMs = Date.now() - date.getTime();
    const future = diffMs < 0;
    const absSeconds = Math.round(Math.abs(diffMs) / 1000);
    const absMinutes = Math.round(absSeconds / 60);
    const absHours = Math.round(absMinutes / 60);
    const absDays = Math.round(absHours / 24);

    let label = '';
    if (absSeconds < 60) {
      label = `${future ? 'en' : 'hace'} ${absSeconds}s`;
    } else if (absMinutes < 60) {
      label = `${future ? 'en' : 'hace'} ${absMinutes}m`;
    } else if (absHours < 24) {
      label = `${future ? 'en' : 'hace'} ${absHours}h`;
    } else {
      label = `${future ? 'en' : 'hace'} ${absDays} días`;
    }

    return { label, full: formatDate(date) };
  };

  const formatDuration = (ms) => {
    if (ms <= 0) return 'Expirado';
    const totalSeconds = Math.floor(ms / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${seconds}s`;
    return `${seconds}s`;
  };

  const formatAttemptLabel = (value) => {
    if (value == null || value === '') return '—';
    const attempt = Number(value);
    const label = Number.isFinite(attempt) ? `#${attempt}` : `#${escapeHtml(value)}`;
    const warning =
      Number.isFinite(attempt) && attempt >= 2
        ? ' <span class="attempts-warning" title="Muchos intentos">⚠️</span>'
        : '';
    return `${label}${warning}`;
  };

  const formatMoney = (cents) => {
    const value = Number(cents || 0) / 100;
    if (window.CRONOX_API?.formatPrice) {
      try {
        return window.CRONOX_API.formatPrice(value);
      } catch (e) {
        // ignore
      }
    }
    return `${value.toFixed(2)} €`;
  };

  const formatCurrency = (value) => {
    const amount = Number(value || 0);
    if (window.CRONOX_API?.formatPrice) {
      try {
        return window.CRONOX_API.formatPrice(amount);
      } catch (e) {
        // ignore
      }
    }
    return `${amount.toFixed(2)} €`;
  };

  const setUserDetailMessage = (text = '', type = 'success') => {
    if (!userDetailMessage) return;
    if (!text) {
      userDetailMessage.className = 'message';
      userDetailMessage.textContent = '';
      return;
    }
    userDetailMessage.textContent = text;
    userDetailMessage.className = `message show ${type === 'error' ? 'error' : 'success'}`;
  };

  const showSection = (sectionId, route = sectionId) => {
    if (currentSectionId === 'section-mails' && sectionId !== currentSectionId && window.CRONOX_MAILS && !window.CRONOX_MAILS.canLeave()) return false;
    const destination = sectionId === 'section-gallery' ? (window.location.hash.includes('carousel') ? 'section-gallery-carousel' : 'section-gallery-mosaic') : route === 'section-mail-campaign' ? route : sectionId;
    if (window.CRONOX_ADMIN_SHELL && !window.CRONOX_ADMIN_SHELL.canLeave(destination)) return false;
    const allowed = applySectionAccess(sectionId);
    window.CRONOX_BULK?.leave(sectionId);
    if (currentSectionId === 'section-register' && sectionId !== currentSectionId) window.CRONOX_REGISTER?.leave();
    if (sectionId !== 'section-qr-events') window.CRONOX_QR_EVENTS?.leave();
    document.querySelectorAll('.admin-section').forEach((section) => {
      section.hidden = section.id !== sectionId;
    });
    currentSectionId = sectionId;
    window.CRONOX_ADMIN_SHELL?.select?.(destination);
    return allowed;
  };

  const ensureSectionBackButtons = () => {
    const sectionsToMain = ['section-activity', 'section-users', 'section-orders', 'section-codes'];
    sectionsToMain.forEach((sectionId) => {
      const section = document.getElementById(sectionId);
      if (!section || section.querySelector('[data-back-target]')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn admin-view-back';
      btn.setAttribute('data-back-target', 'section-menu');
      btn.textContent = '← Atrás';
      section.prepend(btn);
    });
    ['section-23', 'section-34'].forEach((sectionId) => {
      const section = document.getElementById(sectionId);
      if (!section || section.querySelector('[data-back-target]')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn admin-view-back';
      btn.setAttribute('data-back-target', 'section-circles-menu');
      btn.textContent = '← Atrás a Círculos';
      section.prepend(btn);
    });
    ['section-products', 'section-product-categories'].forEach((sectionId) => {
      const section = document.getElementById(sectionId);
      if (!section || section.querySelector('[data-back-target]')) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn admin-view-back';
      btn.setAttribute('data-back-target', 'section-dashboard');
      btn.textContent = '← Atrás';
      section.prepend(btn);
    });
  };

  const getInitials = (value) => {
    if (!value) return 'CR';
    const parts = String(value).trim().split(/\s+/).filter(Boolean);
    const letters = parts.slice(0, 2).map((part) => part[0]?.toUpperCase());
    return letters.join('') || value.slice(0, 2).toUpperCase();
  };

  const setUserAvatar = (avatarUrl, displayName) => {
    if (!userAvatar) return;
    const imageUrl = safeImageUrl(avatarUrl);
    userAvatar.replaceChildren();
    if (imageUrl) {
      const image = document.createElement('img');
      image.src = imageUrl;
      image.alt = String(displayName || 'Avatar');
      image.loading = 'lazy';
      image.referrerPolicy = 'no-referrer';
      userAvatar.appendChild(image);
      return;
    }
    userAvatar.textContent = getInitials(displayName);
  };

  const setUserDetailTab = (tabId) => {
    let resolvedTabId = tabId;
    let deniedLabel = '';
    if (tabId === 'notes' && !canAccess('notes')) {
      resolvedTabId = 'requests';
      deniedLabel = 'Notas';
    }
    if (tabId === 'orders' && !canAccess('orders')) {
      resolvedTabId = 'requests';
      deniedLabel = 'Pedidos';
    }
    if (tabId === 'history' && !canAccess('auditLog')) {
      resolvedTabId = 'requests';
      deniedLabel = 'Actividad';
    }
    if (resolvedTabId !== tabId) {
      showToast('No autorizado.', 'error', deniedLabel || 'Acceso');
    }
    userDetailState.activeTab = resolvedTabId;
    const panels = [
      { id: 'requests', el: userTabRequests },
      { id: 'orders', el: userTabOrders },
      { id: 'codes', el: userTabCodes },
      { id: 'history', el: userTabHistory },
      { id: 'notes', el: userTabNotes },
    ];
    panels.forEach((panel) => {
      if (panel.el) {
        panel.el.hidden = panel.id !== resolvedTabId;
      }
    });
    if (userDetailTabs?.length) {
      userDetailTabs.forEach((btn) => {
        btn.classList.toggle('primary', btn.dataset.userTab === tabId);
      });
    }
  };

  const renderUserRequests = (requests = []) => {
    if (!userRequestsBody) return;
    if (!requests.length) {
      showEmptyTable(userRequestsBody, {
        title: 'Sin solicitudes',
        message: 'Este usuario no tiene solicitudes registradas.',
        colSpan: 6,
      });
      return;
    }
    userRequestsBody.innerHTML = requests
      .map((req) => {
        const created = formatRelativeTime(req.createdAt);
        const typeLabel = req.fromCircle && req.toCircle ? `${req.fromCircle}→${req.toCircle}` : '—';
        const attemptLabel = formatAttemptLabel(req.attempts ?? req.requestNumber);
        created.label = safeText(created.label);
        created.full = safeText(created.full);
        req.socialNetwork = safeText(req.socialNetwork);
        req.username = safeText(req.username);
        const safeTypeLabel = safeText(typeLabel);
        return `<tr>
          <td>
            <div class="time-label" title="${created.full}">${created.label}</div>
            <div class="time-sub">${created.full}</div>
          </td>
          <td>${safeTypeLabel}</td>
          <td>${statusBadge(req.status)}</td>
          <td>${req.socialNetwork || '—'}</td>
          <td>${req.username || '—'}</td>
          <td>${attemptLabel}</td>
        </tr>`;
      })
      .join('');
  };

  const renderUserOrders = (orders = []) => {
    if (!userOrdersBody) return;
    if (!orders.length) {
      showEmptyTable(userOrdersBody, {
        title: 'Sin pedidos',
        message: 'Este usuario no tiene pedidos registrados.',
        colSpan: 4,
      });
      return;
    }
    userOrdersBody.innerHTML = orders
      .map((order) => {
        const created = formatRelativeTime(order.createdAt);
        const promo = order.promoCodeCode || '—';
        return `<tr>
          <td>
            <div class="time-label" title="${safeText(created.full)}">${safeText(created.label)}</div>
            <div class="time-sub">${safeText(created.full)}</div>
          </td>
          <td>${orderStatusChip(order.status)}</td>
          <td>${formatCurrency(order.total)}</td>
          <td>${safeText(promo)}</td>
        </tr>`;
      })
      .join('');
  };

  const renderUserCodes = (codes = []) => {
    if (!userCodesBody) return;
    if (!codes.length) {
      showEmptyTable(userCodesBody, {
        title: 'Sin códigos asociados',
        message: 'No hay códigos promocionales utilizados.',
        colSpan: 5,
      });
      return;
    }
    userCodesBody.innerHTML = codes
      .map((entry) => {
        const created = formatRelativeTime(entry.redeemedAt);
        created.label = safeText(created.label);
        created.full = safeText(created.full);
        entry.promoCode = {
          ...(entry.promoCode || {}),
          code: safeText(entry.promoCode?.code),
        };
        entry.orderId = safeText(entry.orderId);
        const type = entry.promoCode?.type || '—';
        const value = entry.promoCode?.value != null ? entry.promoCode.value : '—';
        return `<tr>
          <td>${entry.promoCode?.code || '—'}</td>
          <td>${safeText(type)}</td>
          <td>${safeText(value)}</td>
          <td>
            <div class="time-label" title="${created.full}">${created.label}</div>
            <div class="time-sub">${created.full}</div>
          </td>
          <td>${entry.orderId ?? '—'}</td>
        </tr>`;
      })
      .join('');
  };

  const getAdminLabel = (adminUser) => {
    if (!adminUser) return '—';
    return (
      adminUser.email ||
      adminUser.name ||
      [adminUser.firstName, adminUser.lastName].filter(Boolean).join(' ') ||
      '—'
    );
  };

  const renderUserHistory = (entries = []) => {
    if (!userHistoryBody) return;
    if (!entries.length) {
      showEmptyTable(userHistoryBody, {
        title: 'Sin historial disponible',
        message: 'No hay registros de historial para este usuario.',
        colSpan: 5,
      });
      return;
    }
    userHistoryBody.innerHTML = entries
      .map((entry) => {
        const created = formatRelativeTime(entry.createdAt);
        created.label = safeText(created.label);
        created.full = safeText(created.full);
        entry.actionType = safeText(entry.actionType);
        const reason = safeText(normalizeActivityReason(entry.reason));
        const adminLabel = safeText(getAdminLabel(entry.adminUser));
        const detailParts = [];
        if (entry.fromCircle && entry.toCircle) {
          detailParts.push(`Círculo ${entry.fromCircle}→${entry.toCircle}`);
        }
        if (entry.targetType && entry.targetId) {
          detailParts.push(`${entry.targetType}:${entry.targetId}`);
        }
        const detail = detailParts.join(' · ') || '—';
        return `<tr>
          <td>
            <div class="time-label" title="${created.full}">${created.label}</div>
            <div class="time-sub">${created.full}</div>
          </td>
          <td>${entry.actionType || '—'}</td>
          <td>${adminLabel}</td>
          <td>${safeText(detail)}</td>
          <td>${reason}</td>
        </tr>`;
      })
      .join('');
  };

  const renderNotesList = (state, container) => {
    if (!container) return;
    if (!state.items.length) {
      container.innerHTML = '<p class="note-empty">Sin notas internas.</p>';
      return;
    }
    container.innerHTML = state.items
      .map((note) => {
        const created = formatRelativeTime(note.createdAt);
        const authorLabel = escapeHtml(getAdminLabel(note.author));
        const isEditing = state.editingId === note.id;
        created.label = safeText(created.label);
        created.full = safeText(created.full);
        note.id = escapeHtml(note.id);
        if (isEditing) {
          return `<div class="note-card" data-note-id="${note.id}">
            <div class="note-meta">
              <div class="note-author">${authorLabel}</div>
              <div class="time-sub" title="${created.full}">${created.label}</div>
            </div>
            <textarea class="textarea" data-note-edit="${note.id}">${escapeHtml(note.content)}</textarea>
            <div class="note-actions">
              <button type="button" class="btn primary note-button" data-note-action="save" data-note-id="${note.id}">Guardar</button>
              <button type="button" class="btn note-button" data-note-action="cancel" data-note-id="${note.id}">Cancelar</button>
            </div>
          </div>`;
        }
        return `<div class="note-card" data-note-id="${note.id}">
          <div class="note-meta">
            <div>
              <div class="note-author">${authorLabel}</div>
              <div class="time-sub" title="${created.full}">${created.label}</div>
            </div>
            <div class="note-actions">
              <button type="button" class="btn note-button" data-note-action="edit" data-note-id="${note.id}">Editar</button>
              <button type="button" class="btn danger note-button" data-note-action="delete" data-note-id="${note.id}">Eliminar</button>
            </div>
          </div>
          <div class="note-content">${escapeHtml(note.content)}</div>
        </div>`;
      })
      .join('');
  };

  const fetchNotesForTarget = async (targetType, targetId, state, container, messageEl) => {
    if (!targetType || !targetId) return;
    if (messageEl) messageEl.innerHTML = '';
    if (setUiLoading && container) {
      setUiLoading(container, true, { title: 'Cargando notas…' });
    }
    try {
      const notes = await window.CRONOX_API?.admin?.listAdminNotes?.({
        targetType,
        targetId: String(targetId),
      });
      state.items = Array.isArray(notes) ? notes : [];
      state.editingId = null;
      if (!state.items.length && renderEmptyState && container) {
        renderEmptyState(container, {
          title: 'Sin notas',
          message: 'Todavía no hay notas internas.',
        });
      } else {
        renderNotesList(state, container);
      }
    } catch (error) {
      console.error('[ADMIN] Error cargando notas', error);
      showModuleError({
        container: messageEl || statusArea,
        error,
        title: 'No se pudieron cargar las notas internas',
        isCritical: false,
        retry: () => fetchNotesForTarget(targetType, targetId, state, container, messageEl),
      });
      if (renderEmptyState && container) {
        renderEmptyState(container, {
          title: 'No disponible',
          message: 'No pudimos cargar las notas internas.',
          actions: [{ label: 'Reintentar', onClick: () => fetchNotesForTarget(targetType, targetId, state, container, messageEl) }],
        });
      }
    }
  };

  const fetchUserNotes = async (userId) => {
    userNotesState.targetType = 'user';
    userNotesState.targetId = userId;
    await fetchNotesForTarget('user', String(userId), userNotesState, userNotesList, userNotesMessage);
  };

  const openNotesModal = async ({ targetType, targetId, title }) => {
    if (!notesModal) return;
    if (!canAccess('notes')) {
      showToast('No autorizado.', 'error', 'Notas');
      return;
    }
    requestNotesState.targetType = targetType;
    requestNotesState.targetId = String(targetId);
    requestNotesState.editingId = null;
    if (notesModalTitle) {
      notesModalTitle.textContent = title || 'Notas internas';
    }
    if (notesModalTextarea) {
      notesModalTextarea.value = '';
    }
    toggleModal(notesModal, true);
    await fetchNotesForTarget(targetType, String(targetId), requestNotesState, notesModalList, notesModalMessage);
  };

  const createNoteForTarget = async (targetType, targetId, content, state, container, messageEl) => {
    if (!canAccess('notes')) {
      if (messageEl) setScopedMessage(messageEl, 'No autorizado.', 'error');
      showToast('No autorizado.', 'error', 'Notas');
      return;
    }
    const trimmed = content.trim();
    if (!trimmed) {
      if (messageEl) setScopedMessage(messageEl, 'La nota no puede estar vacía.', 'error');
      return;
    }
    if (messageEl) setScopedMessage(messageEl, '');
    try {
      await window.CRONOX_API?.admin?.createAdminNote?.({
        targetType,
        targetId: String(targetId),
        content: trimmed,
      });
      await fetchNotesForTarget(targetType, String(targetId), state, container, messageEl);
      showToast('Nota interna guardada.', 'success', 'Notas');
    } catch (error) {
      console.error('[ADMIN] Error creando nota', error);
      if (messageEl) setScopedMessage(messageEl, 'No se pudo guardar la nota.', 'error');
      showToast('No se pudo guardar la nota.', 'error', 'Notas');
    }
  };

  const updateNoteContent = async (noteId, content, state, container, messageEl) => {
    if (!canAccess('notes')) {
      if (messageEl) setScopedMessage(messageEl, 'No autorizado.', 'error');
      showToast('No autorizado.', 'error', 'Notas');
      return;
    }
    const trimmed = content.trim();
    if (!trimmed) {
      if (messageEl) setScopedMessage(messageEl, 'La nota no puede estar vacía.', 'error');
      return;
    }
    if (messageEl) setScopedMessage(messageEl, '');
    try {
      await window.CRONOX_API?.admin?.updateAdminNote?.(noteId, { content: trimmed });
      await fetchNotesForTarget(state.targetType || 'user', state.targetId, state, container, messageEl);
      showToast('Nota interna actualizada.', 'success', 'Notas');
    } catch (error) {
      console.error('[ADMIN] Error actualizando nota', error);
      if (messageEl) setScopedMessage(messageEl, 'No se pudo actualizar la nota.', 'error');
      showToast('No se pudo actualizar la nota.', 'error', 'Notas');
    }
  };

  const deleteNote = async (noteId, state, container, messageEl) => {
    if (!noteId) return;
    if (!canAccess('notes')) {
      if (messageEl) setScopedMessage(messageEl, 'No autorizado.', 'error');
      showToast('No autorizado.', 'error', 'Notas');
      return;
    }
    if (!confirm('¿Eliminar esta nota interna?')) return;
    if (messageEl) setScopedMessage(messageEl, '');
    try {
      await window.CRONOX_API?.admin?.deleteAdminNote?.(noteId);
      await fetchNotesForTarget(state.targetType || 'user', state.targetId, state, container, messageEl);
      showToast('Nota interna eliminada.', 'success', 'Notas');
    } catch (error) {
      console.error('[ADMIN] Error eliminando nota', error);
      if (messageEl) setScopedMessage(messageEl, 'No se pudo eliminar la nota.', 'error');
      showToast('No se pudo eliminar la nota.', 'error', 'Notas');
    }
  };

  const handleNotesListClick = (event, state, container, messageEl) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const action = target.dataset.noteAction;
    const noteId = target.dataset.noteId;
    if (!action || !noteId) return;

    if (action === 'edit') {
      state.editingId = noteId;
      renderNotesList(state, container);
      return;
    }

    if (action === 'cancel') {
      state.editingId = null;
      renderNotesList(state, container);
      return;
    }

    if (action === 'save') {
      const textarea = container?.querySelector(`[data-note-edit="${noteId}"]`);
      if (textarea instanceof HTMLTextAreaElement) {
        updateNoteContent(noteId, textarea.value, state, container, messageEl);
      }
      return;
    }

    if (action === 'delete') {
      deleteNote(noteId, state, container, messageEl);
    }
  };

  const renderActivity = (items = [], options = { error: false }) => {
    if (!activityBody) return;
    if (options.error) {
      showEmptyTable(activityBody, {
        title: 'No se pudo cargar la actividad',
        message: 'Intenta nuevamente en unos segundos.',
        actions: [{ label: 'Reintentar', onClick: fetchActivity, variant: 'primary' }],
        colSpan: 5,
      });
      return;
    }
    if (!items.length) {
      showEmptyTable(activityBody, {
        title: 'Sin actividad reciente',
        message: 'No hay movimientos para mostrar.',
        colSpan: 5,
      });
      return;
    }
    activityBody.innerHTML = items
      .map((entry) => {
        const created = formatRelativeTime(entry.createdAt);
        created.label = safeText(created.label);
        created.full = safeText(created.full);
        entry.actionType = safeText(entry.actionType);
        const reason = safeText(normalizeActivityReason(entry.reason));
        const adminLabel = safeText(getAdminLabel(entry.adminUser));
        const targetLabel = entry.targetType && entry.targetId
          ? `${entry.targetType}:${entry.targetId}`
          : '—';
        const safeTargetLabel = safeText(targetLabel);
        const targetCell =
          entry.targetType === 'user' && entry.targetId && entry.targetIdentityUid
            ? `<a class="link-btn" href="admin-user.html?id=${encodeURIComponent(entry.targetId)}&uid=${encodeURIComponent(entry.targetIdentityUid)}">${safeTargetLabel}</a>`
            : safeTargetLabel;
        return `<tr>
          <td>
            <div class="time-label" title="${created.full}">${created.label}</div>
            <div class="time-sub">${created.full}</div>
          </td>
          <td>${adminLabel}</td>
          <td>${entry.actionType || '—'}</td>
          <td class="activity-target"><div class="activity-target__content">${targetCell}</div></td>
          <td>${reason}</td>
        </tr>`;
      })
      .join('');
  };

  const fetchUserHistory = async (userId) => {
    if (!userId || !userHistoryBody) return;
    if (setUiLoading) setUiLoading(userHistoryBody, true, { title: 'Cargando historial…', colSpan: 5 });
    try {
      const data = await window.CRONOX_API?.admin?.getUserAuditLogs?.(userId);
      const items = Array.isArray(data) ? data : data?.items || [];
      renderUserHistory(items);
    } catch (error) {
      console.error('[ADMIN] Error cargando historial', error);
      showModuleError({
        container: userDetailMessage || statusArea,
        error,
        title: 'No se pudo cargar el historial',
        isCritical: false,
        retry: () => fetchUserHistory(userId),
        colSpan: 5,
      });
      showEmptyTable(userHistoryBody, {
        title: 'No se pudo cargar el historial',
        message: 'Intenta nuevamente en unos segundos.',
        actions: [{ label: 'Reintentar', onClick: () => fetchUserHistory(userId), variant: 'primary' }],
        colSpan: 5,
      });
    }
  };

  const renderUserDetail = (payload) => {
    if (!payload) return;
    const user = payload.user || {};
    const stats = payload.stats || {};
    const publicId = window.CRONOX_USER_IDENTITY.format(user);
    const displayName = user.username || user.email || `Usuario ${publicId}`;
    const email = user.email || '—';

    if (userName) userName.textContent = displayName;
    if (userEmail) userEmail.textContent = email;
    const welcomeCode = document.getElementById('userWelcomeCode');
    if (welcomeCode) welcomeCode.textContent = user.welcomeCode || 'Sin c\u00f3digo asignado';
    setUserAvatar(user.avatarUrl, displayName);

    if (userBadges) {
      const displayRole = normalizeRole(user.role);
      user.circle = safeText(user.circle);
      const safeRole = safeText(displayRole, '');
      const badges = [
        `<span class="badge">ID de usuario: ${escapeHtml(publicId)}</span>`,
        `<span class="badge">Círculo ${user.circle ?? '—'}</span>`,
        displayRole ? `<span class="badge">${safeRole}</span>` : '',
      ].filter(Boolean);
      userBadges.innerHTML = badges.join('');
    }

    if (userOrdersCount) userOrdersCount.textContent = stats.ordersCount ?? 0;
    if (userTotalSpent) userTotalSpent.textContent = stats.totalSpent == null ? 'No disponible' : formatCurrency(stats.totalSpent);
    if (userRequestsCount) userRequestsCount.textContent = stats.requestsCount ?? 0;

    const lastActivityDate = user.lastLoginAt || user.updatedAt || user.createdAt;
    const lastActivity = formatRelativeTime(lastActivityDate);
    if (userLastActivity) {
      userLastActivity.textContent = lastActivity.label;
      userLastActivity.title = lastActivity.full;
    }
    if (userLastActivityFull) {
      userLastActivityFull.textContent = lastActivity.full;
      userLastActivityFull.title = lastActivity.full;
    }

    renderUserRequests(payload.requests || []);
    if (canAccess('orders')) {
      renderUserOrders(payload.orders || []);
    }
    renderUserCodes(payload.codesUsed || []);
    if (canAccess('auditLog')) {
      fetchUserHistory(user.id);
    }
    if (canAccess('notes')) {
      fetchUserNotes(user.id);
    }
  };

  const setUserHash = (userId) => {
    const hash = `#user=${userId}`;
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
  };

  const clearUserHash = () => {
    if (window.location.hash.startsWith('#user=')) {
      history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  const loadUserDetail = async (userId) => {
    if (!userId) return;
    if (!canAccess('userDetail')) {
      showSection('section-user');
      showModuleError({
        container: userDetailMessage || statusArea,
        error: { status: 403, message: 'No autorizado', endpoint: 'admin.getUserDetail' },
        title: 'Sin permisos para el detalle de usuario',
        isCritical: true,
        backLink: 'admin.html#usuarios',
      });
      return;
    }
    if (userDetailMessage) userDetailMessage.innerHTML = '';
    if (userDetailSection) {
      showSection('section-user');
    }
    if (userName) userName.textContent = 'Cargando…';
    try {
      const data = await window.CRONOX_API?.admin?.getUserDetail?.(userId);
      userDetailState.data = data;
      if (!data || (!data.user && Object.keys(data || {}).length === 0)) {
        showModuleError({
          container: userDetailMessage || statusArea,
          error: { status: 404, message: 'Usuario no encontrado', endpoint: 'admin.getUserDetail' },
          title: 'Usuario no encontrado o sin datos',
          isCritical: true,
          backLink: 'admin.html#usuarios',
        });
        if (userRequestsBody) {
          showEmptyTable(userRequestsBody, {
            title: 'Usuario no encontrado o sin datos',
            message: 'Selecciona un usuario distinto desde la lista.',
            actions: [{ label: 'Volver a usuarios', href: 'admin.html#usuarios', variant: 'primary' }],
            colSpan: 6,
          });
        }
        return;
      }
      renderUserDetail(data);
    } catch (error) {
      console.error('[ADMIN] Error cargando usuario', error);
      showModuleError({
        container: userDetailMessage || statusArea,
        error,
        title: 'No se pudo cargar el detalle del usuario',
        isCritical: true,
        retry: () => loadUserDetail(userId),
        backLink: 'admin.html#usuarios',
      });
    }
  };

  const openUserDetail = (userId, options = {}) => {
    if (!userId) return;
    if (currentSectionId !== 'section-user') {
      lastSectionId = currentSectionId || 'section-dashboard';
    }
    userDetailState.userId = userId;
    setUserDetailTab(userDetailState.activeTab || 'requests');
    if (!options.skipHash) {
      setUserHash(userId);
    }
    loadUserDetail(userId);
  };

  const loadSection = (sectionId) => {
    if (sectionId === 'section-register' && canAccess('labels')) window.CRONOX_REGISTER?.open();
    if (sectionId === 'section-labels' && canAccess('labels')) window.CRONOX_LABELS?.load();
    if (sectionId !== 'section-products') productOpenVersion++;
    if (sectionId === 'section-dashboard') { fetchDashboard(); window.CRONOX_FINANCE?.load('dashboard'); window.CRONOX_VISITORS?.load(); }
    if (sectionId === 'section-money') window.CRONOX_FINANCE?.load('money');
    if (sectionId === 'section-sale-points') window.CRONOX_POINTS?.load();
    if (sectionId === 'section-map' && canAccess('finance')) window.CRONOX_MAP?.load();
    if (sectionId === 'section-34') { syncRequestsStateFromInputs(); fetchRequests(); markRequestsSeen(); }
    if (sectionId === 'section-23') { syncRequests23StateFromInputs(); fetchRequests23(); markRequestsSeen(); }
    if (sectionId === 'section-activity') { syncActivityStateFromInputs(); fetchActivity(); }
    if (sectionId === 'section-users') { readUsersStateFromHash(true); applyUsersStateToInputs(); syncUsersStateFromInputs(); fetchUsers(); }
    if (sectionId === 'section-products') { syncProductsStateFromInputs(); loadProductCategories(); fetchProducts(); }
    if (sectionId === 'section-product-categories') loadCategoryAssignments();
    if (sectionId === 'section-inventory') window.CRONOX_INVENTORY?.load?.();
    if (sectionId === 'section-waitlist') window.CRONOX_WAITLIST_ADMIN?.load?.();
    if (sectionId === 'section-favorites') window.CRONOX_FAVORITES_ADMIN?.load?.();
    if (sectionId === 'section-mails') window.CRONOX_MAILS?.load?.();
    if (sectionId === 'section-inbox') {
      if (window.location.hash.split('?')[0] === '#section-mail-campaign') window.CRONOX_INBOX?.openCampaign?.();
      else window.CRONOX_INBOX?.load?.('list');
    }
    if (sectionId === 'section-push') window.CRONOX_PUSH?.load?.();
    if (sectionId === 'section-key-screen') window.CRONOX_KEY_SCREEN?.load?.();
    if (sectionId === 'section-newsletter') window.CRONOX_NEWSLETTER_ADMIN?.load?.();
    if (sectionId === 'section-accreditations') window.CRONOX_ADMIN_ACCREDITATIONS?.load?.();
    if (sectionId === 'section-qr-events') window.CRONOX_QR_EVENTS?.load?.();
    if (sectionId === 'section-footer') window.CRONOX_ADMIN_FOOTER?.load?.();
    if (sectionId === 'section-media') window.CRONOX_ADMIN_MEDIA?.load?.();
    if (sectionId === 'section-orders') {
      window.fetchOrders?.();
      const orderId = Number(new URLSearchParams(window.location.hash.split('?')[1] || '').get('order'));
      if (orderId > 0) window.CRONOX_ADMIN_ORDERS?.open?.(orderId);
    }
    if (sectionId === 'section-codes') fetchCodes();
    if (sectionId === 'section-gallery') {
      const mode = window.location.hash.includes('carousel') ? 'CAROUSEL' : 'MOSAIC';
      window.CRONOX_ADMIN_GALLERY?.selectEditorMode(mode);
      window.CRONOX_ADMIN_GALLERY?.load?.().catch(() => {});
      window.CRONOX_ADMIN_SHELL?.select?.('section-gallery-' + (mode === 'CAROUSEL' ? 'carousel' : 'mosaic'));
    }
  };
  const handleHashChange = () => {
    if (!currentAdminUser) return;
    const hash = window.location.hash || '#section-dashboard';
    if (hash.startsWith('#user=')) {
      const id = Number(hash.match(/user=(\d+)/)?.[1]);
      if (id && window.CRONOX_ADMIN_SHELL?.canLeave?.('section-user')) { openUserDetail(id, { skipHash: true }); activeRouteHash = hash; }
      return;
    }
    let sectionId = hash.startsWith(USERS_HASH_PREFIX) ? 'section-users' : hash.match(/^#(section-[\w-]+)/)?.[1] || 'section-dashboard';
    const route = sectionId;
    if (sectionId === 'section-mail-campaign') sectionId = 'section-inbox';
    if (sectionId === 'section-menu') sectionId = 'section-dashboard';
    if (sectionId.startsWith('section-gallery-')) sectionId = 'section-gallery';
    if (!document.getElementById(sectionId)?.classList.contains('admin-section')) sectionId = 'section-dashboard';
    if (!showSection(sectionId, route)) { history.replaceState(null, '', activeRouteHash); return; }
    activeRouteHash = hash;
    loadSection(sectionId);
  };
  const navigate = (destination) => {
    const hash = destination.startsWith('#') ? destination : '#' + destination;
    if (hash === window.location.hash) {
      if (hash === '#section-mail-campaign') return;
      handleHashChange(); return;
    }
    const section = hash.split('?')[0].replace('#', '');
    if (window.CRONOX_ADMIN_SHELL && !window.CRONOX_ADMIN_SHELL.canLeave(section)) return;
    history.pushState(null, '', hash);
    handleHashChange();
  };
  window.CRONOX_ADMIN_NAV = { navigate, mailboxView: () => {
    activeRouteHash = '#section-inbox';
    history.replaceState(null, '', activeRouteHash);
    window.CRONOX_ADMIN_SHELL?.select?.('section-inbox');
  } };

  const setLoading = (isLoading) => {
    if (!requestsBody) return;
    if (isLoading) {
      requestsBody.innerHTML = loadingRow;
    }
  };

  const setLoading23 = (isLoading) => {
    if (!requestsBody23) return;
    if (isLoading) {
      requestsBody23.innerHTML = '<tr><td colspan="7" class="empty">Cargando solicitudes…</td></tr>';
    }
  };

  const toggleModal = (modalEl, open) => {
    if (!modalEl) return;
    if (!open && modalEl === productModal && window.CRONOX_EDITIONS?.needsDecision()) {
      void window.CRONOX_EDITIONS.leave(() => toggleModal(modalEl,false)); return;
    }
    if (open) {
      modalEl.classList.add('show');
      modalEl.setAttribute('aria-hidden', 'false');
    } else {
      if (modalEl === productModal) productOpenVersion++;
      modalEl.classList.remove('show');
      modalEl.setAttribute('aria-hidden', 'true');
    }
  };

  const parseNumberOrNull = (value) => {
    if (value == null || value === '') return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  };

  const normalizeDateRange = (value, endOfDay = false) => {
    if (!value) return '';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    if (endOfDay) {
      date.setHours(23, 59, 59, 999);
    } else {
      date.setHours(0, 0, 0, 0);
    }
    return date.toISOString();
  };

  const buildRequestQuery = (state) => {
    return {
      page: state.page,
      pageSize: state.pageSize,
      q: state.q || undefined,
      status: state.status || undefined,
      sortBy: state.sortBy || undefined,
      sortDir: state.sortDir || undefined,
      dateFrom: state.dateFrom ? normalizeDateRange(state.dateFrom) : undefined,
      dateTo: state.dateTo ? normalizeDateRange(state.dateTo, true) : undefined,
      attemptsMin: parseNumberOrNull(state.attemptsMin) ?? undefined,
      attemptsMax: parseNumberOrNull(state.attemptsMax) ?? undefined,
      socialNetwork: state.socialNetwork || undefined,
      userCircle: parseNumberOrNull(state.userCircle) ?? undefined,
    };
  };

  const buildProductQuery = (state) => {
    return {
      page: state.page,
      pageSize: state.pageSize,
      q: state.q || undefined,
      isActive: state.isActive || undefined,
      dateFrom: state.dateFrom ? normalizeDateRange(state.dateFrom) : undefined,
      dateTo: state.dateTo ? normalizeDateRange(state.dateTo, true) : undefined,
      stockState: state.stockState || undefined,
      categoryId: parseNumberOrNull(state.categoryId) ?? undefined,
      sortBy: state.sortBy || undefined,
      sortDir: state.sortDir || undefined,
    };
  };

  const buildActivityQuery = (state) => {
    return {
      page: state.page,
      pageSize: state.pageSize,
      q: state.q || undefined,
      actionType: state.actionType || undefined,
      targetType: state.targetType || undefined,
      dateFrom: state.dateFrom ? normalizeDateRange(state.dateFrom) : undefined,
      dateTo: state.dateTo ? normalizeDateRange(state.dateTo, true) : undefined,
    };
  };

  const buildUsersQuery = (state) => {
    return {
      page: state.page,
      pageSize: state.pageSize,
      q: state.q || undefined,
      role: state.role || undefined,
      accountState: state.accountState || undefined,
      circle: parseNumberOrNull(state.circle) ?? undefined,
      sort: state.sort || undefined,
      order: state.order || undefined,
    };
  };

  const normalizePaginated = (data, state) => {
    if (Array.isArray(data)) {
      return {
        items: data,
        page: state.page,
        pageSize: state.pageSize,
        totalItems: data.length,
        totalPages: 1,
      };
    }
    const items = Array.isArray(data?.items) ? data.items : [];
    const page = Number(data?.page ?? state.page);
    const pageSize = Number(data?.pageSize ?? state.pageSize);
    const totalItems = Number(data?.totalItems ?? items.length);
    const totalPages = Number(data?.totalPages ?? Math.max(1, Math.ceil(totalItems / pageSize || 1)));
    return { items, page, pageSize, totalItems, totalPages };
  };

  const updatePagination = (meta, state, elements) => {
    const { info, prev, next } = elements;
    const shared = window.CRONOX_ADMIN_PAGINATION?.apply?.({
      info,
      prev,
      next,
      page: meta.page,
      pageSize: state.pageSize || state.limit,
      totalItems: meta.totalItems,
    });
    if (shared) {
      state.page = shared.page;
      state.totalPages = shared.totalPages;
      return;
    }
    if (info) {
      info.textContent = `Página ${meta.page} de ${meta.totalPages} · ${meta.totalItems} resultados`;
    }
    if (prev) prev.disabled = meta.page <= 1;
    if (next) next.disabled = meta.page >= meta.totalPages;
    const controls = prev?.closest('.page-controls') || next?.closest('.page-controls');
    if (controls) controls.hidden = meta.totalPages <= 1;
  };

  const syncRequestsStateFromInputs = () => {
    if (filterStatus) requestsState.status = filterStatus.value || 'PENDING';
    if (requestSearch) requestsState.q = requestSearch.value.trim();
    if (requestDateFrom) requestsState.dateFrom = requestDateFrom.value;
    if (requestDateTo) requestsState.dateTo = requestDateTo.value;
    if (requestAttemptsMin) requestsState.attemptsMin = requestAttemptsMin.value;
    if (requestAttemptsMax) requestsState.attemptsMax = requestAttemptsMax.value;
    if (requestSocialNetwork) requestsState.socialNetwork = requestSocialNetwork.value.trim();
    if (requestUserCircle) requestsState.userCircle = requestUserCircle.value;
    if (requestSortBy) requestsState.sortBy = requestSortBy.value || 'createdAt';
    if (requestSortDir) requestsState.sortDir = requestSortDir.value || 'desc';
  };

  const syncRequests23StateFromInputs = () => {
    if (filterStatus23) requests23State.status = filterStatus23.value || 'PENDING';
    if (requestSearch23) requests23State.q = requestSearch23.value.trim();
    if (requestDateFrom23) requests23State.dateFrom = requestDateFrom23.value;
    if (requestDateTo23) requests23State.dateTo = requestDateTo23.value;
    if (requestAttemptsMin23) requests23State.attemptsMin = requestAttemptsMin23.value;
    if (requestAttemptsMax23) requests23State.attemptsMax = requestAttemptsMax23.value;
    if (requestSocialNetwork23) requests23State.socialNetwork = requestSocialNetwork23.value.trim();
    if (requestUserCircle23) requests23State.userCircle = requestUserCircle23.value;
    if (requestSortBy23) requests23State.sortBy = requestSortBy23.value || 'createdAt';
    if (requestSortDir23) requests23State.sortDir = requestSortDir23.value || 'desc';
  };

  const syncProductsStateFromInputs = () => {
    if (productSearch) productsState.q = productSearch.value.trim();
    if (productDateFrom) productsState.dateFrom = productDateFrom.value;
    if (productDateTo) productsState.dateTo = productDateTo.value;
    if (productStockState) productsState.stockState = productStockState.value;
    if (productCategory) productsState.categoryId = productCategory.value;
    if (productStatusFilter) productsState.isActive = productStatusFilter.value;
    if (productSortBy) productsState.sortBy = productSortBy.value || 'createdAt';
    if (productSortDir) productsState.sortDir = productSortDir.value || 'desc';
  };

  const syncActivityStateFromInputs = () => {
    if (activitySearch) activityState.q = activitySearch.value.trim();
    if (activityActionType) activityState.actionType = activityActionType.value;
    if (activityTargetType) activityState.targetType = activityTargetType.value;
    if (activityDateFrom) activityState.dateFrom = activityDateFrom.value;
    if (activityDateTo) activityState.dateTo = activityDateTo.value;
  };

  const syncUsersStateFromInputs = () => {
    if (usersSearch) usersState.q = usersSearch.value.trim();
    if (usersRole) usersState.role = usersRole.value;
    if (usersAccountState) usersState.accountState = usersAccountState.value;
    if (usersCircle) usersState.circle = usersCircle.value;
    if (usersSort) usersState.sort = usersSort.value || 'id';
    if (usersOrder) usersState.order = usersOrder.value || 'desc';
  };

  const applyUsersStateToInputs = () => {
    if (usersSearch) usersSearch.value = usersState.q || '';
    if (usersRole) usersRole.value = usersState.role || '';
    if (usersAccountState) usersAccountState.value = usersState.accountState || '';
    if (usersCircle) usersCircle.value = usersState.circle || '';
    if (usersSort) usersSort.value = usersState.sort || 'id';
    if (usersOrder) usersOrder.value = usersState.order || 'desc';
  };

  const USERS_HASH_PREFIX = '#usuarios';

  const getUsersHashParams = () => {
    const hash = window.location.hash || '';
    if (!hash.startsWith(USERS_HASH_PREFIX)) return null;
    // Parse hash state for usuarios: #usuarios&q=&role=&circle=&page=&sort=
    const rawParams = hash.slice(USERS_HASH_PREFIX.length);
    const query = rawParams.startsWith('&') ? rawParams.slice(1) : rawParams;
    return new URLSearchParams(query);
  };

  const readUsersStateFromHash = (enteringUsers = false) => {
    const params = getUsersHashParams();
    if (!params && !enteringUsers) return;
    usersState.q = params?.get('q') ?? usersState.q;
    usersState.role = params?.get('role') ?? usersState.role;
    usersState.circle = params?.get('circle') ?? usersState.circle;
    usersState.accountState = ['ACTIVE', 'INACTIVE'].includes(params?.get('accountState')) ? params.get('accountState') : '';
    const [sort, order] = String(params?.get('sort') || 'id:desc').split(':');
    usersState.sort = ['id', 'revenue', 'orders', 'distinctProducts'].includes(sort) ? sort : 'id';
    usersState.order = order === 'asc' ? 'asc' : 'desc';
    const page = Number(params?.get('page') || 1);
    usersState.page = Number.isSafeInteger(page) && page > 0 ? page : 1;
    const clean = new URL(window.location.href);
    clean.searchParams.delete('accountState');
    clean.hash = buildUsersHash(usersState);
    window.history.replaceState({}, '', clean);
  };

  const buildUsersHash = (state) => {
    // Serialize hash state for usuarios: #usuarios&q=&role=&circle=&page=&sort=
    const params = new URLSearchParams();
    const sortValue = [state.sort, state.order].filter(Boolean).join(':');
    params.set('q', state.q || '');
    params.set('role', state.role || '');
    params.set('circle', state.circle || '');
    if (state.accountState) params.set('accountState', state.accountState);
    params.set('page', String(state.page || 1));
    params.set('sort', sortValue);
    return `${USERS_HASH_PREFIX}&${params.toString()}`;
  };

  const updateUsersHashState = () => {
    const newHash = buildUsersHash(usersState);
    const newUrl = `${window.location.pathname}${window.location.search}${newHash}`;
    window.history.replaceState({}, '', newUrl);
  };

  const resetProductsFilters = () => {
    if (productSearch) productSearch.value = '';
    if (productDateFrom) productDateFrom.value = '';
    if (productDateTo) productDateTo.value = '';
    if (productStockState) productStockState.value = '';
    if (productCategory) productCategory.value = '';
    if (productStatusFilter) productStatusFilter.value = '';
    if (productSortBy) productSortBy.value = 'createdAt';
    if (productSortDir) productSortDir.value = 'desc';
    productsState.page = 1;
    syncProductsStateFromInputs();
    fetchProducts();
  };

  const resetActivityFilters = () => {
    if (activitySearch) activitySearch.value = '';
    if (activityActionType) activityActionType.value = '';
    if (activityTargetType) activityTargetType.value = '';
    if (activityDateFrom) activityDateFrom.value = '';
    if (activityDateTo) activityDateTo.value = '';
    activityState.page = 1;
    syncActivityStateFromInputs();
    fetchActivity();
  };

  const resetUsersFilters = () => {
    if (usersSearch) usersSearch.value = '';
    if (usersRole) usersRole.value = '';
    if (usersAccountState) usersAccountState.value = '';
    if (usersCircle) usersCircle.value = '';
    usersState.page = 1;
    syncUsersStateFromInputs();
    fetchUsers();
  };

  const resetRequestsFilters = () => {
    if (requestSearch) requestSearch.value = '';
    if (requestDateFrom) requestDateFrom.value = '';
    if (requestDateTo) requestDateTo.value = '';
    if (requestAttemptsMin) requestAttemptsMin.value = '';
    if (requestAttemptsMax) requestAttemptsMax.value = '';
    if (requestSocialNetwork) requestSocialNetwork.value = '';
    if (requestUserCircle) requestUserCircle.value = '';
    if (filterStatus) filterStatus.value = 'PENDING';
    if (requestSortBy) requestSortBy.value = 'createdAt';
    if (requestSortDir) requestSortDir.value = 'desc';
    requestsState.page = 1;
    syncRequestsStateFromInputs();
    fetchRequests();
  };

  const resetRequests23Filters = () => {
    if (requestSearch23) requestSearch23.value = '';
    if (requestDateFrom23) requestDateFrom23.value = '';
    if (requestDateTo23) requestDateTo23.value = '';
    if (requestAttemptsMin23) requestAttemptsMin23.value = '';
    if (requestAttemptsMax23) requestAttemptsMax23.value = '';
    if (requestSocialNetwork23) requestSocialNetwork23.value = '';
    if (requestUserCircle23) requestUserCircle23.value = '';
    if (filterStatus23) filterStatus23.value = 'PENDING';
    if (requestSortBy23) requestSortBy23.value = 'createdAt';
    if (requestSortDir23) requestSortDir23.value = 'desc';
    requests23State.page = 1;
    syncRequests23StateFromInputs();
    fetchRequests23();
  };

  const renderRequests = (items, options = { error: false }) => {
    if (!requestsBody) return;
    if (options.error) {
      showEmptyTable(requestsBody, {
        title: 'No se pudieron cargar las solicitudes',
        message: 'Intenta nuevamente en unos segundos.',
        actions: [{ label: 'Reintentar', onClick: fetchRequests, variant: 'primary' }],
        colSpan: 9,
      });
      return;
    }
    if (!Array.isArray(items) || !items.length) {
      showEmptyTable(requestsBody, {
        title: 'No hay resultados con estos filtros',
        message: 'Prueba limpiando los filtros o ajustando la búsqueda.',
        actions: [{ label: 'Limpiar filtros', onClick: resetRequestsFilters, variant: 'primary' }],
        colSpan: 9,
      });
      return;
    }

    const canApprove = canAccess('requests');
    const canUseNotes = canAccess('notes');
    requestsBody.innerHTML = items
      .map((req) => {
        const userName = req.user?.firstName || req.user?.lastName
          ? `${req.user?.firstName || ''} ${req.user?.lastName || ''}`.trim()
          : req.user?.email || '';
        const userLabel = userName || '—';
        const rawUserId = req.userId;
        const safeUserLabel = safeText(userLabel);
        const safeUserId = safeText(window.CRONOX_USER_IDENTITY.format(req.user));
        const safeSocialNetwork = safeText(req.socialNetwork);
        const safeUsername = safeText(req.username);
        const safeRequestId = escapeHtml(req.id);
        const userCell = rawUserId && req.user?.identityUid
          ? `<a class="link-btn" href="admin-user.html?id=${encodeURIComponent(rawUserId)}&uid=${encodeURIComponent(req.user.identityUid)}">${safeUserLabel}</a>`
          : safeUserLabel;
        const created = formatRelativeTime(req.createdAt);
        created.label = safeText(created.label);
        created.full = safeText(created.full);
        const normalizedStatus = String(req.status || '').toUpperCase();
        const isActionable = normalizedStatus === 'PENDING' || normalizedStatus === 'EXPIRED';
        const actions = isActionable
          ? `<div class="actions">
              <button class="btn primary" data-action="approve" data-id="${safeRequestId}" ${canApprove ? '' : 'disabled title="No autorizado"'}>APROBAR</button>
              <button class="btn danger" data-action="deny" data-id="${safeRequestId}" ${canApprove ? '' : 'disabled title="No autorizado"'}>RECHAZAR</button>
            </div>`
          : '<span style="color:#7b7f8f;">—</span>';
        const attemptLabel = formatAttemptLabel(req.attempts ?? req.requestNumber);
        const noteTitle = escapeHtml(
          `Solicitud 3→4 · ${req.username || userLabel || req.userId || req.id}`,
        );
        req.id = safeRequestId;
        const noteButton = canUseNotes
          ? `<button type="button" class="note-icon-btn" data-note-target-type="circleRequest" data-note-target-id="${req.id}" data-note-title="${noteTitle}">📝</button>`
          : '<span style="color:#7b7f8f;">—</span>';

        return `<tr>
          <td>
            <div class="time-label" title="${created.full}">${created.label}</div>
            <div class="time-sub">${created.full}</div>
          </td>
          <td>${userCell}</td>
          <td>${safeUserId}</td>
          <td>${safeSocialNetwork}</td>
          <td>${safeUsername}</td>
          <td>${statusBadge(req.status)}</td>
          <td>${attemptLabel}</td>
          <td>${actions}</td>
          <td>${noteButton}</td>
        </tr>`;
      })
      .join('');
  };

  const renderRequests23 = (items, options = { error: false }) => {
    if (!requestsBody23) return;
    if (options.error) {
      showEmptyTable(requestsBody23, {
        title: 'No se pudieron cargar las solicitudes 2→3',
        message: 'Intenta nuevamente en unos segundos.',
        actions: [{ label: 'Reintentar', onClick: fetchRequests23, variant: 'primary' }],
        colSpan: 7,
      });
      return;
    }
    if (!Array.isArray(items) || !items.length) {
      showEmptyTable(requestsBody23, {
        title: 'No hay resultados con estos filtros',
        message: 'Prueba limpiando los filtros o ajustando la búsqueda.',
        actions: [{ label: 'Limpiar filtros', onClick: resetRequests23Filters, variant: 'primary' }],
        colSpan: 7,
      });
      return;
    }

    const canUseNotes = canAccess('notes');
    requestsBody23.innerHTML = items
      .map((req) => {
        const userName = req.user?.firstName || req.user?.lastName
          ? `${req.user?.firstName || ''} ${req.user?.lastName || ''}`.trim()
          : req.user?.email || '';
        const userLabel = userName || '—';
        const rawUserId = req.userId;
        const safeUserLabel = safeText(userLabel);
        const safeUserId = safeText(window.CRONOX_USER_IDENTITY.format(req.user));
        const safeRequestId = escapeHtml(req.id);
        const userCell = rawUserId && req.user?.identityUid
          ? `<a class="link-btn" href="admin-user.html?id=${encodeURIComponent(rawUserId)}&uid=${encodeURIComponent(req.user.identityUid)}">${safeUserLabel}</a>`
          : safeUserLabel;
        const created = formatRelativeTime(req.createdAt);
        created.label = safeText(created.label);
        created.full = safeText(created.full);
        const remaining = typeof req.remainingMs === 'number' ? formatDuration(req.remainingMs) : '—';
        const attemptLabel = formatAttemptLabel(req.attempts ?? req.requestNumber);
        req.id = safeRequestId;
        const noteTitle = escapeHtml(
          `Solicitud 2→3 · ${req.user?.email || req.userId || req.id}`,
        );
        const noteButton = canUseNotes
          ? `<button type="button" class="note-icon-btn" data-note-target-type="circleRequest" data-note-target-id="${req.id}" data-note-title="${noteTitle}">📝</button>`
          : '<span style="color:#7b7f8f;">—</span>';
        return `<tr>
          <td>
            <div class="time-label" title="${created.full}">${created.label}</div>
            <div class="time-sub">${created.full}</div>
          </td>
          <td>${userCell}</td>
          <td>${safeUserId}</td>
          <td>${statusBadge(req.status)}</td>
          <td>${attemptLabel}</td>
          <td>${remaining}</td>
          <td>${noteButton}</td>
        </tr>`;
      })
      .join('');
  };

  const fetchRequests = async () => {
    if (!canAccess('requests')) {
      showModuleError({
        container: messageBox || statusArea,
        error: { status: 403, message: 'No autorizado', endpoint: 'admin.listCircleUpgradeRequests' },
        title: 'Sin permisos',
        isCritical: true,
        backLink: 'admin.html#usuarios',
      });
      return;
    }
    setLoading(true);
    setMessage('');
    try {
      const data = await window.CRONOX_API?.admin?.listCircleUpgradeRequests(
        buildRequestQuery(requestsState),
      );
      const meta = normalizePaginated(data, requestsState);
      requestsState.page = meta.page;
      requestsState.pageSize = meta.pageSize;
      renderRequests(meta.items || []);
      updatePagination(meta, requestsState, {
        info: requestsPageInfo,
        prev: requestsPrev,
        next: requestsNext,
        size: requestsPageSize,
      });
    } catch (error) {
      console.error('[ADMIN] Error cargando solicitudes', error);
      showModuleError({
        container: messageBox || statusArea,
        error,
        title: 'No se pudieron cargar las solicitudes',
        isCritical: true,
        retry: fetchRequests,
      });
      renderRequests([], { error: true });
    }
  };

  const fetchRequests23 = async () => {
    if (!canAccess('requests')) {
      showModuleError({
        container: messageBox23 || statusArea,
        error: { status: 403, message: 'No autorizado', endpoint: 'admin.listAutoCircleRequests' },
        title: 'Sin permisos',
        isCritical: true,
      });
      return;
    }
    setLoading23(true);
    if (messageBox23) messageBox23.innerHTML = '';
    try {
      const data = await window.CRONOX_API?.admin?.listAutoCircleRequests(
        buildRequestQuery(requests23State),
      );
      const meta = normalizePaginated(data, requests23State);
      requests23State.page = meta.page;
      requests23State.pageSize = meta.pageSize;
      renderRequests23(meta.items || []);
      updatePagination(meta, requests23State, {
        info: requestsPageInfo23,
        prev: requestsPrev23,
        next: requestsNext23,
        size: requestsPageSize23,
      });
    } catch (error) {
      console.error('[ADMIN] Error cargando solicitudes 2->3', error);
      showModuleError({
        container: messageBox23 || statusArea,
        error,
        title: 'No se pudieron cargar las solicitudes 2→3',
        isCritical: true,
        retry: fetchRequests23,
      });
      renderRequests23([], { error: true });
    }
  };

  const setDashboardValue = (el, value) => {
    if (!el) return;
    el.textContent = value ?? '—';
  };

  const extractPendingCounts = (data) => {
    const requests = data?.requests || {};
    const byType = requests.pendingByType || requests.byType || {};
    const entries = Object.entries(byType || {});
    const findCount = (pattern) => {
      const match = entries.find(([key]) => pattern.test(String(key).toLowerCase()));
      if (!match) return 0;
      const value = Number(match[1]);
      return Number.isFinite(value) ? value : 0;
    };
    const pending23 = Number(requests.pending23) || findCount(/2.*3/);
    const pending34 = Number(requests.pending34) || findCount(/3.*4/);
    return { pending23, pending34 };
  };

  const renderDashboard = (data) => {
    if (!data) return;
    setDashboardValue(totalUsers, data.users?.total ?? 0);

    if (usersByCircle) {
      const circles = Array.isArray(data.users?.byCircle) ? data.users.byCircle : [];
      circles.forEach((item) => {
        item.circle = safeText(item.circle);
        item.count = safeText(item.count);
      });
      usersByCircle.innerHTML = circles.length
        ? circles
            .map((item) => `<span class="badge">Círculo ${item.circle}: ${item.count}</span>`)
            .join('')
        : '<span class="badge">Sin datos</span>';
    }

    setDashboardValue(pendingRequestsTotal, data.requests?.pendingTotal ?? 0);
    if (pendingRequestsByType) {
      const byType = data.requests?.byType || {};
      const entries = Object.entries(byType).map(([key, value]) => [safeText(key), safeText(value)]);
      pendingRequestsByType.innerHTML = entries.length
        ? entries
            .map(([key, value]) => `<span class=\"badge\">${key}: ${value ?? 0}</span>`)
            .join('')
        : '<span class="badge">Sin datos</span>';
    }

    setDashboardValue(ordersTotal, data.orders?.total ?? 0);
    if (ordersBreakdown) {
      const today = data.orders?.today ?? 0;
      const week = data.orders?.week ?? 0;
      ordersBreakdown.textContent = `Hoy: ${today} · Semana: ${week}`;
    }

    setDashboardValue(revenueToday, formatCurrency(data.revenue?.today ?? 0));
    if (revenueMonth) {
      revenueMonth.textContent = `Mes: ${formatCurrency(data.revenue?.month ?? 0)}`;
    }

    setDashboardValue(alertLowStock, data.alerts?.lowStock ?? 0);
    setDashboardValue(alertOldRequests, data.alerts?.oldPendingRequests ?? 0);
    updateRequestBadges(extractPendingCounts(data));
  };

  const markDashboardUnavailable = (loading = false) => {
    const value = loading ? '…' : 'No disponible';
    [totalUsers, pendingRequestsTotal, ordersTotal, revenueToday, alertLowStock, alertOldRequests].forEach(element => setDashboardValue(element, value));
    [usersByCircle, pendingRequestsByType, ordersBreakdown, revenueMonth].forEach(element => { if (element) element.textContent = value; });
  };
  const fetchDashboard = async () => {
    if (dashboardMessage) dashboardMessage.innerHTML = '';
    if (setUiLoading && dashboardMessage) {
      setUiLoading(dashboardMessage, true, { title: 'Cargando Home…' });
    }
    markDashboardUnavailable(true);
    try {
      const data = await window.CRONOX_API?.admin?.getDashboard?.();
      const metrics = [data?.users?.total, data?.requests?.pendingTotal, data?.orders?.total, data?.orders?.today, data?.orders?.week, data?.revenue?.today, data?.revenue?.month, data?.alerts?.lowStock, data?.alerts?.oldPendingRequests];
      if (metrics.some(value => typeof value !== 'number' || !Number.isFinite(value))) throw new Error('La respuesta de Home está incompleta. Inténtalo de nuevo.');
      renderDashboard(data);
    } catch (error) {
      markDashboardUnavailable();
      showModuleError({
        container: dashboardMessage || statusArea,
        error,
        title: 'No se pudieron cargar los datos de Home',
        isCritical: true,
        retry: fetchDashboard,
      });
    }
  };

  const refreshPendingCounts = async () => {
    try {
      const data = await window.CRONOX_API?.admin?.getPendingCounts?.();
      updateRequestBadges(extractPendingCounts(data));
    } catch (error) {
      console.warn('[ADMIN] No se pudieron actualizar los badges de solicitudes', error);
    } finally {
      if (!document.hidden) window.dispatchEvent(new Event('cronox:statistics-refresh'));
    }
  };

  let activityLoadVersion = 0;
  const fetchActivity = async () => {
    const loadVersion = ++activityLoadVersion;
    if (!activityBody) return;
    if (!canAccess('auditLog')) {
      showModuleError({
        container: activityMessage || statusArea,
        error: { status: 403, message: 'No autorizado', endpoint: 'admin.getAuditLogs' },
        title: 'Sin permisos para auditoría',
        isCritical: false,
      });
      showEmptyTable(activityBody, {
        title: 'No autorizado',
        message: 'No tienes permisos para ver la actividad.',
        colSpan: 5,
      });
      return;
    }
    if (setUiLoading) setUiLoading(activityBody, true, { title: 'Cargando actividad…', colSpan: 5 });
    if (activityMessage) activityMessage.innerHTML = '';
    try {
      const data = await window.CRONOX_API?.admin?.getAuditLogs(
        buildActivityQuery(activityState),
      );
      if (loadVersion !== activityLoadVersion) return false;
      const meta = normalizePaginated(data, activityState);
      activityState.page = meta.page;
      activityState.pageSize = ADMIN_PAGE_SIZES.activity;
      activityState.totalPages = meta.totalPages;
      if (!meta.items || !meta.items.length) {
        showEmptyTable(activityBody, {
          title: 'Sin actividad registrada',
          message: 'No hay movimientos con estos filtros.',
          actions: [{ label: 'Limpiar filtros', onClick: resetActivityFilters, variant: 'primary' }],
          colSpan: 5,
        });
      } else {
        renderActivity(meta.items || []);
      }
      updatePagination(meta, activityState, {
        info: activityPageInfo,
        prev: activityPrev,
        next: activityNext,
      });
      return true;
    } catch (error) {
      if (loadVersion !== activityLoadVersion) return false;
      console.error('[ADMIN] Error cargando actividad', error);
      showModuleError({
        container: activityMessage || statusArea,
        error,
        title: 'No se pudo cargar la actividad',
        isCritical: false,
        retry: fetchActivity,
      });
      showEmptyTable(activityBody, {
        title: 'No se pudo cargar la actividad',
        message: 'Intenta nuevamente en unos segundos.',
        actions: [{ label: 'Reintentar', onClick: fetchActivity, variant: 'primary' }],
        colSpan: 5,
      });
      renderActivity([], { error: true });
      return false;
    }
  };

  const normalizeUsersResponse = (payload) => {
    const payloadData = payload?.data;
    const dataContainer =
      payloadData && typeof payloadData === 'object' && !Array.isArray(payloadData)
        ? payloadData
        : null;
    const items = Array.isArray(payloadData)
      ? payloadData
      : Array.isArray(dataContainer?.data)
        ? dataContainer.data
        : Array.isArray(payload?.items)
          ? payload.items
          : Array.isArray(payload?.users)
            ? payload.users
            : Array.isArray(payload)
              ? payload
              : [];
    const metaSource = payload?.meta ?? dataContainer?.meta ?? payloadData?.meta ?? payload?.data?.meta ?? {};
    const total = Number(metaSource.total ?? metaSource.count ?? payload?.total ?? items.length);
    const page = Number(metaSource.page ?? payload?.page ?? usersState.page);
    const pageSize = Number(
      metaSource.pageSize ?? metaSource.limit ?? payload?.pageSize ?? payload?.limit ?? usersState.pageSize,
    );
    const safePage = Number.isFinite(page) && page > 0 ? page : usersState.page;
    const safePageSize = Number.isFinite(pageSize) && pageSize > 0 ? pageSize : usersState.pageSize;
    const safeTotal = Number.isFinite(total) ? total : items.length;
    const totalPages = Math.max(1, Math.ceil((safeTotal || 0) / (safePageSize || 1)));
    return {
      items,
      meta: {
        page: safePage,
        pageSize: safePageSize,
        total: safeTotal,
        totalPages,
      },
    };
  };

  const mapUserRecord = (item = {}) => {
    const source = item && typeof item === 'object' ? item : {};
    const id = source.id ?? source.userId ?? source._id ?? source.uid ?? '';
    const email = source.email ?? source.mail ?? source.username ?? '';
    const phone = source.phone ?? source.phoneNumber ?? source.mobile ?? source.telefono ?? '';
    const firstName = source.firstName ?? source.first_name ?? '';
    const lastName = source.lastName ?? source.last_name ?? '';
    const displayName =
      source.name || [firstName, lastName].filter(Boolean).join(' ') || source.fullName || '';
    return {
      id,
      registrationNumber: source.registrationNumber,
      revenueCents: source.revenueCents,
      ordersCount: source.ordersCount,
      distinctProducts: source.distinctProducts,
      identityUid: source.identityUid,
      memberCode: source.memberCode,
      email,
      phone,
      displayName,
      role: source.role ?? source.userRole ?? source.type ?? '',
      accountState: source.accountState,
      circle:
        source.circle ?? source.circleLevel ?? source.userCircle ?? source.level ?? source.membershipCircle ?? '',
      createdAt: source.createdAt ?? source.created_at ?? source.created ?? source.createdOn ?? '',
    };
  };

  const updateUsersPagination = () => {
    if (!usersPageInfo) return;
    const shared = window.CRONOX_ADMIN_PAGINATION?.apply?.({
      info: usersPageInfo,
      prev: usersPrev,
      next: usersNext,
      page: usersState.page,
      pageSize: ADMIN_PAGE_SIZES.users,
      totalItems: usersState.total,
    });
    if (shared) {
      usersState.page = shared.page;
      usersState.totalPages = shared.totalPages;
      return;
    }
    const totalPages = Math.max(1, Number(usersState.totalPages) || 1);
    const currentPage = Math.min(Math.max(usersState.page, 1), totalPages);
    const totalLabel = Number.isFinite(usersState.total) ? usersState.total : 0;
    usersPageInfo.textContent = `${totalLabel} resultados · Página ${currentPage} de ${totalPages}`;
    if (usersPrev) usersPrev.disabled = currentPage <= 1;
    if (usersNext) usersNext.disabled = currentPage >= totalPages;
    const controls = usersPrev?.closest('.page-controls') || usersNext?.closest('.page-controls');
    if (controls) controls.hidden = totalPages <= 1;
  };

  const getUsersColumnCount = () => 11 + Number(window.CRONOX_BULK?.isActive('users'));

  const formatUserRole = (role) => {
    if (role === 'FRIEND') return 'Friend';
    if (role === 'SUPERADMIN') return 'Super Admin';
    if (role === 'ADMIN') return 'Admin';
    return role || '—';
  };

  const renderUsers = (items = []) => {
    if (!usersBody) return;
    const columnCount = getUsersColumnCount();
    if (!items.length) {
      usersBody.innerHTML = `<tr><td colspan="${columnCount}" class="empty">No hay usuarios para mostrar.</td></tr>`;
      return;
    }
    usersBody.innerHTML = items
      .map((item) => {
        const user = mapUserRecord(item);
        const numberLabel = Number.isSafeInteger(user.registrationNumber) && user.registrationNumber > 0
          ? String(user.registrationNumber) : '—';
        const emailLabel = user.email ? escapeHtml(user.email) : '—';
        const phoneLabel = user.phone ? escapeHtml(user.phone) : '—';
        const emailCopyButton = user.email
          ? `<button class="btn" type="button" data-copy-value="${escapeHtml(user.email)}">Copiar</button>`
          : '';
        const phoneCopyButton = user.phone
          ? `<button class="btn" type="button" data-copy-value="${escapeHtml(user.phone)}">Copiar</button>`
          : '';
        const emailCell = user.email
          ? `<div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">${emailLabel}${emailCopyButton}</div>`
          : emailLabel;
        const phoneCell = user.phone
          ? `<div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">${phoneLabel}${phoneCopyButton}</div>`
          : phoneLabel;
        const nameLabel = user.displayName ? escapeHtml(user.displayName) : '—';
        const roleLabel = escapeHtml(formatUserRole(user.role));
        const accountStateLabel = window.CRONOX_ACCOUNT_STATE.label(user.accountState);
        const circleLabel =
          user.circle != null && user.circle !== '' ? escapeHtml(String(user.circle)) : '—';
        const createdLabel = user.createdAt ? formatDateShort(user.createdAt) : '—';
        const usersHash = buildUsersHash(usersState);
        const actionLabel =
          user.id != null && user.id !== ''
            ? `<a class="btn" href="admin-user.html?id=${encodeURIComponent(user.id)}&uid=${encodeURIComponent(user.identityUid || '')}${usersHash}">Ver</a>`
            : '<button class="btn" type="button" disabled>Ver</button>';
        return `
          <tr>
            <td>${numberLabel}</td>
            <td>${escapeHtml(window.CRONOX_USER_IDENTITY.format(user))}</td>
            <td>${emailCell}</td>
            <td>${phoneCell}</td>
            <td>${nameLabel}</td>
            <td>${user.revenueCents == null ? '<span title="Faltan datos financieros fiables o un cambio de moneda histórico">No disponible</span>' : escapeHtml(new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(user.revenueCents / 100))}</td>
            <td>${roleLabel}</td>
            <td><span class="badge account-state-badge">${escapeHtml(accountStateLabel)}</span></td>
            <td>${circleLabel}</td>
            <td>${escapeHtml(createdLabel)}</td>
            <td>${actionLabel}</td>
          </tr>
        `;
      })
      .join('');
  };

  let usersLoadVersion = 0;
  const fetchUsers = async () => {
    if (!usersBody) return;
    const loadVersion = ++usersLoadVersion;
    window.CRONOX_BULK?.beforeLoad('users');
    if (!canAccess('users')) {
      showModuleError({
        container: usersMessage || statusArea,
        error: { status: 403, message: 'No autorizado', endpoint: 'admin.listUsers' },
        title: 'Sin permisos para usuarios',
        isCritical: true,
        backLink: 'admin.html#usuarios',
      });
      showEmptyTable(usersBody, {
        title: 'No autorizado',
        message: 'No tienes permisos para ver usuarios.',
        colSpan: getUsersColumnCount(),
      });
      updateUsersPagination();
      return;
    }
    if (setUiLoading) setUiLoading(usersBody, true, { title: 'Cargando usuarios…', colSpan: getUsersColumnCount() });
    if (usersMessage) usersMessage.innerHTML = '';
    try {
      const listFn = window.CRONOX_API?.admin?.getUserList ?? window.CRONOX_API?.admin?.listUsers;
      if (!listFn) {
        showApiUnavailable('No se encontró el endpoint de usuarios.');
        throw new Error('API no disponible');
      }
      const data = await listFn(buildUsersQuery(usersState));
      if (loadVersion !== usersLoadVersion) return;
      const normalized = normalizeUsersResponse(data);
      if (normalized.meta.page > normalized.meta.totalPages) { usersState.page = normalized.meta.totalPages; return fetchUsers(); }
      usersState.page = normalized.meta.page;
      usersState.pageSize = ADMIN_PAGE_SIZES.users;
      usersState.total = normalized.meta.total;
      usersState.totalPages = normalized.meta.totalPages;
      if (!normalized.items || !normalized.items.length) {
        showEmptyTable(usersBody, {
          title: 'No hay resultados con estos filtros',
          message: 'Prueba limpiando los filtros o ajustando la búsqueda.',
          actions: [{ label: 'Limpiar filtros', onClick: resetUsersFilters, variant: 'primary' }],
          colSpan: getUsersColumnCount(),
        });
      } else {
        renderUsers(normalized.items || []);
      }
      updateUsersHashState();
      updateUsersPagination();
      try {
        if (sessionStorage.getItem('cronox:admin-user-deleted') === '1') {
          sessionStorage.removeItem('cronox:admin-user-deleted');
          showToast('Usuario eliminado definitivamente. Listado actualizado.', 'success');
        }
      } catch { /* The updated list remains usable without session storage. */ }
      window.CRONOX_BULK?.page('users', normalized.items || [], normalized.meta.total);
    } catch (error) {
      console.error('[ADMIN] Error cargando usuarios', error);
      if (loadVersion !== usersLoadVersion) return;
      showModuleError({
        container: usersMessage || statusArea,
        error,
        title: 'No se pudieron cargar los usuarios',
        isCritical: true,
        retry: fetchUsers,
        backLink: 'admin.html#usuarios',
      });
      showEmptyTable(usersBody, {
        title: 'No se pudieron cargar los usuarios',
        message: 'Intenta nuevamente en unos segundos.',
        actions: [{ label: 'Reintentar', onClick: fetchUsers, variant: 'primary' }],
        colSpan: getUsersColumnCount(),
      });
      updateUsersPagination();
    }
  };

  const renderProductCardFraming = () => {
    if (!productCardFramingImage || !productCardFramingFrame) return;
    if (productCardImagePositionX) productCardImagePositionX.value = String(productCardFramingState.cardImagePositionX);
    if (productCardImagePositionY) productCardImagePositionY.value = String(productCardFramingState.cardImagePositionY);
    if (productCardImageZoom) productCardImageZoom.value = String(productCardFramingState.cardImageZoom);
    if (productCardImagePositionXValue) productCardImagePositionXValue.textContent = `${Math.round(productCardFramingState.cardImagePositionX)}%`;
    if (productCardImagePositionYValue) productCardImagePositionYValue.textContent = `${Math.round(productCardFramingState.cardImagePositionY)}%`;
    if (productCardImageZoomValue) productCardImageZoomValue.textContent = `${Number(productCardFramingState.cardImageZoom).toFixed(2)}×`;
    window.CRONOX_PRODUCT_CARD_FRAMING?.apply(productCardFramingImage, productCardFramingFrame, productCardFramingState);
  };

  const setProductCardFraming = (product = PRODUCT_CARD_FRAMING_DEFAULTS) => {
    const resolved = window.CRONOX_PRODUCT_CARD_FRAMING?.resolve(product) || { focalX: 50, focalY: 50, zoom: 1 };
    productCardFramingState.cardImagePositionX = resolved.focalX;
    productCardFramingState.cardImagePositionY = resolved.focalY;
    productCardFramingState.cardImageZoom = resolved.zoom;
    renderProductCardFraming();
  };

  const renderProductImagesPreview = (urls = []) => {
    if (!productImagesPreview) return;
    urls = urls.map(safePreviewImageUrl).filter(Boolean);
    if (productCardFramingImage) {
      if (urls[0]) {
        productCardFramingImage.src = urls[0];
        productCardFramingImage.hidden = false;
      } else {
        productCardFramingImage.removeAttribute('src');
        productCardFramingImage.hidden = true;
      }
    }
    if (!urls.length) {
      productImagesPreview.innerHTML = '<p class="empty" style="margin:0;">Sin imágenes seleccionadas.</p>';
      return;
    }

    productImagesPreview.innerHTML = urls
      .map(
        (url) => `
          <div class="image-thumb">
            <img src="${escapeHtml(url)}" alt="preview" referrerpolicy="no-referrer" />
          </div>
        `,
      )
      .join('');
  };

  const variantEditorStocks = new Map();
  const selectedSizeSystem = () => document.getElementById('productSizeSystem')?.value || 'APPAREL';
  const sizeKeysForSystem = (system = selectedSizeSystem()) =>
    window.CRONOX_SIZES?.values?.(system) || ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const captureVariantEditorStocks = () => {
    document.querySelectorAll('#productVariantStockFields [data-variant-size]').forEach((input) => {
      variantEditorStocks.set(input.dataset.variantSize, Number(input.value || 0));
    });
  };
  const renderVariantStockFields = () => {
    const container = document.getElementById('productVariantStockFields');
    if (!container) return;
    container.innerHTML = sizeKeysForSystem().map((size) => {
      const label = window.CRONOX_SIZES?.label?.(size) || size;
      const stock = variantEditorStocks.get(size) ?? 0;
      return `<div class="form-group"><label for="stock-${escapeHtml(size)}">${escapeHtml(label)}</label><input id="stock-${escapeHtml(size)}" data-variant-size="${escapeHtml(size)}" class="input" type="number" min="0" step="1" value="${stock}"></div>`;
    }).join('');
  };
  const collectVariantPayload = () => {
    captureVariantEditorStocks();
    const sizes = sizeKeysForSystem();
    return sizes.map((size) => {
      const stock = Number(variantEditorStocks.get(size) || 0);
      return { size, stockQty: Number.isFinite(stock) ? stock : 0 };
    });
  };

  const creationCategories = { selected: new Set(), names: new Map(), request: 0 };
  const creationCategoryField = document.getElementById('productCreationCategoryField');
  const creationCategoryDetails = document.getElementById('productCreationCategories');
  const creationCategoryOptions = document.getElementById('productCreationCategoryOptions');
  const creationCategoryStatus = document.getElementById('productCreationCategoryStatus');
  const creationCategoryRetry = document.getElementById('productCreationCategoryRetry');
  const compareAssignableCategories = (a, b) => String(a.name || a.slug).localeCompare(String(b.name || b.slug), 'es');
  const loadAssignableCategories = async () => {
    const api = window.CRONOX_API?.admin;
    if (typeof api?.listAllAdminCategories !== 'function') throw new Error('La API de categorías no está disponible.');
    return (await api.listAllAdminCategories()).sort(compareAssignableCategories);
  };
  const createCategoryForm = document.getElementById('createCategoryForm');
  const categoryDialog = document.getElementById('categoryEditorDialog');
  let editingCategory = null;
  let creatingCategory = false;
  const openCategoryEditor = category => {
    createCategoryForm.reset(); editingCategory = category || null;
    createCategoryForm.elements.name.value = category?.name || '';
    createCategoryForm.elements.group.value = category?.group === 'UNCLASSIFIED' ? '' : category?.group || '';
    createCategoryForm.elements.group.disabled = category?.group === 'NEW';
    createCategoryForm.elements.showInStoreFilters.checked = category?.showInStoreFilters !== false;
    createCategoryForm.querySelector('[data-category-create-status]').textContent = '';
    document.getElementById('categoryEditorTitle').textContent = category ? 'Editar categoría' : 'Crear categoría';
    categoryDialog.showModal(); window.CRONOX_ADMIN_SHELL?.capture?.(createCategoryForm);
    createCategoryForm.elements.name.focus();
  };
  document.getElementById('createCategoryBtn')?.addEventListener('click', () => openCategoryEditor(null));
  document.getElementById('cancelCategoryBtn')?.addEventListener('click', () => { if (!creatingCategory) categoryDialog.close(); });
  categoryDialog?.addEventListener('cancel', event => { if (creatingCategory) event.preventDefault(); });
  categoryDialog?.addEventListener('close', () => {
    createCategoryForm.reset(); window.CRONOX_ADMIN_SHELL?.clear?.(createCategoryForm);
    const opener = editingCategory ? document.querySelector(`[data-edit-category="${editingCategory.id}"]`) : document.getElementById('createCategoryBtn');
    if (opener?.getClientRects().length) opener.focus();
  });
  const renderCategoryManagement = () => {
    const list = document.getElementById('categoryManagementList'); if (!list) return;
    list.replaceChildren();
    for (const category of categoryAssignmentsState.categories) {
      const row = document.createElement('div'); row.className = 'category-management-row';
      const name = document.createElement('strong'); name.textContent = category.name;
      const group = document.createElement('span'); group.textContent = ({NEW:'Novedades',GARMENT:'Tipo de prenda',DROP:'Drop/colección'})[category.group] || 'Pendiente de clasificación';
      const visibility = document.createElement('span'); visibility.textContent = category.showInStoreFilters === false ? 'No se muestra en filtros' : 'Se muestra en filtros';
      const edit = document.createElement('button'); edit.type = 'button'; edit.className = 'btn'; edit.textContent = 'Editar'; edit.dataset.editCategory = category.id; edit.setAttribute('aria-label', `Editar categoría ${category.name}`); edit.addEventListener('click', () => openCategoryEditor(category));
      row.append(name,group,visibility,edit); list.append(row);
    }
  };
  createCategoryForm?.addEventListener('submit', async event => {
    event.preventDefault();
    if (creatingCategory || !canAccess('products') || !createCategoryForm.reportValidity()) return;
    const name = createCategoryForm.elements.name.value.trim().replace(/\s+/g, ' ');
    const group = createCategoryForm.elements.group.value;
    const status = createCategoryForm.querySelector('[data-category-create-status]');
    if (!name || name.length > 120 || (!['GARMENT', 'DROP'].includes(group) && editingCategory?.group !== 'NEW')) { status.textContent = 'Introduce un nombre y selecciona un grupo válido.'; return; }
    creatingCategory = true;
    const button = createCategoryForm.querySelector('[type=submit]'); button.disabled = true;
    document.getElementById('cancelCategoryBtn').disabled = true;
    status.textContent = 'Guardando categoría…';
    try {
      const payload = { name, showInStoreFilters: createCategoryForm.elements.showInStoreFilters.checked };
      if (editingCategory?.group !== 'NEW') payload.group = group;
      if (editingCategory) await window.CRONOX_API.admin.updateAdminCategory(editingCategory.id,payload);
      else await window.CRONOX_API.admin.createAdminCategory(payload);
      createCategoryForm.reset(); window.CRONOX_ADMIN_SHELL?.clear?.(createCategoryForm);
      await loadCategoryAssignments({ preserveDrafts: true }); await loadProductCategories();
      categoryDialog.close();
      setCategoryAssignmentsMessage('Categoría guardada.', 'success');
    } catch (error) { status.textContent = error.message || 'No se pudo crear la categoría.'; }
    finally { creatingCategory = false; button.disabled = false; document.getElementById('cancelCategoryBtn').disabled = false; }
  });
  const renderCreationCategoryNames = () => {
    const names = [...creationCategories.selected].map(id => creationCategories.names.get(id) || `Categoría ${id}`).sort((a, b) => a.localeCompare(b, 'es'));
    const summary = document.getElementById('productCreationCategoryNames');
    if (summary) summary.textContent = names.join(', ') || 'Sin categorías';
  };
  const loadCreationCategories = async (pending = null) => {
    const request = ++creationCategories.request;
    creationCategoryStatus.textContent = 'Cargando categorías…';
    if (!creationCategories.selected.size) document.getElementById('productCreationCategoryNames').textContent = 'Cargando categorías…';
    creationCategoryRetry.hidden = true;
    creationCategoryOptions.setAttribute('aria-busy', 'true');
    try {
      const categories = pending && typeof pending.then === 'function' ? await pending : await loadAssignableCategories();
      if (request !== creationCategories.request) return;
      creationCategoryOptions.replaceChildren();
      categories.forEach(category => creationCategories.names.set(Number(category.id), String(category.name || category.slug)));
      creationCategoryOptions.append(window.CRONOX_CATEGORY_CONTROLS.render(categories, creationCategories.selected, selected => {
        creationCategories.selected = selected; renderCreationCategoryNames();
      }));
      creationCategoryStatus.textContent = categories.length ? '' : 'No hay categorías disponibles. Puedes crear el producto sin categorías.';
      renderCreationCategoryNames();
    } catch {
      if (request !== creationCategories.request) return;
      creationCategoryStatus.textContent = 'No se pudieron cargar las categorías. Reintenta o crea el producto sin categorías si no has seleccionado ninguna.';
      if (!creationCategories.selected.size) document.getElementById('productCreationCategoryNames').textContent = 'No se pudieron cargar las categorías';
      creationCategoryRetry.hidden = false;
    } finally {
      if (request === creationCategories.request) creationCategoryOptions.setAttribute('aria-busy', 'false');
    }
  };
  creationCategoryRetry?.addEventListener('click', loadCreationCategories);
  creationCategoryDetails?.addEventListener('keydown', event => {
    if (event.key === 'Escape' && creationCategoryDetails.open) {
      event.preventDefault(); event.stopPropagation(); creationCategoryDetails.open = false;
      creationCategoryDetails.querySelector('summary').focus();
    }
  });
  document.addEventListener('click', event => {
    if (creationCategoryDetails?.open && !creationCategoryDetails.contains(event.target)) creationCategoryDetails.open = false;
  });

  const resetProductForm = () => {
    editingProductId = null;
    cachedProductImages = [];
    productForm?.reset();
    document.getElementById('productLastUnits')?.setCustomValidity('');
    const formMessage = document.getElementById('productFormMessage');
    if (formMessage) { formMessage.textContent = ''; formMessage.hidden = true; }
    creationCategories.request++;
    creationCategories.selected.clear(); creationCategories.names.clear();
    if (creationCategoryDetails) creationCategoryDetails.open = false;
    creationCategoryOptions?.replaceChildren();
    renderCreationCategoryNames();
    variantEditorStocks.clear();
    const sizeSystemInput = document.getElementById('productSizeSystem');
    if (sizeSystemInput) sizeSystemInput.value = 'APPAREL';
    renderVariantStockFields();
    window.CRONOX_PRODUCT_GALLERY?.reset?.();
    setProductCardFraming();
    renderProductImagesPreview([]);
    if (productModalTitle) productModalTitle.textContent = 'Crear producto';
    productSubmitInFlight = false;
    productCreateIdempotencyKey = '';
    if (productSubmitBtn) {
      productSubmitBtn.disabled = false;
      productSubmitBtn.textContent = 'Crear producto';
    }
  };

  let productCategoriesLoading = false;
  const categoryLoadStatus = document.getElementById('productCategoryStatus');
  const categoryLoadRetry = document.getElementById('productCategoryRetry');
  const loadProductCategories = async () => {
    if (!productCategory || productCategoriesLoading) return;
    productCategoriesLoading = true;
    productCategory.disabled = true;
    productCategory.setAttribute('aria-busy', 'true');
    categoryLoadStatus.textContent = 'Cargando categorías…';
    categoryLoadRetry.hidden = true;
    try {
      const options = await window.CRONOX_API.getAllCategories();
      const currentValue = productCategory.value;
      productCategory.innerHTML = '<option value="">Todas</option>';
      options.forEach((category) => {
        const option = document.createElement('option');
        option.value = String(category.id);
        option.textContent = category.name || category.slug || `Categoría ${category.id}`;
        productCategory.appendChild(option);
      });
      if (currentValue) {
        productCategory.value = currentValue;
      }
      productCategory.disabled = false;
      categoryLoadStatus.textContent = options.length ? '' : 'No hay categorías activas.';
    } catch (error) {
      console.warn('[ADMIN] No se pudieron cargar categorías', error);
      categoryLoadStatus.textContent = 'No se pudieron cargar todas las categorías. Reintenta la carga.';
      categoryLoadRetry.hidden = false;
    } finally {
      productCategoriesLoading = false;
      productCategory.setAttribute('aria-busy', 'false');
    }
  };
  categoryLoadRetry?.addEventListener('click', loadProductCategories);

  const getProductsColumnCount = () => 7 + Number(window.CRONOX_BULK?.isActive('products'));
  let productsLoadVersion = 0;
  const fetchProducts = async () => {
    if (!productsBody) return;
    const loadVersion = ++productsLoadVersion;
    window.CRONOX_BULK?.beforeLoad('products');
    if (!canAccess('products')) {
      showModuleError({
        container: productsMessage || statusArea,
        error: { status: 403, message: 'No autorizado', endpoint: 'admin.listAdminProducts' },
        title: 'Sin permisos para productos',
        isCritical: false,
      });
      showEmptyTable(productsBody, {
        title: 'No autorizado',
        message: 'No tienes permisos para ver productos.',
        colSpan: getProductsColumnCount(),
      });
      return;
    }
    if (setUiLoading) setUiLoading(productsBody, true, { title: 'Cargando productos…', colSpan: getProductsColumnCount() });
    setScopedMessage(productsMessage, '');
    try {
      const data = await window.CRONOX_API.admin.listAdminProducts(
        { ...buildProductQuery(productsState), view: 'summary' },
      );
      const meta = normalizePaginated(data, productsState);
      if (loadVersion !== productsLoadVersion) return;
      if (meta.page > meta.totalPages) { productsState.page = meta.totalPages; return fetchProducts(); }
      productsState.page = meta.page;
      productsState.pageSize = ADMIN_PAGE_SIZES.products;
      productsState.totalPages = meta.totalPages;
      if (!meta.items || !meta.items.length) {
        showEmptyTable(productsBody, {
          title: 'No hay resultados con estos filtros',
          message: 'Prueba limpiando los filtros o ajustando la búsqueda.',
          actions: [{ label: 'Limpiar filtros', onClick: resetProductsFilters, variant: 'primary' }],
          colSpan: getProductsColumnCount(),
        });
      } else {
        renderProducts(meta.items || []);
      }
      updatePagination(meta, productsState, {
        info: productsPageInfo,
        prev: productsPrev,
        next: productsNext,
      });
      window.CRONOX_BULK?.page('products', meta.items || [], meta.totalItems);
      return true;
    } catch (error) {
      console.error('[ADMIN] Error cargando productos', error);
      if (loadVersion !== productsLoadVersion) return;
      showModuleError({
        container: productsMessage || statusArea,
        error,
        title: 'No se pudieron cargar los productos',
        isCritical: false,
        retry: fetchProducts,
      });
      showEmptyTable(productsBody, {
        title: 'No se pudieron cargar los productos',
        message: 'Intenta nuevamente en unos segundos.',
        actions: [{ label: 'Reintentar', onClick: fetchProducts, variant: 'primary' }],
        colSpan: getProductsColumnCount(),
      });
      return false;
    }
  };

  const assignedCategoryIds = (product) => {
    if (!Array.isArray(product?.categories)) return [];
    return product.categories
      .map((assignment) => Number(assignment?.categoryId ?? assignment?.category?.id ?? assignment?.id))
      .filter((id) => Number.isInteger(id) && id > 0);
  };

  const loadAllAdminPages = async (loader, pageSize = 100) => {
    const items = [];
    let page = 1;
    let pageCount = 1;
    do {
      const response = await loader({ page, limit: pageSize });
      const pageItems = Array.isArray(response?.items)
        ? response.items
        : Array.isArray(response)
          ? response
          : [];
      items.push(...pageItems);
      pageCount = Number(
        response?.totalPages ?? response?.meta?.pageCount ?? response?.meta?.totalPages ?? 1,
      );
      page += 1;
    } while (page <= pageCount && page <= 1000);
    return items;
  };

  const populateCategoryAssignmentFilter = () => {
    if (!categoryFilterOptions) return;
    const availableIds = new Set(
      categoryAssignmentsState.categories.map((category) => Number(category.id)),
    );
    categoryAssignmentsState.selectedFilterCategoryIds.forEach((categoryId) => {
      if (!availableIds.has(categoryId)) {
        categoryAssignmentsState.selectedFilterCategoryIds.delete(categoryId);
      }
    });
    categoryFilterOptions.innerHTML = categoryAssignmentsState.categories
      .map((category) => {
        const categoryId = Number(category.id);
        const checked = categoryAssignmentsState.selectedFilterCategoryIds.has(categoryId);
        return `
          <label class="category-filter-checkbox">
            <input type="checkbox" value="${categoryId}" ${checked ? 'checked' : ''}>
            <span>${safeText(category.name || category.slug)}${category.isActive ? '' : ' (inactiva)'}</span>
          </label>`;
      })
      .join('');
    updateCategoryFilterSummary();
  };

  const updateCategoryFilterSummary = () => {
    if (!categoryFilterSummary) return;
    const selectedIds = categoryAssignmentsState.selectedFilterCategoryIds;
    if (selectedIds.size === 0) {
      categoryFilterSummary.textContent = 'Todas las categorías';
    } else if (selectedIds.size === 1) {
      const selectedId = selectedIds.values().next().value;
      const category = categoryAssignmentsState.categories.find(
        (item) => Number(item.id) === selectedId,
      );
      categoryFilterSummary.textContent = category?.name || category?.slug || '1 categoría seleccionada';
    } else {
      categoryFilterSummary.textContent = `${selectedIds.size} categorías seleccionadas`;
    }
    if (categoryFilterClear) {
      categoryFilterClear.disabled = selectedIds.size === 0;
    }
  };

  const setCategoryFilterOpen = (isOpen, focusToggle = false) => {
    if (!categoryFilterToggle || !categoryFilterPanel) return;
    categoryFilterToggle.setAttribute('aria-expanded', String(isOpen));
    categoryFilterPanel.hidden = !isOpen;
    if (isOpen) {
      const firstCheckbox = categoryFilterOptions?.querySelector('input[type="checkbox"]');
      firstCheckbox?.focus();
    } else if (focusToggle) {
      categoryFilterToggle.focus();
    }
  };

  const getFilteredCategoryProducts = () => {
    const query = String(categoryProductSearch?.value || '').trim().toLowerCase();
    const selectedCategoryIds = categoryAssignmentsState.selectedFilterCategoryIds;
    const assignmentState = categoryAssignmentFilter?.value || '';
    const activeState = categoryProductStatusFilter?.value || '';

    return categoryAssignmentsState.products.filter((product) => {
      const ids = assignedCategoryIds(product);
      if (
        selectedCategoryIds.size > 0 &&
        !Array.from(selectedCategoryIds).every((categoryId) => ids.includes(categoryId))
      ) return false;
      if (assignmentState === 'assigned' && ids.length === 0) return false;
      if (assignmentState === 'unassigned' && ids.length > 0) return false;
      if (activeState === 'active' && !product.isActive) return false;
      if (activeState === 'inactive' && product.isActive) return false;
      if (!query) return true;
      const skus = Array.isArray(product.variants)
        ? product.variants.map((variant) => variant?.sku || '').join(' ')
        : '';
      const haystack = `${product.id ?? ''} ${product.name || ''} ${product.slug || ''} ${skus}`.toLowerCase();
      return haystack.includes(query);
    });
  };

  const renderCategoryAssignments = () => {
    if (!categoryAssignmentList) return;
    const products = getFilteredCategoryProducts();
    if (!products.length) {
      categoryAssignmentList.innerHTML = `
        <div class="empty-state">
          <strong>No hay productos que coincidan.</strong>
          <span>Prueba otra búsqueda o cambia los filtros.</span>
        </div>`;
      return;
    }

    categoryAssignmentList.innerHTML = products
      .map((product) => {
        const productId = Number(product.id);
        const selectedIds = new Set(assignedCategoryIds(product));
        const totalStock = Array.isArray(product.variants)
          ? product.variants.reduce(
              (sum, variant) => sum + (Number(variant?.stockQty ?? variant?.stock ?? 0) || 0),
              0,
            )
          : 0;
        const primaryImage = safeImageUrl(
          product.imageUrl ||
            (Array.isArray(product.images) ? product.images.find((image) => image?.isPrimary)?.url || product.images[0]?.url : ''),
        );
        const isSaving = categoryAssignmentsState.saving.has(productId);
        const assignedLabels = categoryAssignmentsState.categories
          .filter((category) => selectedIds.has(Number(category.id)))
          .map((category) => `<span class="chip">${safeText(category.name || category.slug)}</span>`)
          .join('');
        const checkboxes = categoryAssignmentsState.categories.length > 0;

        return `
          <article class="category-assignment-card" data-category-product-id="${productId}">
            <div class="category-product">
              <div class="category-product__image-frame">
                ${primaryImage
                  ? `<img class="category-product__image" src="${escapeHtml(primaryImage)}" alt="${safeText(product.name, 'Producto')}" loading="lazy" referrerpolicy="no-referrer">`
                  : '<span class="category-product__image-fallback">Sin imagen</span>'}
              </div>
              <div class="category-product__details">
                <h3 class="category-product__name">${safeText(product.name)}</h3>
                <span class="category-product__meta">ID ${productId} · ${safeText(product.slug)}</span>
                <span class="category-product__meta">${product.isActive ? 'Activo' : 'Inactivo'} · Stock ${totalStock}</span>
              </div>
            </div>
            <div class="category-assignment-editor">
              <div>
                <strong>Categorías asignadas</strong>
                <div class="category-current">${assignedLabels || '<span class="category-current__empty">Sin categorías</span>'}</div>
              </div>
              <div class="category-checkboxes" role="group" aria-label="Categorías del producto ${safeText(product.name)}">
                <div data-category-controls></div>
              </div>
              <div class="category-assignment-actions">
                <span class="category-save-status" aria-live="polite">${isSaving ? 'Guardando cambios…' : ''}</span>
                <button class="btn primary" type="button" data-save-product-categories="${productId}" ${isSaving || !checkboxes ? 'disabled' : ''}>
                  ${isSaving ? 'Guardando…' : 'Guardar cambios'}
                </button>
              </div>
            </div>
          </article>`;
      })
      .join('');
    categoryAssignmentList.querySelectorAll('[data-category-product-id]').forEach(card => {
      const product = categoryAssignmentsState.products.find(p => Number(p.id) === Number(card.dataset.categoryProductId));
      card.querySelector('[data-category-controls]').append(window.CRONOX_CATEGORY_CONTROLS.render(categoryAssignmentsState.categories, categoryAssignmentsState.drafts.get(Number(product.id)) || assignedCategoryIds(product), selected => categoryAssignmentsState.drafts.set(Number(product.id), selected), categoryAssignmentsState.saving.has(Number(product.id))));
    });
  };

  window.CRONOX_CATEGORY_ASSIGNMENTS = {
    hasUnsavedChanges: () => [...categoryAssignmentsState.drafts].some(([id, selected]) => JSON.stringify([...selected].sort((a,b)=>a-b)) !== JSON.stringify(assignedCategoryIds(categoryAssignmentsState.products.find(p=>Number(p.id)===id)).sort((a,b)=>a-b))),
    discard: () => { categoryDialog?.close(); categoryAssignmentsState.drafts.clear(); renderCategoryAssignments(); },
  };
  const loadCategoryAssignments = async ({ preserveDrafts = false } = {}) => {
    if (!preserveDrafts) categoryAssignmentsState.drafts.clear();
    if (!categoryAssignmentList || !canAccess('products')) return;
    categoryAssignmentList.innerHTML = '<div class="empty-state"><strong>Cargando productos y categorías…</strong></div>';
    setCategoryAssignmentsMessage('Cargando clasificación de productos…');
    try {
      const adminApi = window.CRONOX_API?.admin;
      if (
        typeof adminApi?.listAllAdminCategories !== 'function' ||
        typeof adminApi?.listAdminProducts !== 'function'
      ) {
        throw new Error('La API de clasificación de productos no está disponible.');
      }
      const [categories, products] = await Promise.all([
        loadAssignableCategories(),
        loadAllAdminPages((query) => adminApi.listAdminProducts(query)),
      ]);
      categoryAssignmentsState.categories = categories;
      categoryAssignmentsState.products = products;
      categoryAssignmentsState.loaded = true;
      renderCategoryManagement();
      populateCategoryAssignmentFilter();
      setCategoryAssignmentsMessage('Clasificación cargada.', 'success', true);
      renderCategoryAssignments();
    } catch (error) {
      console.error('[ADMIN] Error cargando clasificación de productos', error);
      categoryAssignmentsState.loaded = false;
      setCategoryAssignmentsMessage(
        'No se pudieron cargar los productos y sus categorías. Inténtalo de nuevo.',
        'error',
      );
      categoryAssignmentList.innerHTML = `
        <div class="empty-state">
          <strong>No se pudo cargar la clasificación.</strong>
          <button class="btn primary" type="button" data-retry-category-assignments>Reintentar</button>
        </div>`;
    }
  };

  const saveProductCategories = async (productId, card) => {
    if (
      !Number.isInteger(productId) ||
      categoryAssignmentsState.saving.has(productId) ||
      !card
    ) return;
    const product = categoryAssignmentsState.products.find((item) => Number(item.id) === productId);
    if (!product) return;
    const previousIds = assignedCategoryIds(product);
    // Includes unclassified associations even though they have no fourth column.
    const selectedIds = [...(categoryAssignmentsState.drafts.get(productId) || new Set(previousIds))];

    categoryAssignmentsState.saving.add(productId);
    renderCategoryAssignments();
    try {
      const updateAssignments = window.CRONOX_API?.admin?.updateProductCategories;
      if (typeof updateAssignments !== 'function') {
        throw new Error('La API para guardar categorías no está disponible.');
      }
      const updated = await updateAssignments(productId, selectedIds);
      const index = categoryAssignmentsState.products.findIndex(
        (item) => Number(item.id) === productId,
      );
      if (index >= 0 && updated) {
        categoryAssignmentsState.products[index] = updated;
      }
      setCategoryAssignmentsMessage(
        `Categorías de “${product.name || product.slug}” guardadas correctamente.`,
        'success',
        true,
      );
      categoryAssignmentsState.drafts.delete(productId);
      showToast('Categorías actualizadas correctamente.');
    } catch (error) {
      product.categories = previousIds.map((categoryId) => ({ categoryId }));
      console.error('[ADMIN] Error guardando categorías', error);
      setCategoryAssignmentsMessage(
        `No se pudieron guardar las categorías de “${product.name || product.slug}”. Las selecciones siguen disponibles para reintentar.`,
        'error',
      );
    } finally {
      categoryAssignmentsState.saving.delete(productId);
      renderCategoryAssignments();
    }
  };

  const renderProducts = (items = []) => {
    if (!productsBody) return;
    if (!items.length) {
      showEmptyTable(productsBody, {
        title: 'No hay resultados con estos filtros',
        message: 'Prueba limpiando los filtros o ajustando la búsqueda.',
        actions: [{ label: 'Limpiar filtros', onClick: resetProductsFilters, variant: 'primary' }],
        colSpan: getProductsColumnCount(),
      });
      return;
    }

    renderedProducts.clear();
    items.forEach((product) => renderedProducts.set(Number(product.id), product));
    productsBody.innerHTML = items
      .map((product) => {
        const totalStock = Array.isArray(product.variants)
          ? product.variants.reduce((acc, variant) => acc + (Number(variant.stockQty ?? variant.stock ?? 0) || 0), 0)
          : 0;
        const primaryImage =
          product.imageUrl ||
          (Array.isArray(product.images) && product.images.length ? product.images[0].url : '');
        const activeLabel = product.isActive ? 'Activo' : 'Inactivo';
        const created = formatRelativeTime(product.createdAt);
        const safePrimaryImage = safeImageUrl(primaryImage);
        const productName = safeText(product.name, '');
        const productSlug = safeText(product.slug, '');
        const collection = safeText(product.collection);
        const productId = escapeHtml(product.id);
        created.label = safeText(created.label);
        created.full = safeText(created.full);
        product.collection = collection;
        return `
          <tr data-product-row="${productId}">
            <td>
              <div style="display:flex; align-items:center; gap:10px;">
                <span class="product-editor-thumbnail">
                  ${safePrimaryImage
                    ? `<img class="product-editor-thumbnail__image" data-product-thumbnail="${productId}" alt="${productName}" loading="lazy" decoding="async" referrerpolicy="no-referrer" />`
                    : '<span class="product-editor-thumbnail__fallback">Sin imagen</span>'}
                </span>
                <div>
                  <div style="font-weight:600;">${productName}</div>
                  <div style="color:#8e93a4; font-size:0.9rem;">${productSlug}</div>
                </div>
              </div>
            </td>
            <td>${formatMoney(product.price)}</td>
            <td>${product.collection || '—'}</td>
            <td data-product-status>${activeLabel}</td>
            <td>${totalStock}</td>
            <td>
              <div class="time-label" title="${created.full}">${created.label}</div>
              <div class="time-sub">${created.full}</div>
            </td>
            <td>
              <div class="actions">
                <button class="btn" type="button" data-edit-product="${productId}">Editar</button>
                <button class="btn" type="button" data-toggle-product="${productId}" data-current-active="${Boolean(product.isActive)}">${product.isActive ? 'Desactivar' : 'Activar'}</button>
                <button class="btn danger" type="button" data-delete-product="${productId}">Eliminar</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
    productsBody.querySelectorAll('[data-product-thumbnail]').forEach(image => {
      const product = renderedProducts.get(Number(image.dataset.productThumbnail));
      if (window.CRONOX_IMAGES) window.CRONOX_IMAGES.applyProduct(image, product, 'small');
      else image.src = safeImageUrl(product?.imageUrl || product?.images?.[0]?.url);
    });
  };

  const onProductThumbnailError = (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.classList.contains('product-editor-thumbnail__image')) return;
    const frame = image.closest('.product-editor-thumbnail');
    if (!frame) return;
    frame.innerHTML = '<span class="product-editor-thumbnail__fallback">Sin imagen</span>';
  };

  let productOpenVersion = 0;
  window.addEventListener('cronox:admin-edit-product', event => {
    if (canAccess('products') && currentSectionId === 'section-favorites' && Number.isInteger(event.detail?.id) && event.detail.id > 0) void openProductModal(event.detail.id);
  });
  const fillEditionProduct = async product => {
          creationCategories.selected = new Set(assignedCategoryIds(product));
          await loadCreationCategories();
          const priceInput = document.getElementById('productPrice');
          const nameInput = document.getElementById('productName');
          const descInput = document.getElementById('productDescription');
          const collectionInput = document.getElementById('productCollection');
          const searchKeywordsInput = document.getElementById('productSearchKeywords');
          const isActiveInput = document.getElementById('productIsActive');

          if (nameInput) nameInput.value = product.name || '';
          if (descInput) descInput.value = product.description || '';
          if (collectionInput) collectionInput.value = product.collection || '';
          if (searchKeywordsInput) {
            searchKeywordsInput.value = Array.isArray(product.searchKeywords)
              ? product.searchKeywords.join(', ')
              : '';
          }
          if (priceInput) priceInput.value = Number(product.price || 0) / 100;
          const lastUnitsInput = document.getElementById('productLastUnits');
          if (lastUnitsInput) lastUnitsInput.value = product.lastUnitsThreshold ?? '';
          const costInput = document.getElementById('productCost');
          if (costInput) costInput.value = product.privateCost?.unitCostCents == null ? '' : (product.privateCost.unitCostCents / 100).toFixed(2);
          if (isActiveInput) isActiveInput.checked = Boolean(product.isActive);
          if (productCardFramingName) productCardFramingName.textContent = product.name || 'PRODUCTO';
          if (productCardFramingPrice) {
            productCardFramingPrice.textContent = `${(Number(product.price || 0) / 100).toFixed(2).replace('.', ',')} €`;
          }
          setProductCardFraming(product);

          cachedProductImages = Array.isArray(product.images)
            ? product.images.filter((img) => img?.isActive !== false).map((img) => safeImageUrl(img?.url)).filter(Boolean)
            : [];
          window.CRONOX_PRODUCT_GALLERY?.load?.(product);
          const primary = window.CRONOX_IMAGES?.resolveProduct(product, 'quick')?.src || window.CRONOX_PRODUCT_GALLERY?.primaryUrl?.();
          renderProductImagesPreview([primary].filter(Boolean));

          const sizeSystemInput = document.getElementById('productSizeSystem');
          if (sizeSystemInput) sizeSystemInput.value = product.sizeSystem || 'APPAREL';
          variantEditorStocks.clear();
          (Array.isArray(product.variants) ? product.variants : []).forEach((variant) => {
            const size = window.CRONOX_SIZES?.key?.(variant.size) || String(variant.size || '').toUpperCase();
            if (size) variantEditorStocks.set(size, variant.stockQty ?? variant.stock ?? 0);
          });
          renderVariantStockFields();
  };

  const openProductModal = async (productId = null) => {
    const request = ++productOpenVersion;
    const section = currentSectionId;
    const current = () => request === productOpenVersion && section === currentSectionId;
    resetProductForm();
    editingProductId = productId;

    if (!productModal) return;
    if (creationCategoryField) creationCategoryField.hidden = false;
    if (!productId) { void loadCreationCategories(); window.CRONOX_EDITIONS?.reset(); }

    if (productId) {
      if (productModalTitle) productModalTitle.textContent = 'Editar producto';
      if (productSubmitBtn) productSubmitBtn.textContent = 'Guardar cambios';
      try {
        const pendingCategories = loadAssignableCategories();
        pendingCategories.catch(() => {}); // loadCreationCategories presents the retry on failure.
        const product = window.CRONOX_EDITIONS ? await window.CRONOX_EDITIONS.load(productId) : await window.CRONOX_API?.admin?.getAdminProduct(productId);
        if (!current()) return;
        if (product) {
          await fillEditionProduct(product);
        }
      } catch (error) {
        if (!current()) return;
        console.error('[ADMIN] Error obteniendo producto', error);
        setScopedMessage(productsMessage, 'No se pudo cargar el producto.', 'error');
        return;
      }
    }

    window.CRONOX_ADMIN_SHELL?.capture?.(productForm, () => JSON.stringify({
      gallery: window.CRONOX_PRODUCT_GALLERY?.serialize?.() || [], framing: productCardFramingState,
      categoryIds: [...creationCategories.selected].sort((a, b) => a - b),
    }));
    toggleModal(productModal, true);
    window.CRONOX_EDITIONS?.capture();
  };

  window.CRONOX_PRODUCT_EDITOR = {
    fill: fillEditionProduct,
    save: () => submitProduct(),
    fingerprint: () => JSON.stringify({ fields:[...new FormData(productForm)], stock:collectVariantPayload(), gallery:window.CRONOX_PRODUCT_GALLERY?.serialize?.() || [], categories:[...creationCategories.selected], framing:productCardFramingState }),
  };

  const uploadProductImages = async (files) => {
    if (!files || !files.length) return [];
    try {
      const response = await window.CRONOX_API?.admin?.uploadProductImages(files);
      if (Array.isArray(response?.images) || Array.isArray(response?.urls)) {
        const uploaded = Array.isArray(response?.images)
          ? response.images
          : response.urls.map((url) => ({ url }));
        if (response.failures) {
          window.CRONOX_PRODUCT_GALLERY?.notify?.(
            `${response.urls.length} imagen${response.urls.length === 1 ? '' : 'es'} subida${response.urls.length === 1 ? '' : 's'}; ${response.failures} no se pudo subir.`,
            true,
          );
        }
        if (!response.urls.length && response.failures) {
          throw new Error('No se pudo subir ninguna de las imágenes seleccionadas.');
        }
        return uploaded.map((image) => ({ ...image, url: safeImageUrl(image?.url) })).filter((image) => image.url);
      }
    } catch (error) {
      console.error('[ADMIN] Error subiendo imágenes', error);
      if (error?.status === 413 || error?.statusCode === 413) {
        throw new Error(PRODUCT_IMAGE_TOO_LARGE_MESSAGE);
      }
      throw new Error(error?.message || 'No se pudieron subir las imágenes');
    }
    return [];
  };

  const validateProductImages = (files = []) => {
    if (files.some((file) => file.size > MAX_PRODUCT_IMAGE_BYTES)) {
      return PRODUCT_IMAGE_TOO_LARGE_MESSAGE;
    }
    if (files.length > MAX_PRODUCT_IMAGE_COUNT) {
      return `Se pueden subir como máximo ${MAX_PRODUCT_IMAGE_COUNT} imágenes.`;
    }
    if (files.some((file) => !ALLOWED_PRODUCT_IMAGE_TYPES.has(file.type))) {
      return 'Solo se permiten imágenes JPEG, PNG o WebP.';
    }
    return '';
  };

  const submitProduct = async (event) => {
    event?.preventDefault();
    if (!productForm || productSubmitInFlight) return;
    const formMessage = document.getElementById('productFormMessage');
    if (formMessage) { formMessage.textContent = ''; formMessage.hidden = true; }
    const costText = String(new FormData(productForm).get('unitCost') || '').trim();
    const lastUnitsText = String(new FormData(productForm).get('lastUnitsThreshold') ?? '').trim();
    if (document.getElementById('productLastUnits')?.validity.badInput || (lastUnitsText && (!/^\d+$/.test(lastUnitsText) || Number(lastUnitsText) > 2147483647))) {
      const input = document.getElementById('productLastUnits');
      input?.setCustomValidity('Introduce un número entero entre 0 y 2147483647, o deja el campo vacío.');
      input?.reportValidity();
      input?.addEventListener('input', () => input.setCustomValidity(''), { once: true });
      return;
    }
    if (costText && !/^\d+(?:\.\d{1,2})?$/.test(costText)) {
      const input = document.getElementById('productCost');
      input?.setCustomValidity('Introduce un coste válido con un máximo de dos decimales.');
      input?.reportValidity();
      input?.addEventListener('input', () => input.setCustomValidity(''), { once: true });
      return;
    }
    const [costWhole, costFraction = ''] = costText.split('.');
    const unitCostCents = costText ? Number(costWhole) * 100 + Number(costFraction.padEnd(2, '0')) : null;
    productSubmitInFlight = true;
    window.CRONOX_EDITIONS?.setSaving(true);
    if (productSubmitBtn) {
      productSubmitBtn.disabled = true;
      productSubmitBtn.textContent = editingProductId ? 'Guardando…' : 'Creando…';
    }

    const formData = new FormData(productForm);
    const priceValue = Number(formData.get('price') || 0);
    const priceCents = Number.isFinite(priceValue) ? Math.round(priceValue * 100) : 0;
    const searchKeywords = String(formData.get('searchKeywords') || '')
      .split(',')
      .map((keyword) => keyword.trim())
      .filter(Boolean);
    const payload = {
      name: formData.get('name') || '',
      categoryIds: [...creationCategories.selected],
      description: formData.get('description') || '',
      collection: formData.get('collection') || '',
      searchKeywords: [...new Set(searchKeywords)],
      price: priceCents,
      unitCostCents,
      lastUnitsThreshold: lastUnitsText ? Number(lastUnitsText) : null,
      isActive: productForm.querySelector('#productIsActive')?.checked ?? true,
      sizeSystem: selectedSizeSystem(),
      variants: collectVariantPayload(),
      cardImagePositionX: productCardFramingState.cardImagePositionX,
      cardImagePositionY: productCardFramingState.cardImagePositionY,
      cardImageZoom: productCardFramingState.cardImageZoom,
    };

    let imageUrls = [];
    const files = productImagesInput?.files ? Array.from(productImagesInput.files) : [];
    let saveConfirmed = false;
    try {
      if (editingProductId && window.CRONOX_EDITIONS?.selected() && typeof window.CRONOX_PRODUCT_GALLERY?.serialize !== 'function') throw new Error('No se pudo cargar la galería. Recarga el editor antes de guardar para conservar sus imágenes.');
      const imageValidationMessage = validateProductImages(files);
      if (imageValidationMessage) {
        throw new Error(imageValidationMessage);
      }
      if (files.length) {
        imageUrls = await uploadProductImages(files);
        window.CRONOX_PRODUCT_GALLERY?.addUploaded?.(imageUrls);
        cachedProductImages = window.CRONOX_PRODUCT_GALLERY?.serialize?.().filter((image) => image.isActive).map((image) => image.url) || [...imageUrls];
        if (productImagesInput) productImagesInput.value = '';
      } else if (!editingProductId) {
        imageUrls = window.CRONOX_PRODUCT_GALLERY?.serialize?.().filter((image) => image.isActive).map((image) => image.url) || cachedProductImages;
      }

      const galleryImages = window.CRONOX_PRODUCT_GALLERY?.serialize?.() || [];
      if (editingProductId) {
        payload.galleryImages = galleryImages;
        payload.expectedUpdatedAt = window.CRONOX_PRODUCT_GALLERY?.expectedUpdatedAt?.();
      } else if (galleryImages.length) {
        payload.images = galleryImages
          .filter((image) => image.isActive)
          .map(({ url, storageKey, mimeType, fileSize, width, height, variants, alt, sortOrder, isPrimary, galleryPositionX, galleryPositionY, galleryZoom, galleryFit }) => ({
            url, storageKey, mimeType, fileSize, width, height, variants, alt, sortOrder, isPrimary, galleryPositionX, galleryPositionY, galleryZoom, galleryFit,
          }));
      } else if (imageUrls.length) {
        payload.imageUrls = imageUrls;
      }

      if (editingProductId) {
        if (window.CRONOX_EDITIONS?.selected()) {
          if (await window.CRONOX_EDITIONS.save(payload) !== true) return false;
          saveConfirmed = true;
          const refreshed = await fetchProducts();
          setScopedMessage(productsMessage, refreshed ? 'Producto actualizado correctamente.' : 'Producto actualizado correctamente. No se pudo actualizar la lista; vuelve a cargarla.', refreshed ? 'success' : 'error');
          return true;
        }
        await window.CRONOX_API.admin.updateAdminProduct(editingProductId, payload);
      } else {
        if (!productCreateIdempotencyKey) {
          productCreateIdempotencyKey = window.crypto?.randomUUID?.() ||
            `product-${Date.now()}-${Math.random().toString(36).slice(2)}`;
        }
        await window.CRONOX_API.admin.createAdminProduct(payload, productCreateIdempotencyKey);
      }
      saveConfirmed = true;
      const savedMessage = editingProductId ? 'Producto actualizado correctamente.' : 'Producto creado correctamente.';
      window.CRONOX_ADMIN_SHELL?.clear(productForm);
      toggleModal(productModal, false);
      const refreshed = await fetchProducts();
      setScopedMessage(productsMessage, refreshed ? savedMessage : `${savedMessage} No se pudo actualizar la lista; vuelve a cargarla.`, refreshed ? 'success' : 'error');
      return true;
    } catch (error) {
      console.error('[ADMIN] Error guardando producto', error);
      if (error?.productSaved) saveConfirmed = true;
      const message = saveConfirmed ? 'El producto se ha guardado, pero no se pudo actualizar la lista. Vuelve a cargarla.' : error?.payload?.message || error?.message || 'No se pudo guardar el producto.';
      setScopedMessage(productsMessage, message, 'error');
      if (formMessage && !saveConfirmed) { formMessage.textContent = Array.isArray(message) ? message.join(' ') : message; formMessage.hidden = false; }
    } finally {
      window.CRONOX_EDITIONS?.setSaving(false);
      if (productModal?.classList.contains('show')) {
        productSubmitInFlight = false;
        if (productSubmitBtn) {
          productSubmitBtn.disabled = false;
          productSubmitBtn.textContent = editingProductId ? 'Guardar cambios' : 'Crear producto';
        }
      }
    }
  };

  const setProductRowBusy = (productId, busy) => {
    const row = productsBody?.querySelector(`[data-product-row="${productId}"]`);
    row?.querySelectorAll('button').forEach((button) => { button.disabled = busy; });
  };

  const toggleProductActive = async (productId, button) => {
    if (!productId || productActionsInFlight.has(productId)) return;
    const isActive = button?.dataset.currentActive === 'true';
    productActionsInFlight.add(productId);
    setProductRowBusy(productId, true);
    if (button) button.textContent = isActive ? 'Desactivando…' : 'Activando…';
    try {
      await window.CRONOX_API?.admin?.updateAdminProduct(productId, { isActive: !isActive });
      const row = productsBody?.querySelector(`[data-product-row="${productId}"]`);
      const status = row?.querySelector('[data-product-status]');
      if (status) status.textContent = isActive ? 'Inactivo' : 'Activo';
      if (button) {
        button.dataset.currentActive = String(!isActive);
        button.textContent = isActive ? 'Activar' : 'Desactivar';
      }
      const product = renderedProducts.get(productId);
      if (product) product.isActive = !isActive;
      setScopedMessage(productsMessage, isActive ? 'Producto desactivado.' : 'Producto activado.', 'success');
    } catch (error) {
      console.error('[ADMIN] Error cambiando el estado del producto', error);
      if (button) button.textContent = isActive ? 'Desactivar' : 'Activar';
      setScopedMessage(productsMessage, error?.message || 'No se pudo cambiar el estado.', 'error');
    } finally {
      productActionsInFlight.delete(productId);
      setProductRowBusy(productId, false);
    }
  };

  const closeDeleteProductModal = () => {
    if (pendingProductDeletion?.deleting) return;
    toggleModal(deleteProductModal, false);
    pendingProductDeletion = null;
    deleteModalPreviousFocus?.focus?.();
    deleteModalPreviousFocus = null;
  };

  const openDeleteProductModal = (productId) => {
    if (productActionsInFlight.has(productId)) return;
    const product = renderedProducts.get(productId);
    if (!product || !deleteProductModal) return;
    deleteModalPreviousFocus = document.activeElement;
    pendingProductDeletion = {
      id: productId,
      name: product.name || product.slug || `Producto ${productId}`,
      deleting: false,
    };
    if (deleteProductName) deleteProductName.textContent = pendingProductDeletion.name;
    if (deleteProductConfirmation) {
      deleteProductConfirmation.checked = false;
      deleteProductConfirmation.disabled = false;
    }
    if (deleteProductCancelBtn) deleteProductCancelBtn.disabled = false;
    if (deleteProductConfirmBtn) {
      deleteProductConfirmBtn.disabled = true;
      deleteProductConfirmBtn.textContent = 'Eliminar';
    }
    toggleModal(deleteProductModal, true);
    deleteProductConfirmation?.focus();
  };

  const confirmDeleteProduct = async () => {
    const pending = pendingProductDeletion;
    if (!pending || pending.deleting || !deleteProductConfirmation?.checked) return;
    pending.deleting = true;
    productActionsInFlight.add(pending.id);
    setProductRowBusy(pending.id, true);
    deleteProductConfirmation.disabled = true;
    if (deleteProductCancelBtn) deleteProductCancelBtn.disabled = true;
    if (deleteProductConfirmBtn) {
      deleteProductConfirmBtn.disabled = true;
      deleteProductConfirmBtn.textContent = 'Eliminando…';
    }
    try {
      await window.CRONOX_API?.admin?.deleteAdminProduct(pending.id);
      productsBody?.querySelector(`[data-product-row="${pending.id}"]`)?.remove();
      renderedProducts.delete(pending.id);
      pending.deleting = false;
      toggleModal(deleteProductModal, false);
      pendingProductDeletion = null;
      setScopedMessage(productsMessage, `Producto “${pending.name}” eliminado permanentemente.`, 'success');
      showToast('Producto eliminado permanentemente.');
      deleteModalPreviousFocus = null;
    } catch (error) {
      console.error('[ADMIN] Error eliminando producto', error);
      pending.deleting = false;
      setScopedMessage(productsMessage, error?.message || 'No se pudo eliminar el producto.', 'error');
      deleteProductConfirmation.disabled = false;
      if (deleteProductCancelBtn) deleteProductCancelBtn.disabled = false;
      if (deleteProductConfirmBtn) {
        deleteProductConfirmBtn.disabled = !deleteProductConfirmation.checked;
        deleteProductConfirmBtn.textContent = 'Eliminar';
      }
    } finally {
      productActionsInFlight.delete(pending.id);
      if (pendingProductDeletion) setProductRowBusy(pending.id, false);
    }
  };

  const onProductTableClick = (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const editId = target.dataset.editProduct;
    const toggleId = target.dataset.toggleProduct;
    const deleteId = target.dataset.deleteProduct;
    if (target.dataset.retryProducts) {
      fetchProducts();
      return;
    }
    if (editId) {
      openProductModal(Number(editId));
      return;
    }
    if (toggleId) {
      toggleProductActive(Number(toggleId), target);
      return;
    }
    if (deleteId) {
      openDeleteProductModal(Number(deleteId));
    }
  };

  const onUsersTableClick = (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const copyValue = target.dataset.copyValue;
    if (copyValue) {
      const handleCopySuccess = () => showToast('Copiado al portapapeles.', 'success', 'Usuarios');
      if (navigator.clipboard?.writeText) {
        navigator.clipboard
          .writeText(copyValue)
          .then(handleCopySuccess)
          .catch(() => showToast('No se pudo copiar.', 'error', 'Usuarios'));
      } else {
        const temp = document.createElement('textarea');
        temp.value = copyValue;
        temp.style.position = 'fixed';
        temp.style.top = '-1000px';
        document.body.appendChild(temp);
        temp.focus();
        temp.select();
        try {
          const ok = document.execCommand('copy');
          if (ok) {
            handleCopySuccess();
          } else {
            showToast('No se pudo copiar.', 'error', 'Usuarios');
          }
        } catch (error) {
          showToast('No se pudo copiar.', 'error', 'Usuarios');
        } finally {
          document.body.removeChild(temp);
        }
      }
      return;
    }
    if (target.dataset.retryUsers) {
      fetchUsers();
      return;
    }
    if (target.dataset.usersLogin) {
      redirectToLogin();
    }
  };

  const resetCodeForm = () => {
    editingCodeId = null;
    codeForm?.reset();
    if (codeModalTitle) codeModalTitle.textContent = 'Crear código';
  };

  const resetCodesFilters = () => {
    if (codeSearch) codeSearch.value = '';
    if (codeStatusFilter) codeStatusFilter.value = '';
    codesState.page = 1;
    codesState.search = '';
    codesState.isActive = '';
    fetchCodes();
  };

  const fetchCodes = async () => {
    const loadVersion = ++codesLoadVersion;
    if (!codesBody) return;
    if (!canAccess('promoCodes')) {
      showModuleError({
        container: codesMessage || statusArea,
        error: { status: 403, message: 'No autorizado', endpoint: 'admin.listPromoCodes' },
        title: 'Sin permisos para códigos',
        isCritical: false,
      });
      showEmptyTable(codesBody, {
        title: 'No autorizado',
        message: 'No tienes permisos para ver códigos promocionales.',
        colSpan: 6,
      });
      return;
    }
    if (setUiLoading) setUiLoading(codesBody, true, { title: 'Cargando códigos…', colSpan: 6 });
    setScopedMessage(codesMessage, '');
    const query = {
      page: codesState.page,
      limit: codesState.limit,
      search: codesState.search || undefined,
      isActive: codesState.isActive || undefined,
    };
    try {
      const data = await window.CRONOX_API?.admin?.listPromoCodes(query);
      if (loadVersion !== codesLoadVersion) return;
      const items = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
      const meta = data?.meta || {};
      codesState.page = Number(meta.page) || 1;
      codesState.limit = ADMIN_PAGE_SIZES.promoCodes;
      codesState.total = Number(meta.total) || 0;
      codesState.totalPages = Math.max(
        1,
        Number(meta.pageCount ?? meta.totalPages) ||
          Math.ceil(codesState.total / codesState.limit),
      );
      codesCache = items;
      if (!items.length) {
        showEmptyTable(codesBody, {
          title: 'No hay resultados con estos filtros',
          message: 'Prueba limpiando los filtros o ajustando la búsqueda.',
          actions: [{ label: 'Limpiar filtros', onClick: resetCodesFilters, variant: 'primary' }],
          colSpan: 6,
        });
      } else {
        renderCodes(items);
      }
      updatePagination(
        {
          page: codesState.page,
          totalPages: codesState.totalPages,
          totalItems: codesState.total,
        },
        codesState,
        { info: codesPageInfo, prev: codesPrev, next: codesNext },
      );
    } catch (error) {
      console.error('[ADMIN] Error cargando códigos', error);
      showModuleError({
        container: codesMessage || statusArea,
        error,
        title: 'No se pudieron cargar los códigos',
        isCritical: false,
        retry: fetchCodes,
      });
      showEmptyTable(codesBody, {
        title: 'No se pudieron cargar los códigos',
        message: 'Intenta nuevamente en unos segundos.',
        actions: [{ label: 'Reintentar', onClick: fetchCodes, variant: 'primary' }],
        colSpan: 6,
      });
    }
  };

  const renderCodes = (items = []) => {
    if (!codesBody) return;
    if (!items.length) {
      showEmptyTable(codesBody, {
        title: 'No hay resultados con estos filtros',
        message: 'Prueba limpiando los filtros o ajustando la búsqueda.',
        actions: [{ label: 'Limpiar filtros', onClick: resetCodesFilters, variant: 'primary' }],
        colSpan: 6,
      });
      return;
    }

    codesBody.innerHTML = items
      .map((code) => {
        const typeLabel = code.type === 'PERCENT' ? `${code.value}%` : formatMoney(code.value);
        const usageLabel =
          code.usageLimit != null ? `${code.usageCount || 0} / ${code.usageLimit}` : `${code.usageCount || 0}`;
        const activeLabel = promoStatusChip(Boolean(code.isActive));
        const codeId = escapeHtml(code.id);
        const codeLabel = safeText(code.code);
        const codeType = safeText(code.type);
        const dateLabel = (value) => {
          if (!value) return '—';
          const relative = formatRelativeTime(value);
          return `<span title="${safeText(relative.full)}">${safeText(relative.label)}</span>`;
        };
        return `
          <tr>
            <td>
              <div style="font-weight:600;">${codeLabel}</div>
              <div data-code-status="${codeId}" style="margin-top:6px;">${activeLabel}</div>
            </td>
            <td>${codeType}</td>
            <td>${safeText(typeLabel)}</td>
            <td>${safeText(usageLabel)}</td>
            <td>
              <div style="display:flex; flex-direction:column; gap:4px; color:#8e93a4; font-size:0.9rem;">
                <span>Inicio: ${dateLabel(code.startsAt)}</span>
                <span>Expira: ${dateLabel(code.expiresAt)}</span>
              </div>
            </td>
            <td>
              <div class="actions code-actions">
                <button class="btn" data-edit-code="${codeId}">Editar</button>
                <button class="btn${code.isActive ? ' danger' : ''}" data-toggle-code="${codeId}">${code.isActive ? 'Desactivar' : 'Activar'}</button>
                <button class="btn danger" type="button" data-delete-code="${codeId}">Eliminar</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  };

  const openCodeModal = (code = null) => {
    resetCodeForm();
    editingCodeId = code?.id ?? null;
      if (code) {
        if (codeModalTitle) codeModalTitle.textContent = 'Editar código';
        const codeInput = document.getElementById('codeCode');
        const typeInput = document.getElementById('codeType');
        const valueInput = document.getElementById('codeValue');
        const minCartInput = document.getElementById('codeMinCart');
        const usageLimitInput = document.getElementById('codeUsageLimit');
        const startsAtInput = document.getElementById('codeStartsAt');
        const expiresAtInput = document.getElementById('codeExpiresAt');
        const isActiveInput = document.getElementById('codeIsActive');
        const singleUsePerUserInput = document.getElementById('codeSingleUsePerUser');

        if (codeInput) codeInput.value = code.code || '';
        const typeValue = code.type || 'PERCENT';
        if (typeInput) typeInput.value = typeValue;
        if (valueInput) {
          const isPercent = String(typeValue).toUpperCase() === 'PERCENT';
          valueInput.value = isPercent ? code.value ?? '' : Number(code.value || 0) / 100;
        }
        if (minCartInput) minCartInput.value = code.minCartValue != null ? Number(code.minCartValue) / 100 : '';
        if (usageLimitInput) usageLimitInput.value = code.usageLimit ?? '';
        if (startsAtInput && code.startsAt) {
          startsAtInput.value = new Date(code.startsAt).toISOString().slice(0, 16);
        }
      if (expiresAtInput && code.expiresAt) {
        expiresAtInput.value = new Date(code.expiresAt).toISOString().slice(0, 16);
      }
      if (isActiveInput) isActiveInput.checked = Boolean(code.isActive);
      if (singleUsePerUserInput) {
        singleUsePerUserInput.checked = Boolean(code.singleUsePerUser);
      }
    }

    toggleModal(codeModal, true);
  };

  const submitCode = async (event) => {
    event?.preventDefault();
    if (!codeForm) return;

    const formData = new FormData(codeForm);
    const codeValue = (formData.get('code') || '').toString().replace(/\s+/g, '').toUpperCase();
    const payload = {
      code: codeValue,
      type: formData.get('type') || 'PERCENT',
      value: Number(formData.get('value') || 0),
      minCartValue: formData.get('minCartValue') ? Math.round(Number(formData.get('minCartValue')) * 100) : undefined,
      usageLimit: formData.get('usageLimit') ? Number(formData.get('usageLimit')) : undefined,
      startsAt: formData.get('startsAt')
        ? new Date(formData.get('startsAt')).toISOString()
        : undefined,
      expiresAt: formData.get('expiresAt')
        ? new Date(formData.get('expiresAt')).toISOString()
        : undefined,
      isActive: codeForm.querySelector('#codeIsActive')?.checked ?? true,
      singleUsePerUser:
        codeForm.querySelector('#codeSingleUsePerUser')?.checked ?? false,
    };

    const isPercent = String(payload.type).toUpperCase() === 'PERCENT';
    payload.value = isPercent ? Math.round(payload.value) : Math.round(payload.value * 100);

    try {
      if (editingCodeId) {
        await window.CRONOX_API?.admin?.updatePromoCode(editingCodeId, payload);
        setScopedMessage(codesMessage, 'Código actualizado correctamente.', 'success');
        showToast('Código actualizado correctamente.', 'success', 'Códigos');
      } else {
        await window.CRONOX_API?.admin?.createPromoCode(payload);
        setScopedMessage(codesMessage, 'Código creado correctamente.', 'success');
        showToast('Código creado correctamente.', 'success', 'Códigos');
      }
      toggleModal(codeModal, false);
      fetchCodes();
    } catch (error) {
      console.error('[ADMIN] Error guardando código', error);
      setScopedMessage(codesMessage, error?.message || 'No se pudo guardar el código.', 'error');
      showToast(error?.message || 'No se pudo guardar el código.', 'error', 'Códigos');
    }
  };

  const toggleCodeStatus = async (id, button) => {
    if (!id || codesStatusUpdating.has(id)) return;
    const code = codesCache.find((item) => item.id === id);
    if (!code) return;

    const previousIsActive = Boolean(code.isActive);
    const nextIsActive = !previousIsActive;
    const actionLabel = nextIsActive ? 'Activar' : 'Desactivar';
    if (!window.confirm(`¿${actionLabel} este código?`)) return;

    const statusContainer = button?.closest('tr')?.querySelector('[data-code-status]');
    const applyVisualState = (isActive) => {
      code.isActive = isActive;
      if (statusContainer) statusContainer.innerHTML = promoStatusChip(isActive);
      if (button) {
        button.textContent = isActive ? 'Desactivar' : 'Activar';
        button.classList.toggle('danger', isActive);
      }
    };

    codesStatusUpdating.add(id);
    if (button) button.disabled = true;
    setScopedMessage(codesMessage, '');
    applyVisualState(nextIsActive);

    try {
      await window.CRONOX_API?.admin?.updatePromoCode(id, { isActive: nextIsActive });
      showToast(`Código ${nextIsActive ? 'activado' : 'desactivado'}.`, 'success', 'Códigos');
      await fetchCodes();
    } catch (error) {
      applyVisualState(previousIsActive);
      const errorMessage = error?.message || `No se pudo ${nextIsActive ? 'activar' : 'desactivar'} el código.`;
      console.error('[ADMIN] Error cambiando el estado del código', error);
      setScopedMessage(codesMessage, errorMessage, 'error');
      showToast(errorMessage, 'error', 'Códigos');
    } finally {
      codesStatusUpdating.delete(id);
      if (button) button.disabled = false;
    }
  };

  const deleteCodeModal = $('#deleteCodeModal');
  const deleteCodeConfirm = $('#deleteCodeConfirm');
  const deleteCodeCancel = $('#deleteCodeCancel');
  const closeDeleteCode = () => {
    if (pendingCodeDeletion?.busy) return;
    toggleModal(deleteCodeModal, false);
    pendingCodeDeletion?.button?.focus();
    pendingCodeDeletion = null;
  };
  const openDeleteCode = (id, button) => {
    if (!canAccess('promoCodes') || codesStatusUpdating.has(id) || pendingCodeDeletion) return;
    const code = codesCache.find(item => item.id === id);
    if (!code) return;
    pendingCodeDeletion = { id, code: code.code, button, busy: false };
    $('#deleteCodeDescription').textContent = `¿Quieres eliminar el código ${code.code}? Dejará de estar disponible y no podrá utilizarse en nuevas compras`;
    $('#deleteCodeError').textContent = '';
    deleteCodeConfirm.disabled = false;
    deleteCodeCancel.disabled = false;
    deleteCodeConfirm.textContent = 'Eliminar';
    toggleModal(deleteCodeModal, true);
    deleteCodeCancel.focus();
  };
  const confirmDeleteCode = async () => {
    const pending = pendingCodeDeletion;
    if (!pending || pending.busy || codesStatusUpdating.has(pending.id)) return;
    pending.busy = true;
    codesStatusUpdating.add(pending.id);
    ++codesLoadVersion;
    const row = pending.button.closest('tr');
    row?.querySelectorAll('button').forEach(button => { button.disabled = true; });
    deleteCodeConfirm.disabled = true;
    deleteCodeCancel.disabled = true;
    deleteCodeConfirm.textContent = 'Eliminando…';
    $('#deleteCodeError').textContent = '';
    try {
      await window.CRONOX_API.admin.deletePromoCode(pending.id);
      row?.remove();
      codesCache = codesCache.filter(item => item.id !== pending.id);
      codesState.total = Math.max(0, codesState.total - 1);
      if (!codesCache.length && codesState.page > 1) codesState.page--;
      pending.busy = false;
      closeDeleteCode();
      clearTimeout(codeSearchTimeout);
      codesState.search = (codeSearch?.value || '').trim();
      codesState.isActive = codeStatusFilter?.value || '';
      $('#codeSearch')?.focus();
      await fetchCodes();
      showToast(`Código ${pending.code} eliminado.`, 'success', 'Códigos');
    } catch (error) {
      const message = error?.message || 'No se pudo eliminar el código. Inténtalo de nuevo.';
      $('#deleteCodeError').textContent = message;
      setScopedMessage(codesMessage, message, 'error');
      showToast(message, 'error', 'Códigos');
      pending.busy = false;
      deleteCodeConfirm.disabled = false;
      deleteCodeCancel.disabled = false;
      deleteCodeConfirm.textContent = 'Eliminar';
      row?.querySelectorAll('button').forEach(button => { button.disabled = false; });
    } finally { codesStatusUpdating.delete(pending.id); }
  };
  deleteCodeCancel?.addEventListener('click', closeDeleteCode);
  deleteCodeConfirm?.addEventListener('click', confirmDeleteCode);
  deleteCodeModal?.addEventListener('click', event => { if (event.target === deleteCodeModal) closeDeleteCode(); });
  document.addEventListener('keydown', event => {
    if (!deleteCodeModal?.classList.contains('show')) return;
    if (event.key === 'Escape') { event.preventDefault(); closeDeleteCode(); }
    if (event.key === 'Tab') {
      const buttons = [...deleteCodeModal.querySelectorAll('button:not([disabled])')];
      if (!buttons.length) { event.preventDefault(); return; }
      if (event.shiftKey && document.activeElement === buttons[0]) { event.preventDefault(); buttons.at(-1).focus(); }
      if (!event.shiftKey && document.activeElement === buttons.at(-1)) { event.preventDefault(); buttons[0].focus(); }
    }
  });

  const onCodesTableClick = (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.dataset.retryCodes) {
      fetchCodes();
      return;
    }
    const deleteId = target.dataset.deleteCode;
    if (deleteId) { openDeleteCode(Number(deleteId), target); return; }
    if (codesStatusUpdating.has(Number(target.dataset.editCode || target.dataset.toggleCode))) return;
    const editId = target.dataset.editCode;
    const toggleId = target.dataset.toggleCode;
    if (editId) {
      const parsedId = Number(editId);
      const found = codesCache.find((item) => item.id === parsedId);
      openCodeModal(found || { id: parsedId });
      return;
    }
    if (toggleId) {
      toggleCodeStatus(Number(toggleId), target);
    }
  };

  const handleAction = async (action, id) => {
    if (!id) return;
    if (!canAccess('requests')) {
      setMessage('No autorizado.', 'error');
      showToast('No autorizado.', 'error', 'Solicitud');
      return;
    }
    const button = document.querySelector(`button[data-id="${id}"][data-action="${action}"]`);
    if (button) button.disabled = true;
    try {
      if (action === 'approve') {
        await window.CRONOX_API?.admin?.approveCircleUpgrade(id, {});
        setMessage('Solicitud aprobada correctamente.', 'success');
        showToast('Solicitud aprobada correctamente.', 'success', 'Solicitud');
      } else {
        await window.CRONOX_API?.admin?.denyCircleUpgrade(id, {});
        setMessage('Solicitud denegada.', 'success');
        showToast('Solicitud rechazada correctamente.', 'success', 'Solicitud');
      }
      await fetchRequests();
    } catch (error) {
      console.error('[ADMIN] Acción fallida', error);
      setMessage(error?.message || 'No se pudo completar la acción.', 'error');
      showToast(error?.message || 'No se pudo completar la acción.', 'error', 'Solicitud');
    } finally {
      if (button) button.disabled = false;
    }
  };

  const bindEvents = () => {
    const clearActivityButton = document.getElementById('clearActivityBtn');
    let clearingActivity = false;
    clearActivityButton?.addEventListener('click', async () => {
      if (clearingActivity || currentAdminRole !== 'SUPERADMIN') return;
      if (!window.confirm('Se eliminará todo el historial de Actividad, aunque haya filtros aplicados. Esta acción no se puede deshacer. ¿Borrar todo el historial?')) return;
      clearingActivity = true; clearActivityButton.disabled = true; clearActivityButton.textContent = 'Borrando…';
      activityLoadVersion++;
      setScopedMessage(activityMessage, 'Borrando el historial…');
      try {
        const result = await window.CRONOX_API.admin.clearActivity();
        activityState.page = 1;
        if (await fetchActivity()) setScopedMessage(activityMessage, `Historial borrado: ${result.deleted} registros.`, 'success');
      } catch (error) { setScopedMessage(activityMessage, error.message || 'No se pudo borrar el historial.', 'error'); }
      finally { clearingActivity = false; clearActivityButton.disabled = false; clearActivityButton.textContent = 'Borrar historial'; }
    });
    if (filterStatus) {
      filterStatus.addEventListener('change', () => {
        syncRequestsStateFromInputs();
        requestsState.page = 1;
        fetchRequests();
      });
    }
    if (requestSearch) {
      requestSearch.addEventListener('input', () => {
        clearTimeout(requestSearchTimeout);
        requestSearchTimeout = setTimeout(() => {
          syncRequestsStateFromInputs();
          requestsState.page = 1;
          fetchRequests();
        }, 250);
      });
    }
    if (requestDateFrom) {
      requestDateFrom.addEventListener('change', () => {
        syncRequestsStateFromInputs();
        requestsState.page = 1;
        fetchRequests();
      });
    }
    if (requestDateTo) {
      requestDateTo.addEventListener('change', () => {
        syncRequestsStateFromInputs();
        requestsState.page = 1;
        fetchRequests();
      });
    }
    if (requestAttemptsMin) {
      requestAttemptsMin.addEventListener('change', () => {
        syncRequestsStateFromInputs();
        requestsState.page = 1;
        fetchRequests();
      });
    }
    if (requestAttemptsMax) {
      requestAttemptsMax.addEventListener('change', () => {
        syncRequestsStateFromInputs();
        requestsState.page = 1;
        fetchRequests();
      });
    }
    if (requestSocialNetwork) {
      requestSocialNetwork.addEventListener('input', () => {
        syncRequestsStateFromInputs();
        requestsState.page = 1;
        fetchRequests();
      });
    }
    if (requestUserCircle) {
      requestUserCircle.addEventListener('change', () => {
        syncRequestsStateFromInputs();
        requestsState.page = 1;
        fetchRequests();
      });
    }
    if (requestSortBy) {
      requestSortBy.addEventListener('change', () => {
        syncRequestsStateFromInputs();
        requestsState.page = 1;
        fetchRequests();
      });
    }
    if (requestSortDir) {
      requestSortDir.addEventListener('change', () => {
        syncRequestsStateFromInputs();
        requestsState.page = 1;
        fetchRequests();
      });
    }
    if (requestFiltersReset) {
      requestFiltersReset.addEventListener('click', resetRequestsFilters);
    }
    if (requestsPrev) {
      requestsPrev.addEventListener('click', () => {
        if (requestsState.page > 1) {
          requestsState.page -= 1;
          fetchRequests();
        }
      });
    }
    if (requestsNext) {
      requestsNext.addEventListener('click', () => {
        requestsState.page += 1;
        fetchRequests();
      });
    }
    if (requestsPageSize) {
      requestsPageSize.addEventListener('change', () => {
        requestsState.pageSize = Number(requestsPageSize.value || 25);
        requestsState.page = 1;
        fetchRequests();
      });
    }

    if (filterStatus23) {
      filterStatus23.addEventListener('change', () => {
        syncRequests23StateFromInputs();
        requests23State.page = 1;
        fetchRequests23();
      });
    }
    if (requestSearch23) {
      requestSearch23.addEventListener('input', () => {
        clearTimeout(requestSearchTimeout23);
        requestSearchTimeout23 = setTimeout(() => {
          syncRequests23StateFromInputs();
          requests23State.page = 1;
          fetchRequests23();
        }, 250);
      });
    }
    if (requestDateFrom23) {
      requestDateFrom23.addEventListener('change', () => {
        syncRequests23StateFromInputs();
        requests23State.page = 1;
        fetchRequests23();
      });
    }
    if (requestDateTo23) {
      requestDateTo23.addEventListener('change', () => {
        syncRequests23StateFromInputs();
        requests23State.page = 1;
        fetchRequests23();
      });
    }
    if (requestAttemptsMin23) {
      requestAttemptsMin23.addEventListener('change', () => {
        syncRequests23StateFromInputs();
        requests23State.page = 1;
        fetchRequests23();
      });
    }
    if (requestAttemptsMax23) {
      requestAttemptsMax23.addEventListener('change', () => {
        syncRequests23StateFromInputs();
        requests23State.page = 1;
        fetchRequests23();
      });
    }
    if (requestSocialNetwork23) {
      requestSocialNetwork23.addEventListener('input', () => {
        syncRequests23StateFromInputs();
        requests23State.page = 1;
        fetchRequests23();
      });
    }
    if (requestUserCircle23) {
      requestUserCircle23.addEventListener('change', () => {
        syncRequests23StateFromInputs();
        requests23State.page = 1;
        fetchRequests23();
      });
    }
    if (requestSortBy23) {
      requestSortBy23.addEventListener('change', () => {
        syncRequests23StateFromInputs();
        requests23State.page = 1;
        fetchRequests23();
      });
    }
    if (requestSortDir23) {
      requestSortDir23.addEventListener('change', () => {
        syncRequests23StateFromInputs();
        requests23State.page = 1;
        fetchRequests23();
      });
    }
    if (requestFiltersReset23) {
      requestFiltersReset23.addEventListener('click', resetRequests23Filters);
    }
    if (requestsPrev23) {
      requestsPrev23.addEventListener('click', () => {
        if (requests23State.page > 1) {
          requests23State.page -= 1;
          fetchRequests23();
        }
      });
    }
    if (requestsNext23) {
      requestsNext23.addEventListener('click', () => {
        requests23State.page += 1;
        fetchRequests23();
      });
    }
    if (requestsPageSize23) {
      requestsPageSize23.addEventListener('change', () => {
        requests23State.pageSize = Number(requestsPageSize23.value || 25);
        requests23State.page = 1;
        fetchRequests23();
      });
    }

    if (productStatusFilter) {
      productStatusFilter.addEventListener('change', () => {
        syncProductsStateFromInputs();
        productsState.page = 1;
        fetchProducts();
      });
    }

    if (productSearch) {
      productSearch.addEventListener('input', () => {
        clearTimeout(productSearchTimeout);
        productSearchTimeout = setTimeout(() => {
          syncProductsStateFromInputs();
          productsState.page = 1;
          fetchProducts();
        }, 250);
      });
    }

    if (productDateFrom) {
      productDateFrom.addEventListener('change', () => {
        syncProductsStateFromInputs();
        productsState.page = 1;
        fetchProducts();
      });
    }

    if (productDateTo) {
      productDateTo.addEventListener('change', () => {
        syncProductsStateFromInputs();
        productsState.page = 1;
        fetchProducts();
      });
    }

    if (productStockState) {
      productStockState.addEventListener('change', () => {
        syncProductsStateFromInputs();
        productsState.page = 1;
        fetchProducts();
      });
    }

    if (productCategory) {
      productCategory.addEventListener('change', () => {
        syncProductsStateFromInputs();
        productsState.page = 1;
        fetchProducts();
      });
    }

    if (productSortBy) {
      productSortBy.addEventListener('change', () => {
        syncProductsStateFromInputs();
        productsState.page = 1;
        fetchProducts();
      });
    }

    if (productSortDir) {
      productSortDir.addEventListener('change', () => {
        syncProductsStateFromInputs();
        productsState.page = 1;
        fetchProducts();
      });
    }

    if (productFiltersReset) {
      productFiltersReset.addEventListener('click', resetProductsFilters);
    }

    [categoryAssignmentFilter, categoryProductStatusFilter].forEach((filter) => {
      filter?.addEventListener('change', renderCategoryAssignments);
    });

    categoryProductSearch?.addEventListener('input', renderCategoryAssignments);

    categoryFilterToggle?.addEventListener('click', () => {
      const isOpen = categoryFilterToggle.getAttribute('aria-expanded') === 'true';
      setCategoryFilterOpen(!isOpen);
    });

    categoryFilterToggle?.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setCategoryFilterOpen(true);
      }
    });

    categoryFilterOptions?.addEventListener('change', (event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || input.type !== 'checkbox') return;
      const categoryId = Number(input.value);
      if (!Number.isInteger(categoryId)) return;
      if (input.checked) {
        categoryAssignmentsState.selectedFilterCategoryIds.add(categoryId);
      } else {
        categoryAssignmentsState.selectedFilterCategoryIds.delete(categoryId);
      }
      updateCategoryFilterSummary();
      renderCategoryAssignments();
    });

    categoryFilterClear?.addEventListener('click', () => {
      categoryAssignmentsState.selectedFilterCategoryIds.clear();
      categoryFilterOptions
        ?.querySelectorAll('input[type="checkbox"]')
        .forEach((input) => { input.checked = false; });
      updateCategoryFilterSummary();
      renderCategoryAssignments();
    });

    document.addEventListener('click', (event) => {
      if (
        categoryFilterToggle?.getAttribute('aria-expanded') === 'true' &&
        categoryFilterDropdown &&
        !categoryFilterDropdown.contains(event.target)
      ) {
        setCategoryFilterOpen(false);
      }
    });

    document.addEventListener('keydown', (event) => {
      if (
        event.key === 'Escape' &&
        categoryFilterToggle?.getAttribute('aria-expanded') === 'true'
      ) {
        event.preventDefault();
        setCategoryFilterOpen(false, true);
      }
    });

    categoryAssignmentList?.addEventListener('click', (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (target.closest('[data-retry-category-assignments]')) {
        loadCategoryAssignments();
        return;
      }
      const saveButton = target.closest('[data-save-product-categories]');
      if (!(saveButton instanceof HTMLElement)) return;
      const productId = Number(saveButton.dataset.saveProductCategories);
      const card = saveButton.closest('[data-category-product-id]');
      saveProductCategories(productId, card);
    });

    categoryAssignmentList?.addEventListener('error', (event) => {
      const image = event.target;
      if (!(image instanceof HTMLImageElement) || !image.classList.contains('category-product__image')) return;
      const fallback = document.createElement('span');
      fallback.className = 'category-product__image-fallback';
      fallback.textContent = 'Sin imagen';
      image.replaceWith(fallback);
    }, true);

    if (activityFiltersReset) {
      activityFiltersReset.addEventListener('click', resetActivityFilters);
    }

    if (activitySearch) {
      activitySearch.addEventListener('input', () => {
        clearTimeout(activitySearchTimeout);
        activitySearchTimeout = setTimeout(() => {
          syncActivityStateFromInputs();
          activityState.page = 1;
          fetchActivity();
        }, 250);
      });
    }

    if (activityActionType) {
      activityActionType.addEventListener('change', () => {
        syncActivityStateFromInputs();
        activityState.page = 1;
        fetchActivity();
      });
    }

    if (activityTargetType) {
      activityTargetType.addEventListener('change', () => {
        syncActivityStateFromInputs();
        activityState.page = 1;
        fetchActivity();
      });
    }

    if (activityDateFrom) {
      activityDateFrom.addEventListener('change', () => {
        syncActivityStateFromInputs();
        activityState.page = 1;
        fetchActivity();
      });
    }

    if (activityDateTo) {
      activityDateTo.addEventListener('change', () => {
        syncActivityStateFromInputs();
        activityState.page = 1;
        fetchActivity();
      });
    }

    if (productsPrev) {
      productsPrev.addEventListener('click', () => {
        if (productsState.page > 1) {
          productsState.page -= 1;
          fetchProducts();
        }
      });
    }

    if (productsNext) {
      productsNext.addEventListener('click', () => {
        if (productsState.page < productsState.totalPages) {
          productsState.page += 1;
          fetchProducts();
        }
      });
    }

    if (activityPrev) {
      activityPrev.addEventListener('click', () => {
        if (activityState.page > 1) {
          activityState.page -= 1;
          fetchActivity();
        }
      });
    }

    if (activityNext) {
      activityNext.addEventListener('click', () => {
        if (activityState.page < activityState.totalPages) {
          activityState.page += 1;
          fetchActivity();
        }
      });
    }

    if (usersSearch) {
      const triggerSearch = () => {
        syncUsersStateFromInputs();
        usersState.page = 1;
        fetchUsers();
      };
      usersSearch.addEventListener('input', () => {
        clearTimeout(usersSearchTimeout);
        usersSearchTimeout = setTimeout(triggerSearch, 400);
      });
      usersSearch.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          clearTimeout(usersSearchTimeout);
          triggerSearch();
        }
      });
    }

    if (usersRole) {
      usersRole.addEventListener('change', () => {
        syncUsersStateFromInputs();
        usersState.page = 1;
        fetchUsers();
      });
    }

    usersAccountState?.addEventListener('change', () => {
      syncUsersStateFromInputs(); usersState.page = 1; fetchUsers();
    });
    if (usersCircle) {
      usersCircle.addEventListener('change', () => {
        syncUsersStateFromInputs();
        usersState.page = 1;
        fetchUsers();
      });
    }

    if (usersSort) {
      usersSort.addEventListener('change', () => {
        syncUsersStateFromInputs();
        usersState.page = 1;
        fetchUsers();
      });
    }

    if (usersOrder) {
      usersOrder.addEventListener('change', () => {
        syncUsersStateFromInputs();
        usersState.page = 1;
        fetchUsers();
      });
    }

    if (usersFiltersReset) {
      usersFiltersReset.addEventListener('click', resetUsersFilters);
    }

    if (usersPrev) {
      usersPrev.addEventListener('click', () => {
        if (usersState.page > 1) {
          usersState.page -= 1;
          fetchUsers();
        }
      });
    }

    if (usersNext) {
      usersNext.addEventListener('click', () => {
        if (usersState.page < usersState.totalPages) {
          usersState.page += 1;
          fetchUsers();
        }
      });
    }

    [productCardImagePositionX, productCardImagePositionY, productCardImageZoom].forEach((input) => {
      input?.addEventListener('input', () => {
        productCardFramingState.cardImagePositionX = Number(productCardImagePositionX?.value || 50);
        productCardFramingState.cardImagePositionY = Number(productCardImagePositionY?.value || 50);
        productCardFramingState.cardImageZoom = Number(productCardImageZoom?.value || 1);
        renderProductCardFraming();
      });
    });
    productCardFramingReset?.addEventListener('click', () => setProductCardFraming());
    productCardFramingImage?.addEventListener('load', renderProductCardFraming);
    let productCardDrag = null;
    productCardFramingFrame?.addEventListener('pointerdown', (event) => {
      const geometry = window.CRONOX_PRODUCT_CARD_FRAMING?.apply(
        productCardFramingImage,
        productCardFramingFrame,
        productCardFramingState,
      );
      if (!geometry?.valid) return;
      productCardDrag = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        focalX: productCardFramingState.cardImagePositionX,
        focalY: productCardFramingState.cardImagePositionY,
        geometry,
      };
      productCardFramingFrame.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });
    productCardFramingFrame?.addEventListener('pointermove', (event) => {
      if (!productCardDrag || productCardDrag.pointerId !== event.pointerId) return;
      const focal = window.CRONOX_MEDIA_GEOMETRY?.focalFromDrag(
        productCardDrag.geometry,
        productCardDrag,
        event.clientX - productCardDrag.x,
        event.clientY - productCardDrag.y,
      );
      if (!focal) return;
      productCardFramingState.cardImagePositionX = focal.focalX;
      productCardFramingState.cardImagePositionY = focal.focalY;
      renderProductCardFraming();
    });
    const endProductCardDrag = (event) => {
      if (productCardDrag?.pointerId === event.pointerId) productCardDrag = null;
    };
    productCardFramingFrame?.addEventListener('pointerup', endProductCardDrag);
    productCardFramingFrame?.addEventListener('pointercancel', endProductCardDrag);
    document.getElementById('productName')?.addEventListener('input', (event) => {
      if (productCardFramingName) productCardFramingName.textContent = event.target.value || 'PRODUCTO';
    });
    document.getElementById('productPrice')?.addEventListener('input', (event) => {
      if (productCardFramingPrice) {
        const price = Number(event.target.value || 0);
        productCardFramingPrice.textContent = `${(Number.isFinite(price) ? price : 0).toFixed(2).replace('.', ',')} €`;
      }
    });
    document.getElementById('productSizeSystem')?.addEventListener('change', () => {
      captureVariantEditorStocks();
      renderVariantStockFields();
    });

    if (productImagesInput) {
      productImagesInput.addEventListener('change', async () => {
        const files = productImagesInput.files ? Array.from(productImagesInput.files) : [];
        const imageValidationMessage = validateProductImages(files);
        if (imageValidationMessage) {
          setScopedMessage(productsMessage, imageValidationMessage, 'error');
          productImagesInput.value = '';
          renderProductImagesPreview(cachedProductImages);
          return;
        }
        productImagesInput.disabled = true;
        try {
          const urls = await uploadProductImages(files);
          window.CRONOX_PRODUCT_GALLERY?.addUploaded?.(urls);
          const primaryUrl = window.CRONOX_PRODUCT_GALLERY?.primaryUrl?.();
          if (productCardFramingImage && primaryUrl) productCardFramingImage.src = primaryUrl;
          productImagesInput.value = '';
        } catch (error) {
          setScopedMessage(productsMessage, error?.message || 'No se pudieron subir las imágenes.', 'error');
        } finally {
          productImagesInput.disabled = false;
        }
      });
    }

    document.addEventListener('cronox:primary-image-changed', (event) => {
      setProductCardFraming();
      const url = safeImageUrl(event.detail?.previewUrl || event.detail?.url);
      if (productCardFramingImage) {
        if (url) {
          productCardFramingImage.src = url;
          productCardFramingImage.hidden = false;
        } else {
          productCardFramingImage.hidden = true;
        }
      }
    });

    if (productForm) {
      productForm.addEventListener('submit', submitProduct);
    }

    if (productCancelBtn) {
      productCancelBtn.addEventListener('click', () => {
        if (!productSubmitInFlight) toggleModal(productModal, false);
      });
    }

    if (createProductBtn) {
      createProductBtn.addEventListener('click', () => openProductModal(null));
    }

    if (productsBody) {
      productsBody.addEventListener('click', onProductTableClick);
      productsBody.addEventListener('error', onProductThumbnailError, true);
    }

    deleteProductConfirmation?.addEventListener('change', () => {
      if (deleteProductConfirmBtn && !pendingProductDeletion?.deleting) {
        deleteProductConfirmBtn.disabled = !deleteProductConfirmation.checked;
      }
    });
    deleteProductCancelBtn?.addEventListener('click', closeDeleteProductModal);
    deleteProductConfirmBtn?.addEventListener('click', confirmDeleteProduct);
    deleteProductModal?.addEventListener('click', (event) => {
      if (event.target === deleteProductModal) closeDeleteProductModal();
    });
    document.addEventListener('keydown', (event) => {
      if (!deleteProductModal?.classList.contains('show')) return;
      if (event.key === 'Escape' && !pendingProductDeletion?.deleting) {
        event.preventDefault();
        closeDeleteProductModal();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = [...deleteProductModal.querySelectorAll('button:not([disabled]), input:not([disabled])')];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    if (usersBody) {
      usersBody.addEventListener('click', onUsersTableClick);
    }

    if (codeStatusFilter) {
      codeStatusFilter.addEventListener('change', () => {
        codesState.isActive = codeStatusFilter.value;
        codesState.page = 1;
        fetchCodes();
      });
    }

    if (codeSearch) {
      codeSearch.addEventListener('input', () => {
        clearTimeout(codeSearchTimeout);
        codeSearchTimeout = setTimeout(() => {
          codesState.search = codeSearch.value.trim();
          codesState.page = 1;
          fetchCodes();
        }, 250);
      });
    }

    codesPrev?.addEventListener('click', () => {
      if (codesState.page > 1) {
        codesState.page -= 1;
        fetchCodes();
      }
    });
    codesNext?.addEventListener('click', () => {
      if (codesState.page < codesState.totalPages) {
        codesState.page += 1;
        fetchCodes();
      }
    });

    if (codeForm) {
      codeForm.addEventListener('submit', submitCode);
    }

    const codeCodeInput = document.getElementById('codeCode');
    if (codeCodeInput) {
      codeCodeInput.addEventListener('input', () => {
        codeCodeInput.value = codeCodeInput.value.replace(/\s+/g, '').toUpperCase();
      });
    }

    if (codeCancelBtn) {
      codeCancelBtn.addEventListener('click', () => toggleModal(codeModal, false));
    }

    if (createCodeBtn) {
      createCodeBtn.addEventListener('click', () => openCodeModal());
    }

    if (codesBody) {
      codesBody.addEventListener('click', onCodesTableClick);
    }

    if (userNoteSubmit) {
      userNoteSubmit.addEventListener('click', () => {
        if (!userDetailState.userId || !userNoteInput) return;
        const content = userNoteInput.value || '';
        createNoteForTarget('user', String(userDetailState.userId), content, userNotesState, userNotesList, userNotesMessage)
          .then(() => {
            if (userNoteInput) userNoteInput.value = '';
          });
      });
    }

    if (userNotesList) {
      userNotesList.addEventListener('click', (event) => {
        handleNotesListClick(event, userNotesState, userNotesList, userNotesMessage);
      });
    }

    if (notesModalSubmit) {
      notesModalSubmit.addEventListener('click', () => {
        if (!requestNotesState.targetType || !requestNotesState.targetId || !notesModalTextarea) return;
        const content = notesModalTextarea.value || '';
        createNoteForTarget(
          requestNotesState.targetType,
          requestNotesState.targetId,
          content,
          requestNotesState,
          notesModalList,
          notesModalMessage,
        ).then(() => {
          if (notesModalTextarea) notesModalTextarea.value = '';
        });
      });
    }

    if (notesModalList) {
      notesModalList.addEventListener('click', (event) => {
        handleNotesListClick(event, requestNotesState, notesModalList, notesModalMessage);
      });
    }

    if (notesModalClose) {
      notesModalClose.addEventListener('click', () => toggleModal(notesModal, false));
    }

    if (requestsBody) {
      requestsBody.addEventListener('click', (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) return;
        const noteTarget = target.closest('[data-note-target-id]');
        if (noteTarget instanceof HTMLElement) {
          const noteType = noteTarget.dataset.noteTargetType;
          const noteId = noteTarget.dataset.noteTargetId;
          const noteTitle = noteTarget.dataset.noteTitle;
          if (noteType && noteId) {
            openNotesModal({ targetType: noteType, targetId: noteId, title: noteTitle });
            return;
          }
        }
        const userTarget = target.closest('[data-user-id]');
        if (userTarget instanceof HTMLElement) {
          const userId = Number(userTarget.dataset.userId);
          if (Number.isFinite(userId)) {
            openUserDetail(userId);
            return;
          }
        }
        const action = target.dataset.action;
        const id = target.dataset.id;
        if (target.dataset.retry) {
          fetchRequests();
          return;
        }
        if (!action || !id) return;
        handleAction(action, id);
      });
    }

    if (requestsBody23) {
      requestsBody23.addEventListener('click', (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) return;
        const noteTarget = target.closest('[data-note-target-id]');
        if (noteTarget instanceof HTMLElement) {
          const noteType = noteTarget.dataset.noteTargetType;
          const noteId = noteTarget.dataset.noteTargetId;
          const noteTitle = noteTarget.dataset.noteTitle;
          if (noteType && noteId) {
            openNotesModal({ targetType: noteType, targetId: noteId, title: noteTitle });
            return;
          }
        }
        const userTarget = target.closest('[data-user-id]');
        if (userTarget instanceof HTMLElement) {
          const userId = Number(userTarget.dataset.userId);
          if (Number.isFinite(userId)) {
            openUserDetail(userId);
            return;
          }
        }
        if (target.dataset.retry23) {
          fetchRequests23();
        }
      });
    }

    if (activityBody) {
      activityBody.addEventListener('click', (event) => {
        const target = event.target;
        if (!(target instanceof HTMLElement)) return;
        const userTarget = target.closest('[data-user-id]');
        if (userTarget instanceof HTMLElement) {
          const userId = Number(userTarget.dataset.userId);
          if (Number.isFinite(userId)) {
            openUserDetail(userId);
            return;
          }
        }
        if (target.dataset.retryActivity) {
          fetchActivity();
        }
      });
    }

    if (navButtons?.length) {
      navButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          navigate(btn.dataset.navTarget || 'section-dashboard');
        });
      });
    }

    document.querySelectorAll('[data-back-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetSection = btn.getAttribute('data-back-target') || 'section-menu';
        navigate(targetSection);
      });
    });

    if (userDetailTabs?.length) {
      userDetailTabs.forEach((tab) => {
        tab.addEventListener('click', () => {
          const tabId = tab.dataset.userTab;
          if (!tabId) return;
          setUserDetailTab(tabId);
        });
      });
    }

    logoutBtn?.addEventListener('click', async () => {
      window.CRONOX_QR_EVENTS?.leave();
      try {
        await window.CRONOX_API?.logout?.();
        redirectToHome();
      } catch (e) {
        console.warn('No se pudo cerrar sesión', e);
      }
    });

    backBtn?.addEventListener('click', redirectToHome);

    userDetailBackBtn?.addEventListener('click', () => {
      clearUserHash();
      showSection(lastSectionId || 'section-menu');
    });

    refreshDashboardBtn?.addEventListener('click', fetchDashboard);
  };

  const init = async () => {
    const user = await ensureAdmin();
    if (!user) return;
    revealAdmin();
    setScopedMessage(apiUnavailable, '');
    applyRoleVisibility();
    window.CRONOX_BULK?.mount({kind:'users',body:usersBody,query:()=>buildUsersQuery(usersState),reload:fetchUsers,role:currentAdminRole});
    window.CRONOX_BULK?.mount({kind:'products',body:productsBody,query:()=>buildProductQuery(productsState),reload:fetchProducts,role:currentAdminRole});
    setupExcelExports();
    ensureSectionBackButtons();
    window.CRONOX_ADMIN_HEADERS?.arrange();
    bindEvents();
    syncRequestsStateFromInputs();
    syncRequests23StateFromInputs();
    syncProductsStateFromInputs();
    syncActivityStateFromInputs();
    readUsersStateFromHash();
    applyUsersStateToInputs();
    syncUsersStateFromInputs();
    refreshPendingCounts();
    window.setInterval(refreshPendingCounts, 60000);
    handleHashChange();
  };

  let routeTimer;
  const scheduleRoute = () => { clearTimeout(routeTimer); routeTimer = setTimeout(handleHashChange, 0); };
  window.addEventListener('hashchange', scheduleRoute);
  window.addEventListener('popstate', scheduleRoute);
  document.addEventListener('DOMContentLoaded', init);
})();
