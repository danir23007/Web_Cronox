import {
  availableStock,
  hasLastUnits,
  productStockStatus,
  soldOutSizeCount,
  classifyStock,
  classifyVariantStock,
} from '../../../cronox-backend/src/common/stock-status';
import { installSessionTransport } from './session';
import { loadCategoryPages } from './category-pagination';

(() => {
  type UnknownRecord = Record<string, unknown>;

  interface RequestOptions {
    method?: string;
    headers?: Record<string, string>;
    body?: unknown;
    query?: QueryRecord;
    cache?: RequestCache;
    signal?: AbortSignal;
  }

  const g =
    typeof window !== 'undefined' ? window : (globalThis as unknown as Window);

  /**
   * Browser-facing values returned by the API are data, not markup.  Keep the
   * small set of helpers here so every page that loads api.js can apply the
   * same URL policy before assigning untrusted values to browser URL sinks.
   */
  const escapeHtml = (value: unknown): string =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const externalHttpUrl = (value: unknown): string => {
    if (typeof value !== 'string' || !value.trim()) return '';

    try {
      const base =
        typeof g.location?.origin === 'string'
          ? g.location.origin
          : 'http://localhost';
      const url = new URL(value.trim(), base);
      if (
        (url.protocol !== 'https:' && url.protocol !== 'http:') ||
        url.username ||
        url.password
      ) {
        return '';
      }
      return url.href;
    } catch (error) {
      return '';
    }
  };

  const formatPrice = (value: number): string => {
    const amount = Number(value) || 0;
    try {
      return new Intl.NumberFormat('es-ES', {
        style: 'currency',
        currency: 'EUR',
      }).format(amount);
    } catch (error) {
      return `${amount} €`;
    }
  };

  const FALLBACK_SOURCE = [
    {
      id: 'camiseta-washed-gris',
      name: 'Grey Core Tee',
      price: 34.95,
      priceLabel: '34,95 €',
      image: 'assets/products/camiseta_washed_gris.png',
      images: [
        'assets/products/camiseta_washed_gris.png',
        'assets/products/camiseta_washed_gris_2.png',
      ],
      categories: ['camisetas'],
      sizes: ['s', 'm', 'l', 'xl', 'xxl'],
      color: 'gris',
      colors: ['gris'],
      desc: 'Camiseta premium lavado gris, corte oversized y tacto suave.',
    },
    {
      id: 'camiseta-washed-negra',
      name: 'Black Core Tee',
      price: 34.95,
      priceLabel: '34,95 €',
      image: 'assets/products/camiseta_washed_negra.png',
      images: [
        'assets/products/camiseta_washed_negra.png',
        'assets/products/camiseta_washed_negra_2.png',
      ],
      categories: ['camisetas'],
      sizes: ['s', 'm', 'l', 'xl', 'xxl'],
      color: 'negro',
      colors: ['negro'],
      desc: 'Camiseta premium lavado negro, corte oversized y tacto suave.',
    },
  ];

  const cloneProduct = (product: UnknownRecord = {}): UnknownRecord => {
    const copy: UnknownRecord = { ...product };
    if (Array.isArray(product.images)) copy.images = [...product.images];
    if (Array.isArray(product.sizes)) copy.sizes = [...product.sizes];
    if (Array.isArray(product.colors)) copy.colors = [...product.colors];
    if (Array.isArray(product.categories))
      copy.categories = [...product.categories];
    if (Array.isArray(product.variants)) {
      copy.variants = product.variants.map((variant) => ({
        ...(variant as UnknownRecord),
      }));
    }
    if (product.variantMap && typeof product.variantMap === 'object') {
      copy.variantMap = Object.entries(
        product.variantMap as Record<string, UnknownRecord>,
      ).reduce(
        (acc, [key, value]) => {
          acc[key] = { ...value };
          return acc;
        },
        {} as Record<string, UnknownRecord>,
      );
    }
    return copy;
  };

  const getFallbackProducts = () =>
    FALLBACK_SOURCE.map((product) => cloneProduct(product));

  const readManualBase = () => {
    if (typeof window === 'undefined' || typeof document === 'undefined')
      return '';

    const globalBase =
      typeof window.__CRONOX_API_BASE__ === 'string'
        ? window.__CRONOX_API_BASE__.trim()
        : '';
    if (globalBase) return globalBase;

    const doc = document.documentElement;
    if (
      doc &&
      typeof doc.dataset?.cronoxApiBase === 'string' &&
      doc.dataset.cronoxApiBase.trim()
    ) {
      return doc.dataset.cronoxApiBase.trim();
    }

    const meta = document.querySelector<HTMLMetaElement>(
      'meta[name="cronox:api-base"]',
    );
    if (meta && typeof meta.content === 'string' && meta.content.trim()) {
      return meta.content.trim();
    }

    const script = document.querySelector<HTMLScriptElement>(
      'script[data-cronox-api-base]',
    );
    if (
      script &&
      typeof script.dataset.cronoxApiBase === 'string' &&
      script.dataset.cronoxApiBase.trim()
    ) {
      return script.dataset.cronoxApiBase.trim();
    }

    return '';
  };

  const detectLocalhostPort = (fallbackPort = '3000') => {
    if (typeof window === 'undefined') return fallbackPort;
    const raw =
      window.__CRONOX_BACKEND_PORT__ != null
        ? String(window.__CRONOX_BACKEND_PORT__).trim()
        : '';
    if (raw) return raw;

    if (typeof document !== 'undefined') {
      const doc = document.documentElement;
      if (doc && typeof doc.dataset?.cronoxBackendPort === 'string') {
        const value = doc.dataset.cronoxBackendPort.trim();
        if (value) return value;
      }
    }

    return String(fallbackPort || '').trim() || '3000';
  };

  const detectApiBase = () => {
    if (typeof window === 'undefined') {
      return 'http://localhost:3000';
    }

    const manualBase = readManualBase();
    if (manualBase) return manualBase;

    const { protocol, hostname, port } = window.location;

    if (/\.app\.github\.dev$/i.test(hostname)) {
      const match = hostname.match(/^(.*)-(\d+)\.app\.github\.dev$/i);
      if (match && match[1]) {
        return `${protocol}//${match[1]}-3000.app.github.dev`;
      }
    }

    const normalizePort = (value?: string | number) => {
      if (!value) return '';
      const raw = String(value).trim();
      if (!raw) return '';
      const num = Number(raw);
      if (!Number.isFinite(num) || num <= 0) return '';
      const defaultPort = protocol === 'https:' ? 443 : 80;
      if (num === defaultPort) return '';
      return String(num);
    };

    const safeJoin = (baseProtocol: string, host: string, basePort = '') => {
      const p = normalizePort(basePort);
      return `${baseProtocol}//${host}${p ? `:${p}` : ''}`;
    };

    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      const backendPort = normalizePort(detectLocalhostPort('3000')) || '3000';
      return safeJoin(protocol, hostname, backendPort);
    }

    if (
      /^192\.168\./.test(hostname) ||
      /^10\./.test(hostname) ||
      /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(hostname)
    ) {
      if (port) {
        return safeJoin(protocol, hostname, port);
      }
      return safeJoin(protocol, hostname, '3000');
    }

    if (port) {
      return safeJoin(protocol, hostname, port);
    }

    return `${protocol}//${hostname}`;
  };

  const normalizeBase = (base: string) => (base || '').replace(/\/$/, '');
  const API_BASE = normalizeBase(detectApiBase());

  const getTrustedImageOrigins = () => {
    const origins = new Set<string>();
    const addOrigin = (value: unknown) => {
      if (typeof value !== 'string' || !value.trim()) return;
      try {
        const url = new URL(
          value,
          typeof g.location?.origin === 'string'
            ? g.location.origin
            : 'http://localhost',
        );
        if (url.protocol === 'https:' || url.protocol === 'http:')
          origins.add(url.origin);
      } catch (error) {
        // Ignore malformed optional origins rather than weakening the allowlist.
      }
    };

    addOrigin(g.location?.origin);
    addOrigin(API_BASE);
    if (Array.isArray(g.CRONOX_TRUSTED_IMAGE_ORIGINS)) {
      g.CRONOX_TRUSTED_IMAGE_ORIGINS.forEach(addOrigin);
    }
    return origins;
  };

  const productImageUrl = (value: unknown, fallback = ''): string => {
    const candidate = externalHttpUrl(value);
    if (!candidate) return fallback;

    try {
      const url = new URL(candidate);
      const trustedOrigin = getTrustedImageOrigins().has(url.origin);
      const publicSupabaseObject =
        url.protocol === 'https:' &&
        /(^|\.)supabase\.co$/i.test(url.hostname) &&
        url.pathname.startsWith('/storage/v1/object/public/');

      return trustedOrigin || publicSupabaseObject ? url.href : fallback;
    } catch (error) {
      return fallback;
    }
  };

  const safeJsonParse = (text: string) => {
    try {
      return JSON.parse(text);
    } catch (error) {
      return null;
    }
  };

  const centsToUnits = (value: number) => (Number(value) || 0) / 100;
  const formatCents = (cents: number) => formatPrice(centsToUnits(cents));

  const pickPrimaryImage = (
    images: Array<{
      url?: string;
      sortOrder?: number;
      isPrimary?: boolean;
    }> = [],
    fallback = '',
  ) => {
    if (!Array.isArray(images)) {
      return fallback || '';
    }

    const byOrder = [...images].sort((a, b) => {
      const sortA = Number(a?.sortOrder ?? 0);
      const sortB = Number(b?.sortOrder ?? 0);
      return sortA - sortB;
    });

    const primary = byOrder.find((img) => img?.isPrimary)?.url;
    const first = byOrder.find((img) => img?.url)?.url;

    return (
      productImageUrl(primary) ||
      productImageUrl(first) ||
      productImageUrl(fallback) ||
      ''
    );
  };

  const normalizeSizeKey = (value?: string | number) => {
    const helper = g.CRONOX_SIZES as
      | { key?: (input: unknown) => string }
      | undefined;
    return (
      helper?.key?.(value) ||
      String(value || '')
        .trim()
        .toUpperCase()
        .replace(/\s+/g, '_')
    );
  };
  const sizeLabel = (value?: string | number) => {
    const helper = g.CRONOX_SIZES as
      | { label?: (input: unknown) => string }
      | undefined;
    return (
      helper?.label?.(value) || normalizeSizeKey(value).replace(/^US_/, 'US ')
    );
  };
  const sortVariants = <T extends { size?: unknown }>(variants: T[]): T[] => {
    const helper = g.CRONOX_SIZES as
      | { order?: (input: unknown) => number }
      | undefined;
    return [...variants].sort(
      (left, right) =>
        (helper?.order?.(left.size) ?? 0) - (helper?.order?.(right.size) ?? 0),
    );
  };

  let priceRefreshTimer: ReturnType<typeof setTimeout> | undefined;
  let priceRefreshAt = Infinity;
  const schedulePriceRefresh = (delay: unknown) => {
    if (typeof delay !== 'number' || delay <= 0) return;
    const due = Date.now() + delay;
    if (due >= priceRefreshAt) return;
    clearTimeout(priceRefreshTimer);
    priceRefreshAt = due;
    priceRefreshTimer = setTimeout(() => {
      priceRefreshAt = Infinity;
      window.dispatchEvent(new CustomEvent('cronox:priceBoundary'));
    }, Math.min(delay + 100, 2147483647));
  };
  const mapVariant = (variant: UnknownRecord = {}, fallbackPriceCents = 0) => {
    schedulePriceRefresh(variant.priceRefreshAfterMs);
    const effectivePriceCents = Number(
      variant.effectivePrice ?? fallbackPriceCents ?? 0,
    );
    const sizeKey = normalizeSizeKey(
      variant.size as string | number | undefined,
    );
    const rawStock = variant.stockQty ?? variant.stock;
    const stockQty = rawStock == null ? null : Number(rawStock);

    return {
      id: variant.id,
      size: sizeLabel(variant.size as string | number | undefined),
      sizeCode: sizeKey,
      sizeKey,
      sku: variant.sku,
      stock: stockQty,
      isActive: Boolean(variant.isActive ?? true),
      priceCents: effectivePriceCents,
      previousPriceCents: variant.previousPrice ?? null,
      price: centsToUnits(effectivePriceCents),
      priceLabel: formatCents(effectivePriceCents),
      isAvailable: Boolean((variant.isActive ?? true) && stockQty !== null && stockQty > 0),
    };
  };

  const mapProduct = (product?: UnknownRecord | null) => {
    if (product) schedulePriceRefresh(product.priceRefreshAfterMs);
    if (!product) return null;

    const productImages = [
      product.imageRecords,
      product.galleryImages,
      product.images,
    ].find((images) => Array.isArray(images) && images.length > 0) as
      | Array<Record<string, unknown> | string>
      | undefined;
    const imageSource =
      productImages ||
      (product.image
        ? [product.image as Record<string, unknown> | string]
        : []);
    const galleryImages = imageSource.length
      ? imageSource
          .map((value) => (typeof value === 'string' ? { url: value } : value))
          .filter((img) => img?.isActive !== false)
          .sort((a, b) => Number(a?.sortOrder ?? 0) - Number(b?.sortOrder ?? 0))
          .map((img) => {
            return {
              id: img.id,
              url: productImageUrl(img?.url),
              alt: String(img?.alt ?? ''),
              sortOrder: Number(img?.sortOrder ?? 0),
              isPrimary: Boolean(img?.isPrimary),
              galleryPositionX: Number(img?.galleryPositionX ?? 50),
              galleryPositionY: Number(img?.galleryPositionY ?? 50),
              galleryZoom: Number(img?.galleryZoom ?? 1),
              galleryFit:
                String(img?.galleryFit ?? 'CONTAIN').toUpperCase() === 'COVER'
                  ? 'COVER'
                  : 'CONTAIN',
              storageKey: img?.storageKey,
              mimeType: img?.mimeType,
              fileSize: img?.fileSize,
              width: img?.width,
              height: img?.height,
              variants:
                img?.variants && typeof img.variants === 'object'
                  ? { ...(img.variants as UnknownRecord) }
                  : null,
            };
          })
          .filter((img) => Boolean(img.url))
      : [];
    const images = galleryImages.map((img) => img.url);
    const primaryImage = pickPrimaryImage(
      (galleryImages as Array<{
        url?: string;
        sortOrder?: number;
        isPrimary?: boolean;
      }>) || [],
      productImageUrl(product.imageUrl) || images[0] || '',
    );
    const rawVariants = Array.isArray(product.variants)
      ? (product.variants as UnknownRecord[])
      : [];
    const variants = sortVariants(
      rawVariants.map((variant) =>
        mapVariant(variant, product.price as number),
      ),
    );
    const variantMap = variants.reduce(
      (acc, variant) => {
        if (variant.sizeKey) {
          acc[variant.sizeKey] = variant;
        }
        return acc;
      },
      {} as Record<string, ReturnType<typeof mapVariant>>,
    );

    const categories = Array.isArray(product.categories)
      ? (product.categories as UnknownRecord[])
          .map((relation) => {
            if (relation?.category && typeof relation.category === 'object') {
              const category = relation.category as UnknownRecord;
              if (category.slug) return category.slug as string;
              if (category.name) return category.name as string;
            }
            if (relation?.slug) return relation.slug as string;
            if (relation?.name) return relation.name as string;
            return undefined;
          })
          .filter(Boolean)
          .map((value) => String(value).toLowerCase())
      : [];

    const sizes = variants.length
      ? variants.map((variant) => variant.size).filter(Boolean)
      : Array.isArray(product.sizes)
        ? (product.sizes as unknown[])
        : [];

    return {
      __fromBackend: true,
      activeLotId: product.activeLotId ?? null,
      backInStock: product.backInStock ?? null,
      id: String(product.slug ?? product.id ?? ''),
      backendId: product.id,
      slug: product.slug,
      name: product.name,
      priceCents: product.price,
      previousPriceCents: product.previousPrice ?? null,
      price: centsToUnits(product.price as number),
      priceLabel: formatCents(product.price as number),
      currency: product.currency || 'EUR',
      sizeSystem: product.sizeSystem || 'APPAREL',
      lastUnitsThreshold: product.lastUnitsThreshold ?? null,
      desc: product.description || product.desc || '',
      image: primaryImage,
      images: images.length ? images : primaryImage ? [primaryImage] : [],
      galleryImages,
      imageRecords: galleryImages,
      categories,
      sizes: sizes.map((size) => String(size || '').toLowerCase()),
      colors: product.colors || [],
      color: product.color || '',
      cardImagePositionX: Number(product.cardImagePositionX ?? 50),
      cardImagePositionY: Number(product.cardImagePositionY ?? 50),
      cardImageZoom: Number(product.cardImageZoom ?? 1),
      variants,
      variantMap,
    };
  };

  const mapCartItem = (item: UnknownRecord = {}) => {
    const variant = (item.variant as UnknownRecord) || {};
    const product = (variant.product as UnknownRecord) || {};
    const priceCents = Number(
      item.priceAtAdd ?? variant.price ?? product.price ?? 0,
    );
    const productImages = Array.isArray(product.images)
      ? (
          product.images as Array<{
            url?: string;
            variants?: unknown;
            width?: unknown;
            height?: unknown;
            sortOrder?: unknown;
            isPrimary?: unknown;
          }>
        )
          .map((img) => ({
            url: productImageUrl(img?.url),
            variants: img?.variants,
            width: img?.width,
            height: img?.height,
            sortOrder: Number(img?.sortOrder ?? 0),
            isPrimary: Boolean(img?.isPrimary),
          }))
          .filter((img) => Boolean(img.url))
      : [];
    const productImage =
      pickPrimaryImage(
        (product.images as Array<{
          url?: string;
          sortOrder?: number;
          isPrimary?: boolean;
        }>) || [],
      ) ||
      productImages[0]?.url ||
      productImageUrl(product.imageUrl) ||
      '';

    const itemImages = Array.isArray(item.images)
      ? (item.images as Array<{ url?: string }>)
          .map((img) => productImageUrl(img?.url))
          .filter(Boolean)
          .map((url) => ({ url }))
      : [];

    return {
      id: item.id,
      variantId: item.variantId,
      editionChanged: !!product.activeLotId && (item.lotAtAdd !== product.activeLotId || Number(item.priceAtAdd) !== Number(variant.effectivePrice ?? variant.price ?? product.price)),
      currentPriceCents: Number(variant.effectivePrice ?? variant.price ?? product.price ?? 0),
      // Keep the authoritative selected variant's availability for cart warnings.
      variant: {
        id: variant.id,
        stock: variant.stockQty ?? variant.stock ?? null,
        isActive: variant.isActive ?? true,
        isAvailable: variant.isAvailable ?? true,
      },
      qty: Number(item.qty) || 0,
      priceCents,
      price: centsToUnits(priceCents),
      priceLabel: formatCents(priceCents),
      size: sizeLabel(variant.size as string | number | undefined),
      sizeCode: normalizeSizeKey(variant.size as string | number | undefined),
      sku: variant.sku,
      imageUrl: productImage || null,
      images: itemImages,
      product: {
        id: product.id,
        slug: product.slug,
        name: product.name,
        currency: product.currency || 'EUR',
        sizeSystem: product.sizeSystem || 'APPAREL',
        lastUnitsThreshold: product.lastUnitsThreshold ?? null,
        image: productImage,
        imageUrl: productImage || productImageUrl(product.imageUrl),
        images: productImages,
        imageRecords: productImages,
      },
    };
  };

  const mapCart = (cart?: UnknownRecord | null) => {
    if (!cart) {
      return {
        id: null,
        items: [],
        itemsCount: 0,
        subtotalCents: 0,
        subtotalLabel: formatCents(0),
      };
    }

    const items = Array.isArray(cart.items)
      ? (cart.items as UnknownRecord[]).map(mapCartItem)
      : [];
    const itemsCount =
      typeof cart.itemsCount === 'number'
        ? cart.itemsCount
        : items.reduce((acc, item) => acc + (Number(item.qty) || 0), 0);
    const subtotalCents = Number(cart.subtotal ?? cart.subtotalCents ?? 0);
    const currency =
      cart.currency ||
      items.find((item) => item?.product?.currency)?.product?.currency ||
      'EUR';

    return {
      id: cart.id,
      items,
      itemsCount,
      subtotalCents,
      subtotalLabel: formatCents(subtotalCents),
      currency,
    };
  };

  const buildUrl = (path: string, query?: QueryRecord) => {
    const normalized = path.startsWith('http')
      ? path
      : `${API_BASE}/${path.replace(/^\//, '')}`;
    const url = new URL(normalized);
    if (query && typeof query === 'object') {
      Object.entries(query).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '') return;
        if (Array.isArray(value)) {
          value.forEach((v) => {
            if (v !== undefined && v !== null && v !== '') {
              url.searchParams.append(key, String(v));
            }
          });
          return;
        }
        url.searchParams.append(key, String(value));
      });
    }
    return url.toString();
  };

  const buildRequestHeaders = (
    customHeaders?: Record<string, string>,
  ): Record<string, string> => {
    return {
      Accept: 'application/json',
      ...(customHeaders || {}),
    };
  };

  const CSRF_COOKIE_NAME = 'cronox_csrf_token';
  const CSRF_HEADER_NAME = 'X-CSRF-Token';
  let csrfInitialization: Promise<string> | null = null;
  let csrfTokenCache = '';

  const readCookie = (name: string) => {
    if (typeof document === 'undefined') return '';
    const prefix = `${encodeURIComponent(name)}=`;
    const match = document.cookie
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(prefix));
    if (!match) return '';

    const value = match.slice(prefix.length);
    try {
      return decodeURIComponent(value);
    } catch (error) {
      return '';
    }
  };

  const ensureCsrfToken = async (): Promise<string> => {
    const existingToken = readCookie(CSRF_COOKIE_NAME) || csrfTokenCache;
    if (existingToken) return existingToken;
    if (csrfInitialization) return csrfInitialization;

    const initialization = (async () => {
      const response = await fetch(buildUrl('/api/auth/csrf'), {
        method: 'GET',
        credentials: 'include',
        headers: { Accept: 'application/json' },
        cache: 'no-store',
      });
      if (!response.ok) {
        throw new Error(
          'No se pudo inicializar la protección de la solicitud.',
        );
      }

      let payload: { csrfToken?: unknown } | null = null;
      try {
        payload = (await response.json()) as { csrfToken?: unknown };
      } catch (error) {
        payload = null;
      }
      const token =
        (typeof payload?.csrfToken === 'string' && payload.csrfToken) ||
        readCookie(CSRF_COOKIE_NAME);
      if (!token) {
        throw new Error(
          'No se pudo obtener el token de protección de la solicitud.',
        );
      }
      csrfTokenCache = token;
      return token;
    })();

    csrfInitialization = initialization;
    try {
      return await initialization;
    } finally {
      csrfInitialization = null;
    }
  };

  const getCsrfHeaders = async (): Promise<Record<string, string>> => ({
    [CSRF_HEADER_NAME]: await ensureCsrfToken(),
  });

  installSessionTransport(API_BASE, getCsrfHeaders);

  const requiresCsrfHeader = (url: string, method: string) => {
    const normalizedMethod = String(method || 'GET').toUpperCase();
    if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(normalizedMethod))
      return false;

    try {
      const pathname = new URL(url).pathname;
      return pathname === '/api' || pathname.startsWith('/api/');
    } catch (error) {
      return false;
    }
  };

  let pendingMe: Promise<UnknownRecord | null> | null = null;
  const userIdentities = new Map<string,string>();
  const rememberIdentities = (value: unknown): void => {
    if (!value || typeof value !== 'object') return;
    if (Array.isArray(value)) { value.forEach(rememberIdentities); return; }
    const record = value as UnknownRecord;
    if (typeof record.identityUid === 'string' && record.id != null) userIdentities.set(String(record.id),record.identityUid);
    Object.values(record).forEach(rememberIdentities);
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('cronox:session-ended', () => {
      pendingMe = null;
      userIdentities.clear();
    });
    window.addEventListener('cronox:userChanged', () => {
      pendingMe = null;
    });
  }

  const request = async <T = unknown>(
    path: string,
    options: RequestOptions = {},
  ): Promise<T> => {
    const url = buildUrl(path, options.query);
    const headers = buildRequestHeaders(options.headers);
    const requestUrl = new URL(url);
    const body = options.body as UnknownRecord | undefined;
    const target = requestUrl.pathname.match(/^\/api\/admin\/users\/(\d+)(?:\/|$)/)?.[1] ||
      (requestUrl.pathname.startsWith('/api/admin/') ? requestUrl.searchParams.get('userId') ||
      (requestUrl.searchParams.get('targetType') === 'user' ? requestUrl.searchParams.get('targetId') : null) ||
      (body?.targetType === 'user' ? String(body.targetId) : null) : null);
    if (target) {
      const params = new URLSearchParams(g.location.search);
      const uid = params.get('id') === target ? params.get('uid') : userIdentities.get(target);
      if (uid) headers['X-Cronox-User-Identity'] = uid;
    }
    const isFormData =
      typeof FormData !== 'undefined' && options.body instanceof FormData;
    const method = options.method || 'GET';
    const mutating = !['GET', 'HEAD'].includes(method.toUpperCase());
    if (mutating) pendingMe = null;
    const config: RequestInit = {
      method,
      headers,
      credentials: 'include',
      signal: options.signal,
    };

    if (options.cache) {
      config.cache = options.cache;
    }

    if (options.body !== undefined) {
      if (isFormData) {
        config.body = options.body as BodyInit;
      } else {
        config.body =
          typeof options.body === 'string'
            ? options.body
            : JSON.stringify(options.body);
        if (!headers['Content-Type'] && !headers['content-type']) {
          headers['Content-Type'] = 'application/json';
        }
      }
    }

    try {
      if (requiresCsrfHeader(url, method)) {
        Object.assign(headers, await getCsrfHeaders());
      }
      const response = await fetch(url, config);
      const text = await response.text();
      const data = text ? safeJsonParse(text) : null;

      if (!response.ok) {
        const error = new Error(
          (data as { message?: string })?.message ||
            `API error ${response.status}`,
        ) as CronoxApiError;
        error.status = response.status;
        error.endpoint = url;
        error.payload = data ?? null;
        const retry = response.headers.get('Retry-After');
        const delay = retry ? (/^\d+(?:\.\d+)?$/.test(retry) ? Number(retry) * 1000 : Date.parse(retry) - Date.now()) : 0;
        if ([429, 503].includes(response.status) && Number.isFinite(delay) && delay > 0) {
          error.retryAfterMs = delay;
        }
        if (response.status === 429) error.message = `Has realizado demasiadas solicitudes. Espera ${Math.max(1, Math.ceil((delay || 1000) / 1000))} segundos antes de volver a intentarlo.`;
        throw error;
      }

      rememberIdentities(data);
      return data as T;
    } catch (error) {
      const err = error as CronoxApiError;
      if (err && typeof err === 'object') {
        if (err.status == null) err.status = 0;
        if (!err.endpoint) err.endpoint = url;
        if (err.payload === undefined) {
          // Request bodies can contain credentials. Never attach them to an
          // exception that a caller may log after a transport failure.
          err.payload = null;
        }
        if (!err.message) {
          err.message = 'Error de red o de conexión';
        }
      }
      throw err;
    } finally {
      if (mutating) pendingMe = null;
    }
  };

  const classifyApiError = (
    rawError: unknown = {},
  ): CronoxApiErrorClassification => {
    const error = (
      rawError && typeof rawError === 'object' ? rawError : {}
    ) as Partial<CronoxApiError>;
    const status = Number(error.status || error.statusCode || 0);
    const message = (error && error.message) || '';
    const payloadMessage =
      (error as { payload?: { message?: string; error?: string } })?.payload
        ?.message ||
      (error as { payload?: { message?: string; error?: string } })?.payload
        ?.error;

    const base: CronoxApiErrorClassification = {
      kind: 'unknown',
      severity: 'error',
      userMessage: 'Ha ocurrido un error inesperado.',
      isRetryable: true,
    };

    if (!status || status === 0 || error?.name === 'TypeError') {
      return {
        ...base,
        kind: 'network',
        userMessage:
          'No pudimos conectar con el servidor. Revisa tu conexión o la API.',
        isRetryable: true,
      };
    }

    if (status === 401 || status === 403) {
      return {
        ...base,
        kind: 'auth',
        userMessage: 'Tu sesión expiró o no tienes permisos para esta acción.',
        isRetryable: false,
      };
    }

    if (status === 404) {
      return {
        ...base,
        kind: 'not-found',
        userMessage: 'Este módulo aún no está disponible en backend.',
        isRetryable: false,
        severity: 'warning',
      };
    }

    if (status === 409) {
      return {
        ...base,
        kind: 'conflict',
        userMessage:
          payloadMessage ||
          'Los datos cambiaron mientras editabas. Recarga antes de guardar de nuevo.',
        isRetryable: true,
        severity: 'warning',
      };
    }

    if (status >= 500) {
      return {
        ...base,
        kind: 'server',
        userMessage: 'El servidor tuvo un error interno. Puedes reintentar.',
        isRetryable: true,
      };
    }

    if (status === 400 || status === 422) {
      return {
        ...base,
        kind: 'validation',
        userMessage: payloadMessage || 'Los datos enviados no son válidos.',
        isRetryable: false,
        severity: 'warning',
      };
    }

    if (message && /fetch|network|cors|dns/i.test(message)) {
      return {
        ...base,
        kind: 'network',
        userMessage:
          'No pudimos conectar con el servidor. Revisa tu conexión o la API.',
        isRetryable: true,
      };
    }

    return base;
  };

  const api = {
    API_BASE,
    formatPrice,
    // Wire Product.price is integer cents. The shared view model exposes
    // priceCents (cents), price (euros), and priceLabel; convert only here.
    normalizeProductResponse: mapProduct,
    getFallbackProducts,
    getCsrfHeaders,
    classifyApiError,
  } as CronoxApi;

  // ===== AUTH =====
  api.register = async (payload: UnknownRecord) => {
    const data = await request<UnknownRecord>('/api/auth/register', {
      method: 'POST',
      body: payload,
    });
    if (data?.verificationRequired === true) return data;
    return (data as { user?: UnknownRecord })?.user || null;
  };

  api.login = async (credentials: UnknownRecord) => {
    const data = await request<UnknownRecord>('/api/auth/login', {
      method: 'POST',
      body: credentials,
    });
    return (data as { user?: UnknownRecord })?.user || null;
  };

  api.logout = async () => {
    await request('/api/auth/logout', { method: 'POST' });
  };

  const readMe = async () => {
    try {
      const data = await request<UnknownRecord>('/api/me', { cache: 'no-store' });
      return data || null;
    } catch (error) {
      const err = error as CronoxApiError;
      if (
        err &&
        (err.status === 401 || err.statusCode === 401)
      ) {
        return null;
      }
      const message =
        (err && err.message) || 'Error obteniendo el usuario autenticado';
      console.error('[CRONOX_API.getMe]', message, err);
      throw error;
    }
  };

  api.getAccreditationStats = async (options: Pick<RequestOptions, 'signal'> = {}) => {
    const data = await request('/api/membership/me/stats', { ...options, cache: 'no-store' });
    return data || null;
  };

  api.getCircleUpgradeStatus = async (options: Pick<RequestOptions, 'signal'> = {}) => {
    const data = await request('/api/upgrade/3-4/status', { ...options, cache: 'no-store' });
    return data || null;
  };

  api.requestCirclePromotion = async () => {
    const data = await request('/api/account/circle/request', {
      method: 'POST',
    });
    return data || null;
  };

  api.requestCircleUpgrade = async (payload: UnknownRecord) => {
    const data = await request('/api/upgrade/3-4', {
      method: 'POST',
      body: payload,
    });
    return data || null;
  };

  api.changePassword = (payload: UnknownRecord) => request('/api/auth/change-password', { method: 'POST', body: payload });

  api.emailChangeStatus = () => request('/api/me/email-change');
  api.requestEmailChange = (newEmail: string) => request('/api/me/email-change', { method: 'POST', body: { newEmail } });
  api.resendEmailChange = () => request('/api/me/email-change/resend', { method: 'POST' });
  api.cancelEmailChange = () => request('/api/me/email-change/cancel', { method: 'POST' });
  api.inspectEmailChange = (payload: UnknownRecord) => request('/api/email-change/inspect', { method: 'POST', body: payload });
  api.confirmEmailChange = (payload: UnknownRecord) => request('/api/email-change/confirm', { method: 'POST', body: payload });

  api.updateMe = async (payload: UnknownRecord) => {
    const data = await request('/api/me', {
      method: 'PUT',
      body: payload,
    });
    return data || null;
  };

  api.getDefaultAddress = async () => {
    const data = await request('/api/me/address');
    return data || null;
  };

  api.upsertAddress = async (payload: UnknownRecord) => {
    const data = await request('/api/me/address', {
      method: 'PUT',
      body: payload,
    });
    return data || null;
  };

  api.getMyOrders = async () => {
    const data = await request('/api/me/orders');
    return Array.isArray(data) ? data : [];
  };

  // ===== ADMIN =====
  const ensureAdminNamespace = () => {
    if (!api.admin) {
      api.admin = {};
    }
    return api.admin;
  };

  const adminApi = ensureAdminNamespace();
  adminApi.mailRequest = (
    path: string,
    method = 'GET',
    body?: UnknownRecord | FormData,
  ) =>
    request(`/api/admin/mail-templates${path}`, {
      method,
      body,
      cache: 'no-store',
    });

  adminApi.downloadExcel = async (module: string, query: QueryRecord = {}) => {
    const allowedModules = new Set([
      'users',
      'orders',
      'products',
      'inventory',
      'circles',
      'promo-codes',
      'audit',
    ]);
    if (!allowedModules.has(module))
      throw new Error('Módulo de exportación no permitido.');
    const url = buildUrl(`/api/admin/exports/${module}`, query);
    const response = await fetch(url, {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
      headers: {
        Accept:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      },
    });
    if (!response.ok) {
      const text = await response.text();
      const payload = text ? safeJsonParse(text) : null;
      console.error('Admin Excel export failed', {
        status: response.status,
        endpoint: url,
        responseType: response.headers.get('content-type') || '',
      });
      const error = new Error(
        'No se ha podido preparar el archivo Excel. Inténtalo de nuevo.',
      ) as CronoxApiError;
      error.status = response.status;
      error.endpoint = url;
      error.payload = payload;
      throw error;
    }
    const contentType = (response.headers.get('content-type') || '')
      .split(';', 1)[0]
      .trim()
      .toLowerCase();
    const excelMime =
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    if (contentType !== excelMime) {
      console.error('Admin Excel export returned an unexpected content type', {
        status: response.status,
        endpoint: url,
        responseType: contentType,
      });
      const error = new Error(
        'No se ha podido preparar el archivo Excel. Inténtalo de nuevo.',
      ) as CronoxApiError;
      error.status = response.status;
      error.endpoint = url;
      error.payload = null;
      throw error;
    }
    const disposition = response.headers.get('content-disposition') || '';
    const match = disposition.match(/filename="?([^";]+)"?/i);
    return {
      blob: await response.blob(),
      filename: match?.[1] || `cronox_${module}.xlsx`,
    };
  };

  const badgeTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();
  function refreshBackInStock(badge: HTMLElement) {
    clearTimeout(badgeTimers.get(badge));
    const start = Date.parse(badge.dataset.startsAt || ''), end = Date.parse(badge.dataset.expiresAt || '');
    const now = Date.now();
    badge.hidden = !(now >= start && now < end);
    const lastUnits = badge.parentElement?.querySelector<HTMLElement>('.product-last-units');
    if (lastUnits) lastUnits.hidden = !badge.hidden;
    const next = now < start ? start : end;
    if (Number.isFinite(next) && next > now) badgeTimers.set(badge, setTimeout(() => {
      if (badge.isConnected) refreshBackInStock(badge);
    }, Math.min(next - now, 2147483647)));
  }
  const refreshCardBadges = () => document.querySelectorAll<HTMLElement>('.product-back-in-stock').forEach(refreshBackInStock);
  window.addEventListener('pageshow', refreshCardBadges);
  document.addEventListener('visibilitychange', refreshCardBadges);

  const stockApi: NonNullable<Window['CRONOX_STOCK']> = {
    hasLastUnits,
    productStockStatus,
    soldOutSizeCount,
    decorateLastUnits(card: HTMLElement, product: UnknownRecord) {
      card.querySelectorAll('.product-last-units').forEach(badge => badge.remove());
      const media = card.querySelector('.product-media, .cart-upsell__media');
      const status = productStockStatus(product.variants, product.lastUnitsThreshold);
      if (!media || status !== 'low') return;
      const badge = document.createElement('span');
      badge.className = 'product-last-units';
      badge.appendChild(document.createTextNode('ÚLTIMAS UNIDADES'));
      media.appendChild(badge);
    },
    classifyVariantStock,
    availableStock,
    classifyStock,
    decoratePrice(price: HTMLElement, product: UnknownRecord) {
      const previous = Number(product.previousPriceCents);
      const current = Number(product.priceCents);
      price.classList.toggle('web-offer-price', previous > current && current > 0);
      if (!(previous > current && current > 0)) return;
      const old = document.createElement('del');
      old.className = 'web-offer-price__previous';
      old.setAttribute('aria-label', 'Precio anterior');
      old.textContent = formatCents(previous);
      const sale = document.createElement('strong');
      sale.setAttribute('aria-label', 'Precio de oferta');
      sale.textContent = formatCents(current);
      price.replaceChildren(old, document.createTextNode(' '), sale);
    },
    decoratePurchase(
      price: HTMLElement,
      button: HTMLButtonElement,
      product: UnknownRecord,
    ) {
      stockApi.decoratePrice(price, product);
      const status = productStockStatus(product.variants, product.lastUnitsThreshold);
      let row = price.parentElement;
      if (!row?.classList.contains('stock-price-row')) {
        row = document.createElement('div');
        row.className = 'stock-price-row';
        price.replaceWith(row);
        row.appendChild(price);
      }
      row.querySelector('.stock-status')?.remove();
      price.classList.remove('price--out-of-stock');
      if (status === 'low' || status === 'out_of_stock') {
        const label = document.createElement('span');
        label.className = `stock-status stock-status--${status === 'low' ? 'low' : 'out'}`;
        label.appendChild(document.createTextNode(status === 'low' ? 'Últimas unidades' : 'Agotado'));
        row.appendChild(label);
      }
      button.textContent =
        status === 'out_of_stock' ? 'AGOTADO' : 'Añadir al carrito';
      button.classList.toggle(
        'product-cta--disabled',
        status === 'out_of_stock',
      );
      if (status === 'out_of_stock') button.disabled = true;
      button.setAttribute('aria-disabled', String(button.disabled));
    },
    decorateCard(
      card: HTMLElement,
      price: HTMLElement,
      product: UnknownRecord,
    ) {
      stockApi.decoratePrice(price, product);
      const status = productStockStatus(product.variants, product.lastUnitsThreshold);
      card.querySelector('.product-restock')?.remove();
      const oldBadge = card.querySelector<HTMLElement>('.product-back-in-stock');
      if (oldBadge) { clearTimeout(badgeTimers.get(oldBadge)); oldBadge.remove(); }
      stockApi.decorateLastUnits(card, product);
      const badgeWindow = product.backInStock as { startsAt?: string; expiresAt?: string } | null;
      const media = card.querySelector('.product-media');
      if (media && badgeWindow?.startsAt && badgeWindow.expiresAt && (status === 'low' || status === 'in_stock')) {
        const badge = document.createElement('span');
        badge.className = 'product-back-in-stock';
        badge.textContent = 'BACK IN STOCK';
        badge.dataset.startsAt = badgeWindow.startsAt;
        badge.dataset.expiresAt = badgeWindow.expiresAt;
        media.append(badge);
        refreshBackInStock(badge);
      }
      if (status === 'out_of_stock') {
        const media = card.querySelector('.product-media');
        if (media) {
          const block = document.createElement('div');
          block.className = 'product-restock';
          const label = document.createElement('span');
          label.className = 'product-restock__label';
          label.textContent = 'Agotado';
          const notify = document.createElement('button');
          notify.type = 'button';
          notify.textContent = 'Avisarme';
          notify.setAttribute('aria-label', `Avisarme cuando vuelva ${product.name || 'este producto'}`);
          notify.addEventListener('click', event => {
            event.preventDefault(); event.stopPropagation();
            window.dispatchEvent(new CustomEvent('cronox:restockOpen', { detail: { product } }));
          });
          block.append(label, notify); media.append(block);
        }
      }
      card.classList.remove(
        'product-card--out-of-stock',
        'product-card--low-stock',
        'product-card--in-stock',
      );
      if (status !== 'unknown') card.classList.add(
        `product-card--${status === 'low' ? 'low-stock' : status.replace(/_/g, '-')}`,
      );
      let row = price.parentElement;
      if (!row?.classList.contains('product-card__price-row')) {
        row = document.createElement('div');
        row.className = 'product-card__price-row';
        price.replaceWith(row);
        row.appendChild(price);
      }
      card.querySelectorAll('.product-card__stock-label, .stock-status').forEach(label => label.remove());
    },
  };

  g.CRONOX_STOCK = stockApi;

  adminApi.getDashboard = async () => {
    return request('/api/admin/dashboard');
  };

  adminApi.getPendingCounts = async () => {
    return request('/api/admin/dashboard/pending-counts');
  };

  adminApi.listCircleUpgradeRequests = async (
    queryOrStatus: string | QueryRecord = 'PENDING',
    queryOverride: QueryRecord = {},
  ) => {
    const query =
      typeof queryOrStatus === 'string'
        ? { status: queryOrStatus, ...queryOverride }
        : { ...queryOrStatus };
    return request('/api/admin/circle-upgrades/3-4', { query });
  };

  adminApi.approveCircleUpgrade = async (
    id: number | string,
    payload: UnknownRecord = {},
  ) => {
    return request(
      `/api/admin/circle-upgrades/3-4/${encodeURIComponent(id)}/approve`,
      {
        method: 'PATCH',
        body: payload,
      },
    );
  };

  adminApi.denyCircleUpgrade = async (
    id: number | string,
    payload: UnknownRecord = {},
  ) => {
    return request(
      `/api/admin/circle-upgrades/3-4/${encodeURIComponent(id)}/deny`,
      {
        method: 'PATCH',
        body: payload,
      },
    );
  };

  adminApi.listAutoCircleRequests = async (
    queryOrStatus: string | QueryRecord = 'PENDING',
    queryOverride: QueryRecord = {},
  ) => {
    const query =
      typeof queryOrStatus === 'string'
        ? { status: queryOrStatus, ...queryOverride }
        : { ...queryOrStatus };
    return request('/api/admin/requests/2-3', { query });
  };

  adminApi.listAdminProducts = async (query: QueryRecord = {}) => {
    return request('/api/admin/products', { query });
  };
  adminApi.getInPersonPurchaseOptions = async (userId: number | string) =>
    request(`/api/admin/users/${encodeURIComponent(userId)}/in-person-purchase-options`, { cache: 'no-store' });
  adminApi.createInPersonPurchase = async (
    userId: number | string,
    payload: ManualPurchasePayload,
    idempotencyKey: string,
  ) => request(`/api/admin/users/${encodeURIComponent(userId)}/in-person-purchases`, {
    method: 'POST',
    body: payload,
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  adminApi.getInPersonPurchaseForEdit = (userId: number | string, orderId: number | string) =>
    request(`/api/admin/users/${encodeURIComponent(userId)}/in-person-purchases/${encodeURIComponent(orderId)}`, { cache: 'no-store' }) as Promise<ManualPurchaseEditResponse>;
  adminApi.editInPersonPurchase = (userId: number | string, orderId: number | string, payload: ManualPurchaseEditPayload, key: string) =>
    request(`/api/admin/users/${encodeURIComponent(userId)}/in-person-purchases/${encodeURIComponent(orderId)}`, { method: 'PATCH', body: payload, headers: { 'Idempotency-Key': key } });
  adminApi.setManualStatisticsExclusion = async (orderId: number | string, excluded: boolean, key: string) =>
    request(`/api/admin/orders/${encodeURIComponent(orderId)}/statistics-exclusion`, {
      method: 'POST', body: { excludedFromStatistics: excluded }, headers: { 'Idempotency-Key': key },
    });
  adminApi.voidInPersonPurchase = async (orderId: number | string, reason: string) =>
    request(`/api/admin/orders/${encodeURIComponent(orderId)}/void-manual`, {
      method: 'POST',
      body: { reason },
    });
  adminApi.getProductOrder = async () =>
    request('/api/admin/products/order', { cache: 'no-store' });
  adminApi.saveProductOrder = async (productIds: number[]) =>
    request('/api/admin/products/order', {
      method: 'PATCH',
      body: { productIds },
    });

  adminApi.getAdminProduct = async (id: number | string) => {
    return request(`/api/admin/products/${encodeURIComponent(id)}`);
  };

  adminApi.listInventory = async (query: QueryRecord = {}) => {
    return request('/api/admin/inventory', { query, cache: 'no-store' });
  };

  adminApi.getInventorySummary = async () => {
    return request('/api/admin/inventory/summary', { cache: 'no-store' });
  };

  adminApi.getInventoryProduct = async (id: number | string) => {
    return request(`/api/admin/inventory/${encodeURIComponent(id)}`, {
      cache: 'no-store',
    });
  };

  adminApi.updateInventory = async (
    id: number | string,
    payload: UnknownRecord,
  ) => {
    return request(`/api/admin/inventory/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    });
  };

  adminApi.getInventoryHistory = async (
    id: number | string,
    query: QueryRecord = {},
  ) => {
    return request(`/api/admin/inventory/${encodeURIComponent(id)}/history`, {
      query,
      cache: 'no-store',
    });
  };

  adminApi.createAdminProduct = async (
    payload: UnknownRecord,
    idempotencyKey: string,
  ) => {
    return request('/api/admin/products', {
      method: 'POST',
      body: payload,
      headers: { 'Idempotency-Key': idempotencyKey },
    });
  };

  adminApi.updateAdminProduct = async (
    id: number | string,
    payload: UnknownRecord,
  ) => {
    return request(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    });
  };

  adminApi.deleteAdminProduct = async (id: number | string) => {
    return request(`/api/admin/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  };

  adminApi.deleteProductImage = async (
    productId: number | string,
    imageId: number | string,
    expectedUpdatedAt: string,
  ) => {
    return request(
      `/api/admin/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(imageId)}`,
      {
        method: 'DELETE',
        body: { expectedUpdatedAt },
      },
    );
  };

  adminApi.updateProductCategories = async (
    id: number | string,
    categoryIds: number[],
  ) => {
    return request(`/api/admin/products/${encodeURIComponent(id)}/categories`, {
      method: 'PATCH',
      body: { categoryIds },
    });
  };

  adminApi.listAdminCategories = async (query: QueryRecord = {}) => {
    return request('/api/admin/categories', { query });
  };
  adminApi.createAdminCategory = (payload: UnknownRecord) => request('/api/admin/categories', { method: 'POST', body: payload });
  adminApi.updateAdminCategory = (id: number, payload: UnknownRecord) => request(`/api/admin/categories/${id}`, { method: 'PATCH', body: payload });

  adminApi.uploadProductImages = async (files: File[] = []) => {
    const images: UnknownRecord[] = [];
    const results = await Promise.allSettled(
      files.map(async (file) => {
        const formData = new FormData();
        formData.append('files', file);
        return request('/api/admin/products/upload-images', {
          method: 'POST',
          body: formData,
        }) as Promise<{ urls?: string[]; images?: UnknownRecord[] } | null>;
      }),
    );
    results.forEach((entry) => {
      if (entry.status !== 'fulfilled') return;
      const result = entry.value;
      if (Array.isArray(result?.images)) images.push(...result.images);
      else if (Array.isArray(result?.urls))
        images.push(...result.urls.map((url) => ({ url })));
    });
    return {
      urls: images.map((image) => String(image.url || '')).filter(Boolean),
      images,
      failures: results.filter((entry) => entry.status === 'rejected').length,
    };
  };

  adminApi.listPromoCodes = async (query: QueryRecord = {}) => {
    return request('/api/admin/promo-codes', { query });
  };

  adminApi.getAuditLogs = async (query: QueryRecord = {}) => {
    return request('/api/admin/audit-logs', { query });
  };
  adminApi.clearActivity = () => request('/api/admin/audit-logs', { method: 'DELETE', body: { confirmation: 'DELETE_ALL_ACTIVITY' } });

  adminApi.getUserDetail = async (id: number | string) => {
    return request(`/api/admin/users/${encodeURIComponent(id)}`);
  };

  adminApi.getUserEditOptions = async () => {
    return request('/api/admin/users/edit-options');
  };

  adminApi.updateAdminUser = async (
    id: number | string,
    payload: UnknownRecord,
  ) => {
    return request(`/api/admin/users/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    });
  };

  adminApi.deleteAdminUser = async (id: number | string, payload: UnknownRecord) => {
    return request(`/api/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE', body: payload });
  };

  adminApi.getUserAuditLogs = async (id: number | string) => {
    return request(`/api/admin/users/${encodeURIComponent(id)}/audit-logs`);
  };

  adminApi.getUserAnalyticsSummary = async (id: number | string) => {
    return request(
      `/api/admin/users/${encodeURIComponent(id)}/analytics/summary`,
    );
  };

  adminApi.getUserAnalyticsProducts = async (id: number | string) => {
    return request(
      `/api/admin/users/${encodeURIComponent(id)}/analytics/products`,
    );
  };

  adminApi.getUserAnalyticsTimeline = async (
    id: number | string,
    query: QueryRecord = {},
  ) => {
    return request(
      `/api/admin/users/${encodeURIComponent(id)}/analytics/timeline`,
      { query },
    );
  };

  adminApi.getUserLoginHistory = async (
    id: number | string,
    query: QueryRecord = {},
  ) => {
    return request(`/api/admin/users/${encodeURIComponent(id)}/login-history`, {
      query,
    });
  };

  // ✅ FIX: Endpoints por usuario (Solicitudes / Pedidos)
  adminApi.getUserRequests = async (
    id: number | string,
    query: QueryRecord = {},
  ) => {
    if (id == null || id === '') {
      const error = new Error('userId requerido') as CronoxApiError;
      error.status = 400;
      error.endpoint = 'admin.getUserRequests';
      throw error;
    }
    return request<AdminUserRequestsResponse>(
      `/api/admin/users/${encodeURIComponent(id)}/requests`,
      { query },
    );
  };

  adminApi.getUserOrders = async (
    id: number | string,
    query: QueryRecord = {},
  ) => {
    if (id == null || id === '') {
      const error = new Error('userId requerido') as CronoxApiError;
      error.status = 400;
      error.endpoint = 'admin.getUserOrders';
      throw error;
    }
    return request<AdminUserOrdersResponse>(
      `/api/admin/users/${encodeURIComponent(id)}/orders`,
      {
        query,
      },
    );
  };

  adminApi.listAdminOrders = async (query: QueryRecord = {}) => {
    return request('/api/admin/orders', { query });
  };

  adminApi.listUsers = async (query: QueryRecord = {}) => {
    return request('/api/admin/users', { query });
  };

  adminApi.getUserList = async (query: QueryRecord = {}) => {
    return request('/api/admin/users', { query });
  };

  adminApi.listAdminNotes = async (query: QueryRecord = {}) => {
    return request('/api/admin/notes', { query });
  };

  adminApi.createAdminNote = async (payload: UnknownRecord) => {
    return request('/api/admin/notes', {
      method: 'POST',
      body: payload,
    });
  };

  adminApi.updateAdminNote = async (
    id: number | string,
    payload: UnknownRecord,
  ) => {
    return request(`/api/admin/notes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    });
  };

  adminApi.deleteAdminNote = async (id: number | string) => {
    return request(`/api/admin/notes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  };

  adminApi.createPromoCode = async (payload: UnknownRecord) => {
    return request('/api/admin/promo-codes', {
      method: 'POST',
      body: payload,
    });
  };

  adminApi.updatePromoCode = async (
    id: number | string,
    payload: UnknownRecord,
  ) => {
    return request(`/api/admin/promo-codes/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    });
  };

  adminApi.deletePromoCode = async (id: number | string) => {
    return request(`/api/admin/promo-codes/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  };

  // ===== FAVORITES =====
  const normalizeProductId = (value: unknown) => {
    // [FAVORITES_FIX]
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
  };

  const mapFavoriteProduct = (product: UnknownRecord) => {
    if (!product) return null;
    return mapProduct(product);
  };

  api.getFavorites = async () => {
    // [FAVORITES_BACKEND_ONLY] [FAVORITES_FIX]
    const data = await request('/api/favorites', { cache: 'no-store' });
    return Array.isArray(data)
      ? data.map((item) => ({
          id: item.id ?? item.productId,
          productId: item.productId ?? item.product?.id,
          createdAt: item.createdAt,
          product: mapFavoriteProduct(item.product),
        }))
      : [];
  };

  api.addFavorite = async (productId: unknown) => {
    // [FAVORITES_BACKEND_ONLY] [FAVORITES_FIX]
    const normalizedId = normalizeProductId(productId);
    if (normalizedId == null)
      throw new Error('productId inválido para favoritos');

    return request('/api/favorites', {
      method: 'POST',
      body: { productId: normalizedId },
    });
  };

  api.toggleFavorite = async (productId: unknown) => {
    const normalizedId = normalizeProductId(productId);
    if (normalizedId == null)
      throw new Error('productId inválido para favoritos');

    return request('/api/favorites/toggle', {
      method: 'POST',
      body: { productId: normalizedId },
    });
  };

  api.removeFavorite = async (productId: unknown) => {
    // [FAVORITES_BACKEND_ONLY] [FAVORITES_FIX]
    const normalizedId = normalizeProductId(productId);
    if (normalizedId == null)
      throw new Error('productId inválido para favoritos');

    await request(`/api/favorites/${normalizedId}`, { method: 'DELETE' });
  };

  // ===== CATÁLOGO / PRODUCTOS =====
  const getProductsPage = async (query: QueryRecord = {}) => {
    const data = await request('/api/products', { query, cache: 'no-store' });
    if (!data || !Array.isArray((data as { items?: unknown[] }).items)) {
      throw new Error('Formato inesperado de productos');
    }
    return {
      products: (data as { items: UnknownRecord[] }).items.map((product) =>
        mapProduct(product),
      ),
      meta: ((data as { meta?: UnknownRecord }).meta || {}) as UnknownRecord,
    };
  };

  api.getMe = () => {
    if (pendingMe) return pendingMe;
    const reading = readMe().finally(() => {
      if (pendingMe === reading) pendingMe = null;
    });
    pendingMe = reading;
    return reading;
  };
  api.getProductsPage = getProductsPage;

  api.getProducts = async (query: QueryRecord = {}) => {
    const response = await getProductsPage(query);
    return Array.isArray(response?.products) ? response.products : [];
  };

  api.getProductSuggestions = async (
    search: string,
    query: QueryRecord = {},
  ) => {
    const data = (await request('/api/products/suggestions', {
      query: { ...query, search },
    })) as { items?: UnknownRecord[] };
    return Array.isArray(data?.items)
      ? data.items.map((item) => {
          const priceCents = Number(item.price ?? 0);
          return {
            id: item.id,
            slug: item.slug,
            name: item.name,
            priceCents,
            price: centsToUnits(priceCents),
            priceLabel: formatCents(priceCents),
            image: productImageUrl(item.imageUrl) || '',
            imageRecord:
              item.image && typeof item.image === 'object'
                ? {
                    ...(item.image as UnknownRecord),
                    url: productImageUrl(
                      (item.image as UnknownRecord).url || item.imageUrl,
                    ),
                  }
                : { url: productImageUrl(item.imageUrl) || '' },
            category:
              item.category && typeof item.category === 'object'
                ? { ...(item.category as UnknownRecord) }
                : null,
          };
        })
      : [];
  };

  api.getProductBySlug = async (
    slug: string,
    options: { cache?: RequestCache } = {},
  ) => {
    if (!slug) return null;
    const data = await request(`/api/products/${encodeURIComponent(slug)}`, {
      cache: options.cache ?? 'no-store',
    });
    return mapProduct(data as UnknownRecord);
  };

  api.getCategories = async (query: QueryRecord = {}) => {
    const data = await request('/api/categories', { query });
    return Array.isArray((data as { items?: unknown[] })?.items)
      ? (data as { items: unknown[] }).items
      : [];
  };

  api.getAllCategories = () => loadCategoryPages(query => request('/api/categories', { query, cache: 'no-store' }));
  adminApi.listAllAdminCategories = () => loadCategoryPages(query => request('/api/admin/categories', { query, cache: 'no-store' }));

  api.getCategoryProducts = async (slug: string, query: QueryRecord = {}) => {
    const data = (await request(
      `/api/categories/${encodeURIComponent(slug)}/products`,
      {
        query,
        cache: 'no-store',
      },
    )) as {
      category?: UnknownRecord;
      products?: { items?: UnknownRecord[]; meta?: UnknownRecord };
    };
    return {
      category: data?.category || null,
      products: Array.isArray(data?.products?.items)
        ? data.products.items.map((product) => mapProduct(product))
        : [],
      meta: data?.products?.meta || null,
    };
  };

  // ===== CARRITO =====
  const withGuestCartRecovery = async <T>(
    operation: () => Promise<T>,
  ): Promise<T> => {
    try {
      return await operation();
    } catch (error) {
      const err = error as CronoxApiError;
      const isUnauthorized = err?.status === 401 || err?.statusCode === 401;
      if (!isUnauthorized) throw error;

      // An expired/revoked access cookie must not leave the browser unable to
      // use a guest cart. The real logout endpoint validates any refresh
      // session, transfers its cart to anonymous ownership when possible, and
      // clears stale HttpOnly auth cookies before this one safe retry.
      await api.logout();
      return operation();
    }
  };

  const mapCartResponse = (data: unknown) => {
    if (!data || !Array.isArray((data as UnknownRecord).items)) {
      throw new Error('CART_RESPONSE_INVALID');
    }
    return mapCart(data as UnknownRecord);
  };

  api.getCart = async () => {
    const data = await withGuestCartRecovery(() => request('/api/cart', { cache: 'no-store' }));
    return mapCartResponse(data);
  };

  api.addCartItem = async ({
    variantId,
    qty,
    operationKey = crypto.randomUUID(),
  }: {
    variantId: number | string;
    qty: number;
    operationKey?: string;
  }) => {
    const data = await withGuestCartRecovery(() =>
      request('/api/cart/items', {
        method: 'POST',
        body: { variantId, qty },
        headers: { 'Idempotency-Key': operationKey },
      }),
    );
    return mapCartResponse(data);
  };

  api.updateCartItem = async (itemId: number | string, qty: number, expectedQty?: number) => {
    const operationKey = crypto.randomUUID();
    const data = await withGuestCartRecovery(() =>
      request(`/api/cart/items/${itemId}`, {
        method: 'PATCH',
        body: { qty, ...(expectedQty == null ? {} : { expectedQty }) },
        headers: { 'Idempotency-Key': operationKey },
      }),
    );
    return mapCartResponse(data);
  };

  api.removeCartItem = async (itemId: number | string) => {
    const data = await withGuestCartRecovery(() =>
      request(`/api/cart/items/${itemId}`, {
        method: 'DELETE',
      }),
    );
    return mapCartResponse(data);
  };

  api.clearCart = async () => {
    const data = await withGuestCartRecovery(() =>
      request('/api/cart', { method: 'DELETE' }),
    );
    return mapCartResponse(data);
  };

  // ===== ENVÍOS / CHECKOUT =====
  api.getShippingMethods = async (
    params: { country?: string; itemsTotalCents?: number } = {},
  ) => {
    const query: QueryRecord = {};

    if (params.country) {
      query.country = params.country;
    }

    if (typeof params.itemsTotalCents === 'number') {
      query.itemsTotal = params.itemsTotalCents;
    }

    const data = await request('/api/shipping-methods', { query });
    return Array.isArray(data)
      ? data.map((method: UnknownRecord) => ({
          ...method,
          priceLabel: formatCents(
            Number(
              method.priceCents ?? method.amountCents ?? method.price ?? 0,
            ),
          ),
        }))
      : [];
  };

  api.getCheckoutSummary = async (
    params: {
      shippingMethod?: string;
      promoCode?: string;
      guestEmail?: string;
    } = {},
  ) => {
    const query: QueryRecord = {};

    if (params.shippingMethod) {
      query.shippingMethod = params.shippingMethod;
    }
    if (params.promoCode) {
      query.promoCode = params.promoCode;
    }
    if (params.guestEmail) {
      query.guestEmail = params.guestEmail;
    }

    const data = (await request('/api/checkout/summary', {
      query,
    })) as UnknownRecord;
    const cart = mapCart(data?.cart as UnknownRecord);
    const methods = Array.isArray(data?.shippingMethods)
      ? (data.shippingMethods as UnknownRecord[]).map((method) => {
          const rawPrice = Number(method.price ?? 0);
          const priceCents = Number(
            method.priceCents ?? method.amountCents ?? rawPrice ?? 0,
          );
          const amountCents = Number(
            method.amountCents ?? method.priceCents ?? rawPrice ?? priceCents,
          );
          return {
            ...method,
            priceCents,
            amountCents,
            priceLabel: formatCents(priceCents),
          };
        })
      : [];

    const selectedRaw = data?.selectedShippingMethod as
      | UnknownRecord
      | undefined;
    const selectedShippingMethod =
      methods.find((method: UnknownRecord) => {
        if (selectedRaw?.id != null) {
          return method.id === selectedRaw.id;
        }
        if (selectedRaw?.code) {
          return method.code === selectedRaw.code;
        }
        return false;
      }) ||
      selectedRaw ||
      methods[0] ||
      null;

    const totals = {
      subtotalCents: Number(
        (data?.totals as UnknownRecord)?.subtotalCents ?? 0,
      ),
      shippingCents: Number(
        (data?.totals as UnknownRecord)?.shippingCents ?? 0,
      ),
      discountCents: Number(
        (data?.totals as UnknownRecord)?.discountCents ?? 0,
      ),
      totalCents: Number((data?.totals as UnknownRecord)?.totalCents ?? 0),
    };

    return {
      cart,
      currency: (data?.currency as string) || 'EUR',
      shippingMethods: methods,
      selectedShippingMethod,
      totals,
      appliedPromo: data?.appliedPromo ?? null,
      promoPolicy: data?.promoPolicy ?? null,
    };
  };

  api.applyPromoCode = async (
    payload: {
      code?: string;
      shippingMethod?: string;
      guestEmail?: string;
    } = {},
  ) => {
    const body: Record<string, unknown> = {
      code: payload.code,
    };

    if (payload.shippingMethod) {
      body.shippingMethod = payload.shippingMethod;
    }
    if (payload.guestEmail) {
      body.guestEmail = payload.guestEmail;
    }

    return request('/api/checkout/apply-promo', {
      method: 'POST',
      body,
    });
  };

  // ===== ADAPTADORES DE PRODUCTO (fallback) =====
  const ensureFallbackList = (list?: UnknownRecord[]) => {
    if (Array.isArray(list) && list.length) {
      return list.map(cloneProduct);
    }
    return getFallbackProducts();
  };

  const adaptProducts = (
    rawList: UnknownRecord[],
    fallbackList: UnknownRecord[],
  ) => {
    if (!Array.isArray(rawList)) {
      return [];
    }

    const alreadyMapped = rawList.every(
      (item) => item && (item as { __fromBackend?: boolean }).__fromBackend,
    );
    if (alreadyMapped) {
      return rawList.map(cloneProduct);
    }

    const fallback = ensureFallbackList(fallbackList);

    return rawList.map((item, index) => {
      const source = typeof item === 'object' && item ? item : {};
      const template = cloneProduct(
        (fallback[index % fallback.length] || {}) as UnknownRecord,
      );
      const priceValue =
        source.price != null
          ? Number(source.price)
          : Number(template.price) || 0;
      const basePriceLabel =
        source.priceLabel || template.priceLabel || formatPrice(priceValue);

      const templateImages = Array.isArray(template.images)
        ? [...template.images]
        : [];
      const sourceImages = Array.isArray(source.images)
        ? [...source.images]
        : [];
      const mergedImages = sourceImages.length ? sourceImages : templateImages;
      const candidateImage =
        source.image ||
        mergedImages[0] ||
        template.image ||
        templateImages[0] ||
        '';
      const uniqueImages: string[] = [];
      const pushImage = (value: unknown) => {
        const clean = productImageUrl(value);
        if (clean && !uniqueImages.includes(clean)) {
          uniqueImages.push(clean);
        }
      };
      pushImage(candidateImage);
      mergedImages.forEach(pushImage);
      const safeCandidateImage = productImageUrl(candidateImage);

      return {
        ...template,
        ...source,
        id:
          source.id != null
            ? String(source.id)
            : template.id || `product-${index + 1}`,
        name: source.name || template.name || 'Producto CRONOX',
        price: priceValue,
        priceLabel: basePriceLabel || formatPrice(priceValue),
        image:
          safeCandidateImage ||
          uniqueImages[0] ||
          productImageUrl(template.image) ||
          '',
        images: uniqueImages,
        categories:
          Array.isArray(source.categories) && source.categories.length
            ? source.categories
            : template.categories || [],
        sizes:
          Array.isArray(source.sizes) && source.sizes.length
            ? source.sizes
            : template.sizes || [],
        colors:
          Array.isArray(source.colors) && source.colors.length
            ? source.colors
            : template.colors || [],
        color: source.color || template.color || '',
        desc: source.desc || template.desc || '',
      };
    });
  };

  api.adaptProducts = adaptProducts;
  api.ensureFallbackList = ensureFallbackList;
  api.cloneProduct = cloneProduct;

  g.CRONOX_SECURITY = Object.freeze({
    escapeHtml,
    externalHttpUrl,
    productImageUrl,
  });
  g.CRONOX_API = api;
  g.CRONOX_API_BASE = API_BASE;
})();
