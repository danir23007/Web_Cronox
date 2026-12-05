import { lockWelcomeBenefit, recordWelcomePurchase } from '../users/welcome-benefit';
import { blackFridayDiscountPolicy, BlackFridayDiscountPolicy, BLACK_FRIDAY_PROMO_MESSAGE, hasSnapshotPromo, promoDeadline } from '../common/black-friday-discounts';
import { resolveWebPrice, WebOffer } from '../products/web-offer';
// [ORDERS] Lógica de negocio para checkout y pedidos
import { allocateLots, consumeLots, returnLots } from '../inventory-lots/lot-ledger';
import { freezeCheckoutLots } from '../inventory-lots/lot-financial';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { createHash, randomUUID } from 'crypto';
import { ACCOUNT_FIRST_NAME_MAX, ACCOUNT_LAST_NAME_MAX } from '../common/account-name-policy';
import {
  CustomerActivityEventType,
  OrderStatus,
  Prisma,
  PromoCodeType,
  Role,
} from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import {
  CartService,
  cartInclude,
  type CartWithItems,
} from '../cart/cart.service';
import { TaxConfigService } from '../common/tax/tax-config.service';
import { PrismaService } from '../prisma/prisma.service';
import { HistorialService } from '../historial/historial.service';
import { CreateCheckoutSessionDto } from './dto/create-checkout-session.dto';
import { PaginationDto } from './dto/pagination.dto';
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  ShippingMethodOption,
  ShippingMethodsService,
} from '../shipping-methods/shipping-methods.service';
import { ShippingMethodCode } from '../common/enums/shipping-method-code.enum';
import { hasAnyRole } from '../common/roles.utils';
import {
  normalizeAddressCountryForRead,
  normalizeCountry,
  UNSUPPORTED_COUNTRY_MESSAGE,
} from '../common/country';
import { GuestOrderAccountService } from './guest-order-account.service';
import { normalizeEmail } from '../common/email';
import { admitBankReservation } from './bank-transfer-policy';
import { variantSizeLabel } from '../products/product-size-system';
import { assertStripeWebhookFence } from '../payments/stripe-webhook-fence';
import { CHECKOUT_PRESENCE_MS, CHECKOUT_DEPARTURE_GRACE_MS, CHECKOUT_PAYMENT_WINDOW_MS } from './checkout-reservation-policy';

const DEFAULT_CURRENCY = 'EUR';
const CHECKOUT_SNAPSHOT_TTL_MS = CHECKOUT_PRESENCE_MS;
const CONFIRMATION_EMAIL_CLAIM_STALE_MS = 10 * 60 * 1000;
const ACTIVE_CHECKOUT_SNAPSHOT_STATUSES = [
  'RESERVED',
  'PAYMENT_INTENT_CREATING',
  'PAYMENT_BOUND',
  'REPLACEMENT_PENDING',
  'MISSING_RECOVERY_PENDING',
  'DISPUTED',
  'BANK_TRANSFER_PENDING',
];
const EXPIRABLE_CHECKOUT_SNAPSHOT_STATUSES = [
  'RESERVED',
  'PAYMENT_INTENT_CREATING',
  'PAYMENT_BOUND',
  'REPLACEMENT_PENDING',
  'MISSING_RECOVERY_PENDING',
  'BANK_TRANSFER_PENDING',
];
const PAYMENT_RECOVERY_CLAIM_STALE_MS = 60 * 1000;
const PAYMENT_INTENT_CREATION_CLAIM_STALE_MS = 30 * 1000;
export const PROMO_ALREADY_REDEEMED_MESSAGE =
  'Ya has utilizado este código de descuento.';

type CartSnapshot = CartWithItems;

type OrderWithItems = Prisma.OrderGetPayload<{
  include: { items: true };
}>;

type CheckoutSnapshotWithItems = Prisma.CheckoutSnapshotGetPayload<{
  include: { items: true };
}>;

type ResolvedCheckoutOwner = CheckoutOwner & { customerEmail: string };

type VerifiedStripeOrderResult = {
  orderId: number;
  userId: number | null;
  checkoutSnapshotId: string;
  created: boolean;
  status: OrderStatus;
  accountCreated: boolean;
};

type StripeLifecycleStatus =
  | typeof OrderStatus.REFUNDED
  | typeof OrderStatus.DISPUTED
  | typeof OrderStatus.PAID;

type CheckoutSnapshotResponse = {
  checkoutSnapshotId: string;
  cartId: number;
  amountCents: number;
  currency: string;
  summary: CheckoutSummaryResponse;
  lineItems: CheckoutLineItemResponse[];
  shippingMethod: ShippingMethodPublic;
  totals: CheckoutTotals;
  paymentIntentId: string | null;
  stripeAccountId: string | null;
  status: string;
  expiresAt: Date;
  reservationPhase: string;
  paymentStartedAt: Date | null;
  reused: boolean;
  expired: boolean;
  replacementRequired: boolean;
};

type CheckoutPaymentRecoveryInput = {
  checkoutSnapshotId: string;
  paymentIntentId: string;
  stripeAccountId: string;
  allowStripeAccountBackfill: boolean;
  userId: number | null;
  anonymousId: string | null;
  cartId: number;
  cartUpdatedAt: Date;
  amountCents: number;
  currency: string;
};

type CheckoutPaymentRecoveryResult =
  | { claimed: true; token: string }
  | { claimed: false; reason: string };

class CheckoutPaymentRecoveryBlockedError extends Error {
  constructor(readonly reason: string) {
    super(reason);
  }
}

type CheckoutLineItem = {
  lotId?: string | null;
  productId: number;
  variantId: number;
  title: string;
  quantity: number;
  unitPrice: Prisma.Decimal;
  lineTotal: Prisma.Decimal;
};

type CheckoutComputation = {
  currency: string;
  taxRate: Prisma.Decimal;
  subtotal: Prisma.Decimal;
  taxAmount: Prisma.Decimal;
  shippingCost: Prisma.Decimal;
  shippingCostCents: number;
  discount: Prisma.Decimal;
  discountCents: number;
  total: Prisma.Decimal;
  lineItems: CheckoutLineItem[];
  itemsTotalCents: number;
};

type ShippingMethodPublic = ShippingMethodOption & { amount: string };

type CheckoutSummaryResponse = {
  // [STRIPE]
  currency: string;
  subtotal: string;
  taxRate: string;
  taxAmount: string;
  shippingCost: string;
  discount: string;
  total: string;
};

type CheckoutLineItemResponse = {
  // [STRIPE]
  productId: number;
  title: string;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
};

type CheckoutMetadata = {
  cartId: number;
  userId?: number;
  shippingMethod: ShippingMethodCode;
  shippingCostCents: number;
  itemsTotalCents: number;
  promoCode?: string;
  discountCents?: number;
};

type CheckoutPreview = {
  // [STRIPE]
  cart: CartSnapshot;
  computation: CheckoutComputation;
  summary: CheckoutSummaryResponse;
  lineItems: CheckoutLineItemResponse[];
  metadata: CheckoutMetadata;
  shippingMethod: ShippingMethodPublic;
  totals: CheckoutTotals;
  appliedPromo?: PromoApplication | null;
};

type CheckoutTotals = {
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  totalCents: number;
};

type CheckoutShippingMethod = ShippingMethodOption & { priceCents: number };

type CheckoutSummary = {
  promoPolicy?: BlackFridayDiscountPolicy;
  cart: CartSnapshot | null;
  currency: string;
  shippingMethods: CheckoutShippingMethod[];
  selectedShippingMethod: CheckoutShippingMethod | null;
  totals: CheckoutTotals;
  appliedPromo?: PromoApplication | null;
};

type PrismaClientOrTx = PrismaService | Prisma.TransactionClient;

type AuthenticatedUser = {
  id: number;
  role: Role | null;
};

export type CheckoutOwner =
  | { userId: number; anonymousId?: never; customerEmail?: string }
  | { userId?: never; anonymousId: string; customerEmail: string };

type PromoApplication = {
  valid: boolean;
  code?: string;
  discountCents: number;
  totalBeforeCents: number;
  totalAfterCents: number;
  message?: string;
  discountLineLabel?: string;
  promoId?: number;
};

@Injectable()
export class OrdersService {
  private blockedPromoSnapshots(policy: BlackFridayDiscountPolicy): Prisma.CheckoutSnapshotWhereInput[] {
    return policy.blocked ? [{ OR: [{ promoCodeId: { not: null } }, { promoCodeCode: { not: null } }, { discountCents: { gt: 0 } }] }] : [];
  }

  private async deletedPromoSnapshots(client: PrismaClientOrTx = this.prisma): Promise<Prisma.CheckoutSnapshotWhereInput[]> {
    const deleted = await client.promoCode.findMany({ where: { deletedAt: { not: null } }, select: { id: true, code: true } });
    return deleted.length ? [{ OR: [
      { promoCodeId: { in: deleted.map(code => code.id) } },
      { promoCodeCode: { in: deleted.map(code => code.code) } },
    ] }] : [];
  }

  private async assertSnapshotPromoAllowed(snapshot: { promoCodeId?: number | null; promoCodeCode?: string | null; discountCents?: number }, client: any = this.prisma) {
    if (snapshot.promoCodeId || snapshot.promoCodeCode) {
      const deleted = await client.promoCode.findFirst({ where: {
        OR: [
          ...(snapshot.promoCodeId ? [{ id: snapshot.promoCodeId }] : []),
          ...(snapshot.promoCodeCode ? [{ code: snapshot.promoCodeCode }] : []),
        ], deletedAt: { not: null },
      }, select: { deletedAt: true } });
      if (deleted?.deletedAt) throw new ConflictException({ code: 'PROMO_DELETED', message: 'El código se ha eliminado. Revisa tu compra sin este descuento.' });
    }
    if (hasSnapshotPromo(snapshot) && (await blackFridayDiscountPolicy(client)).blocked)
      throw new ConflictException({ code: 'PROMO_BLACK_FRIDAY', message: BLACK_FRIDAY_PROMO_MESSAGE });
  }
  private readonly logger = new Logger(OrdersService.name);
  private readonly allowNegativeStock =
    process.env.ALLOW_NEGATIVE_STOCK === 'true'; // [STOCK]

  constructor(
    private readonly prisma: PrismaService,
    private readonly cartService: CartService,
    private readonly taxConfig: TaxConfigService,
    private readonly shippingMethods: ShippingMethodsService,
    private readonly historialService: HistorialService,
    private readonly guestOrderAccountService: GuestOrderAccountService,
  ) {}

  async getCheckoutSummary(
    cart: CartSnapshot | null,
    params: {
      userId?: number;
      customerEmail?: string;
      shippingMethod?: ShippingMethodCode;
      promoCode?: string;
    },
  ): Promise<CheckoutSummary> {
    const hasItems = Array.isArray(cart?.items) && cart.items.length > 0;

    if (!hasItems) {
      throw new BadRequestException({
        code: 'EMPTY_CART',
        message: 'No puedes iniciar el checkout sin productos en el carrito.',
      });
    }

    this.assertCartEligibleForCheckout(cart, await this.reservedStockForCart(cart));

    const itemsTotalCents = hasItems ? this.computeItemsTotalCents(cart) : 0;
    let methods =
      await this.shippingMethods.listAvailableMethods(itemsTotalCents);

    const shippingMethods = methods.map((method: any) => {
      const priceFromModel =
        typeof method.price === 'number' ? method.price : 0;

      const priceCents =
        (typeof method.priceCents === 'number' && method.priceCents) ??
        (typeof method.amountCents === 'number' && method.amountCents) ??
        priceFromModel;

      const amountCents =
        (typeof method.amountCents === 'number' && method.amountCents) ??
        (typeof method.priceCents === 'number' && method.priceCents) ??
        priceFromModel;

      return {
        ...method,
        priceCents,
        amountCents,
      } as CheckoutShippingMethod;
    });

    let selectedShippingMethod = hasItems
      ? this.pickShippingMethod(shippingMethods, params.shippingMethod)
      : null;
    const baseTotals = hasItems
      ? this.calculateCartTotals(cart, selectedShippingMethod)
      : { subtotalCents: 0, shippingCents: 0, discountCents: 0, totalCents: 0 };

    const currency =
      cart?.items[0]?.variant?.product?.currency ?? DEFAULT_CURRENCY;
    const normalizedPromo = this.normalizePromoCode(params.promoCode);
    let appliedPromo: PromoApplication | null = null;
    let totals = baseTotals;
    let appliedDiscountCents = 0;

    if (normalizedPromo && hasItems && selectedShippingMethod) {
      appliedPromo = await this.computePromoApplication(
        cart,
        selectedShippingMethod,
        normalizedPromo,
        baseTotals,
        { userId: params.userId, customerEmail: params.customerEmail },
      );
      if (appliedPromo.valid && appliedPromo.discountCents > 0) {
        appliedDiscountCents = appliedPromo.discountCents;
      }
    }

    if (hasItems) {
      methods = await this.shippingMethods.listAvailableMethods(
        itemsTotalCents,
        appliedDiscountCents,
      );

      const methodsForTotals = methods.map((method: any) => {
        const priceFromModel =
          typeof method.price === 'number' ? method.price : 0;

        const priceCents =
          (typeof method.priceCents === 'number' && method.priceCents) ??
          (typeof method.amountCents === 'number' && method.amountCents) ??
          priceFromModel;

        const amountCents =
          (typeof method.amountCents === 'number' && method.amountCents) ??
          (typeof method.priceCents === 'number' && method.priceCents) ??
          priceFromModel;

        return {
          ...method,
          priceCents,
          amountCents,
        } as CheckoutShippingMethod;
      });

      selectedShippingMethod = this.pickShippingMethod(
        methodsForTotals,
        params.shippingMethod,
      );

      totals = this.calculateCartTotals(
        cart,
        selectedShippingMethod,
        appliedDiscountCents,
      );

      if (appliedPromo?.valid) {
        appliedPromo = {
          ...appliedPromo,
          totalAfterCents: totals.totalCents,
        };
      }

      // Reemplazamos la lista de métodos por la que refleja el descuento aplicado
      shippingMethods.splice(0, shippingMethods.length, ...methodsForTotals);
    }

    const promoPolicy = await blackFridayDiscountPolicy(this.prisma);
    if (promoPolicy.blocked && appliedPromo?.valid) return this.getCheckoutSummary(cart, params);
    return {
      cart,
      currency,
      shippingMethods,
      selectedShippingMethod,
      totals,
      appliedPromo,
      promoPolicy,
    };
  }

  async getCheckoutPreview(
    userId: number,
    params: { shippingMethod: ShippingMethodCode; promoCode?: string },
    options: { cart?: CartSnapshot | null; transaction?: Prisma.TransactionClient } = {},
  ): Promise<CheckoutPreview> {
    return this.getCheckoutPreviewForOwner(
      { userId, customerEmail: '' },
      params,
      options,
    );
  }

  async getCheckoutPreviewForOwner(
    owner: CheckoutOwner,
    params: { shippingMethod: ShippingMethodCode; promoCode?: string },
    options: { cart?: CartSnapshot | null; transaction?: Prisma.TransactionClient } = {},
  ): Promise<CheckoutPreview> {
    // [STRIPE]
    const cart =
      options.cart ??
      (options.transaction
        ? await options.transaction.cart.findFirst({ where: this.toCartContext(owner), include: cartInclude, orderBy: { createdAt: 'desc' } })
        : await this.cartService.getOrCreateCart(this.toCartContext(owner)));

    if (!cart || !this.cartBelongsToOwner(cart, owner)) {
      throw new ForbiddenException('CART_ACCESS_DENIED');
    }

    if (!cart.items.length) {
      throw new BadRequestException({
        code: 'EMPTY_CART',
        message: 'No puedes iniciar el checkout sin productos en el carrito.',
      });
    }

    this.assertCartEligibleForCheckout(cart, await this.reservedStockForCart(cart, options.transaction));

    const itemsTotalCents = this.computeItemsTotalCents(cart);
    const normalizedPromo = this.normalizePromoCode(params.promoCode);
    const shippingMethod = options.transaction
      ? await this.shippingMethods.getMethod(params.shippingMethod, itemsTotalCents, 0, undefined, options.transaction)
      : await this.shippingMethods.getMethod(params.shippingMethod, itemsTotalCents);
    const baseTotals = this.calculateCartTotals(cart, shippingMethod);
    const appliedPromo = normalizedPromo
      ? await this.computePromoApplication(
          cart,
          shippingMethod,
          normalizedPromo,
          baseTotals,
          { userId: owner.userId, customerEmail: owner.customerEmail, client: options.transaction },
        )
      : null;
    const discountCents = appliedPromo?.valid ? appliedPromo.discountCents : 0;
    const adjustedShippingMethod = options.transaction
      ? await this.shippingMethods.getMethod(params.shippingMethod, itemsTotalCents, discountCents, undefined, options.transaction)
      : await this.shippingMethods.getMethod(params.shippingMethod, itemsTotalCents, discountCents);
    const totals = this.calculateCartTotals(
      cart,
      adjustedShippingMethod,
      discountCents,
    );
    if (appliedPromo && appliedPromo.valid) {
      appliedPromo.totalAfterCents = totals.totalCents;
    }
    const computation = this.buildCheckoutComputation(cart, {
      shippingCostCents: totals.shippingCents,
      itemsTotalCents: totals.subtotalCents,
      discountCents: totals.discountCents,
    });
    const summary = this.buildCheckoutSummary(computation);
    const lineItems = this.buildPublicLineItems(computation.lineItems);
    const metadata: CheckoutMetadata = {
      cartId: cart.id,
      ...(owner.userId ? { userId: owner.userId } : {}),
      shippingMethod: adjustedShippingMethod.code,
      shippingCostCents: totals.shippingCents,
      itemsTotalCents: totals.subtotalCents,
    };
    if (appliedPromo?.valid && appliedPromo.code) {
      metadata.promoCode = appliedPromo.code;
      metadata.discountCents = totals.discountCents;
    }

    return {
      cart,
      computation,
      summary,
      lineItems,
      metadata,
      shippingMethod: {
        ...adjustedShippingMethod,
        amount: this.formatMoney(totals.shippingCents),
      },
      totals,
      appliedPromo,
    };
  }

  async createCheckoutSession(
    userId: number,
    dto: CreateCheckoutSessionDto,
    options: { cart?: CartSnapshot | null } = {},
  ): Promise<Record<string, unknown>> {
    const shippingAddress = this.normalizeApplicationAddress(
      dto.shippingAddress,
    );
    const billingAddress = this.normalizeApplicationAddress(dto.billingAddress);
    const preview = await this.getCheckoutPreview(
      userId,
      {
        shippingMethod: dto.shippingMethod,
        promoCode: dto.couponCode,
      },
      { cart: options.cart },
    ); // [STRIPE]
    if (preview.appliedPromo?.message === BLACK_FRIDAY_PROMO_MESSAGE || (dto.couponCode && (await blackFridayDiscountPolicy(this.prisma)).blocked)) throw new BadRequestException({ code: 'PROMO_BLACK_FRIDAY', message: BLACK_FRIDAY_PROMO_MESSAGE });
    const provider = this.taxConfig.getPaymentProvider();

    const metadata: Record<string, unknown> = { ...preview.metadata };
    if (preview.appliedPromo?.code) {
      metadata.promoCode = preview.appliedPromo.code;
      metadata.discountCents = preview.appliedPromo.discountCents;
    } else if (dto.couponCode) {
      metadata.promoCode = dto.couponCode;
    }

    const response: Record<string, unknown> = {
      provider,
      summary: preview.summary,
      lineItems: preview.lineItems,
      metadata,
      shippingMethod: preview.shippingMethod,
      totals: preview.totals,
      appliedPromo: preview.appliedPromo ?? null,
    };

    if (shippingAddress) {
      response.shippingAddress = shippingAddress;
    }
    if (billingAddress) {
      response.billingAddress = billingAddress;
    }

    if (provider === 'stripe') {
      response.checkoutSessionId = `fake_${Date.now()}`;
    }

    return response;
  }

  /**
   * Freezes the exact checkout that will be charged before a PaymentIntent is
   * created. Order creation later reads only this snapshot, never the cart.
   */
  async createCheckoutSnapshot(
    userId: number,
    params: {
      shippingMethod: ShippingMethodCode;
      promoCode?: string;
      shippingAddress?: Record<string, unknown>;
      billingAddress?: Record<string, unknown>;
    },
    options: { cart?: CartSnapshot | null; tabId?: string } = {},
  ): Promise<CheckoutSnapshotResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { email: true },
    });
    if (!user?.email) throw new ForbiddenException('CHECKOUT_OWNER_NOT_FOUND');
    return this.createCheckoutSnapshotForOwner(
      { userId, customerEmail: user.email },
      params,
      options,
    );
  }

  async createCheckoutSnapshotForOwner(
    owner: CheckoutOwner,
    params: {
      newsletterSubscribed?: boolean;
      shippingMethod: ShippingMethodCode;
      promoCode?: string;
      shippingAddress?: Record<string, unknown>;
      billingAddress?: Record<string, unknown>;
    },
    options: { cart?: CartSnapshot | null; presenceOnly?: boolean; tabId?: string; enterTabId?: string; transaction?: Prisma.TransactionClient } = {},
  ): Promise<CheckoutSnapshotResponse> {
    params = {
      ...params,
      shippingAddress: this.normalizeApplicationAddress(
        params.shippingAddress,
      ),
      billingAddress: this.normalizeApplicationAddress(params.billingAddress),
    };
    // Atomic replacement already holds its connection and stock/cart locks.
    // Every nested read must use that transaction, including quotes/promos.
    const resolvedOwner = await this.resolveCheckoutOwner(owner, options.transaction);
    if (options.presenceOnly && resolvedOwner.userId == null) resolvedOwner.customerEmail = '';
    this.assertCheckoutOwner(resolvedOwner, options.presenceOnly);
    // Payment uses its immutable snapshot, including after another tab edits
    // or empties the cart. Preparation/retries must never replace that attempt.
    if (options.cart) {
      const protectedSnapshot = await this.findActiveCheckoutSnapshot(resolvedOwner, options.cart.id, options.transaction);
      if (protectedSnapshot?.paymentStartedAt) {
        await this.assertSnapshotPromoAllowed(protectedSnapshot, options.transaction);
        return this.buildCheckoutSnapshotResponse(protectedSnapshot, new Date(), true);
      }
    }
    const preview = resolvedOwner.userId != null
      ? await this.getCheckoutPreview(
          resolvedOwner.userId,
          {
            shippingMethod: params.shippingMethod,
            promoCode: params.promoCode,
          },
          { cart: options.cart, ...(options.transaction ? { transaction: options.transaction } : {}) },
        )
      : await this.getCheckoutPreviewForOwner(
          resolvedOwner,
          {
            shippingMethod: params.shippingMethod,
            promoCode: params.promoCode,
          },
          { cart: options.cart, ...(options.transaction ? { transaction: options.transaction } : {}) },
        );
    const requestedPromoCode = this.normalizePromoCode(params.promoCode);
    if (requestedPromoCode && !preview.appliedPromo?.valid) {
      const message =
        preview.appliedPromo?.message ?? 'Código inválido o expirado';
      throw new BadRequestException({
        code: message === BLACK_FRIDAY_PROMO_MESSAGE ? 'PROMO_BLACK_FRIDAY' :
          message === PROMO_ALREADY_REDEEMED_MESSAGE
            ? 'PROMO_ALREADY_REDEEMED'
            : 'PROMO_INVALID',
        message,
      });
    }
    const cartUpdatedAt = preview.cart.updatedAt;
    // Stripe does not create zero-value PaymentIntents. Reject before a
    // snapshot reserves inventory, rather than entering a retry/reset loop.
    if (preview.totals.totalCents <= 0) {
      throw new BadRequestException('ZERO_TOTAL_CHECKOUT_NOT_SUPPORTED');
    }
    const requestFingerprint = this.buildCheckoutRequestFingerprint(
      resolvedOwner,
      preview,
      params,
    );
    const existing = await this.findActiveCheckoutSnapshot(
      resolvedOwner,
      preview.cart.id,
      options.transaction,
    );

    if (existing) {
      await this.assertSnapshotPromoAllowed(existing, options.transaction);
      if (options.presenceOnly) return this.buildCheckoutSnapshotResponse(existing, new Date(), true);
      return this.reuseActiveCheckoutSnapshot(
        existing,
        requestFingerprint,
        new Date(),
      );
    }

    try {
      const create = async (tx: Prisma.TransactionClient): Promise<CheckoutSnapshotResponse | CheckoutSnapshotWithItems> => {
        if (options.enterTabId) {
          // Serialize first admission with a departure that arrives before the
          // initial HTTP response. A departed page can never create an orphan hold.
          await tx.$executeRaw`SELECT pg_advisory_xact_lock(192733, ${preview.cart.id}::integer)`;
          const key = { cartId_tabId: { cartId: preview.cart.id, tabId: options.enterTabId } };
          const lease = await tx.checkoutPresence.findUnique({ where: key });
          if (lease?.departedAt) throw new ConflictException('CHECKOUT_PRESENCE_REQUIRED');
          const expiresAt = new Date(Date.now() + CHECKOUT_PRESENCE_MS);
          await tx.checkoutPresence.upsert({ where: key, create: { cartId: preview.cart.id, tabId: options.enterTabId, expiresAt }, update: { expiresAt } });
        }
        // Coordinate checkout admission with cart edits and the final reminder check.
        await tx.$queryRaw`SELECT id FROM "Cart" WHERE id=${preview.cart.id} FOR UPDATE`;
        const currentCart = await tx.cart.findUnique({
          where: { id: preview.cart.id },
          select: { userId: true, anonymousId: true, updatedAt: true },
        });
        if (
          !currentCart ||
          !this.cartBelongsToOwner(currentCart, resolvedOwner) ||
          currentCart.updatedAt.getTime() !== cartUpdatedAt.getTime()
        ) {
          throw new ConflictException('CART_CHANGED_DURING_CHECKOUT');
        }

        const competing = await tx.checkoutSnapshot.findFirst({
          where: {
            ...this.snapshotOwnerWhere(resolvedOwner),
            cartId: preview.cart.id,
            OR: [{ orderId: null }, { status: 'BANK_TRANSFER_PENDING' }],
            status: { in: ACTIVE_CHECKOUT_SNAPSHOT_STATUSES },
          },
          orderBy: { createdAt: 'desc' },
          include: { items: true },
        });
        if (competing) {
          await this.assertSnapshotPromoAllowed(competing, tx);
          return this.reuseActiveCheckoutSnapshot(
            competing,
            requestFingerprint,
            new Date(),
          );
        }

        if (preview.appliedPromo?.promoId) {
          if ((await blackFridayDiscountPolicy(tx)).blocked) throw new BadRequestException({ code: 'PROMO_BLACK_FRIDAY', message: BLACK_FRIDAY_PROMO_MESSAGE });
          await lockWelcomeBenefit(tx, resolvedOwner.customerEmail);
          // Serialize new reservations with deletion. A tombstone committed
          // first is rejected; a reservation committed first is reconciled.
          await tx.$queryRaw`SELECT id FROM "PromoCode" WHERE id = ${preview.appliedPromo.promoId} FOR SHARE`;
          const promo = await tx.promoCode.findUniqueOrThrow({ where: { id: preview.appliedPromo.promoId } });
          const valid = await this.validatePromoAvailability(promo, { userId: resolvedOwner.userId ?? undefined, customerEmail: resolvedOwner.customerEmail, client: tx });
          if (!valid.valid) throw new BadRequestException(valid.message);
          if (promo.firstOrderOnly) {
            const reservation = await tx.checkoutSnapshot.findFirst({ where: { promoCodeId: promo.id, status: { in: ACTIVE_CHECKOUT_SNAPSHOT_STATUSES } }, include: { items: true } });
            if (reservation) {
              if (reservation.cartId === preview.cart.id) return this.reuseActiveCheckoutSnapshot(reservation, requestFingerprint, new Date());
              throw new ConflictException('WELCOME_CODE_RESERVED_BY_PENDING_CHECKOUT');
            }
          }
        }

        let presenceExpiry = new Date(Date.now() + CHECKOUT_SNAPSHOT_TTL_MS);
        if (options.tabId) {
          const lease = await tx.checkoutPresence.findUnique({ where: { cartId_tabId: { cartId: preview.cart.id, tabId: options.tabId } } });
          if (!lease || lease.departedAt || lease.expiresAt <= new Date()) throw new ConflictException('CHECKOUT_PRESENCE_REQUIRED');
          const latest = await tx.checkoutPresence.aggregate({ where: { cartId: preview.cart.id }, _max: { expiresAt: true } });
          presenceExpiry = latest._max.expiresAt ?? lease.expiresAt;
        }
        const costProducts = await tx.product.findMany({
          where: { id: { in: preview.computation.lineItems.map(item => item.productId) } },
          select: { id: true, name: true, imageUrl: true, privateCost: true },
        });
        const costByProduct = new Map(costProducts.map(product => [product.id, product]));
        const created = await tx.checkoutSnapshot.create({
          data: {
            userId: resolvedOwner.userId ?? null,
            anonymousId: resolvedOwner.anonymousId ?? null,
            customerEmail: resolvedOwner.customerEmail,
            cartId: preview.cart.id,
            cartUpdatedAt,
            requestFingerprint,
            status: 'RESERVED',
            currency: preview.computation.currency,
            subtotalCents: preview.totals.subtotalCents,
            taxRate: preview.computation.taxRate,
            taxAmountCents: this.decimalToCents(preview.computation.taxAmount),
            shippingCostCents: preview.totals.shippingCents,
            shippingMethodId: preview.shippingMethod.id,
            shippingMethodCode: preview.shippingMethod.code,
            shippingMethodLabel: preview.shippingMethod.label,
            shippingMethodDescription:
              preview.shippingMethod.description ?? null,
            shippingMethodPriceCents: preview.shippingMethod.priceCents,
            discountCents: preview.totals.discountCents,
            promoCodeId: preview.appliedPromo?.promoId ?? null,
            promoCodeCode: preview.appliedPromo?.code ?? null,
            totalCents: preview.totals.totalCents,
            shippingAddr: this.toInputJsonValue(params.shippingAddress),
            billingAddr: this.toInputJsonValue(params.billingAddress),
            expiresAt: promoDeadline(presenceExpiry, Boolean(preview.appliedPromo?.promoId), await blackFridayDiscountPolicy(tx)),
            items: {
              create: preview.computation.lineItems.map((item) => ({
                productId: item.productId,
                variantId: item.variantId,
                title: item.title,
                unitPriceCents: this.decimalToCents(item.unitPrice),
                quantity: item.quantity,
                lineTotalCents: this.decimalToCents(item.lineTotal),
                financialSnapshot: { create: {
                  unitCostCents: costByProduct.get(item.productId)?.privateCost?.unitCostCents ?? null,
                  productName: costByProduct.get(item.productId)?.name ?? item.title,
                  imageUrl: costByProduct.get(item.productId)?.imageUrl ?? null,
                } },
              })),
            },
          },
          include: { items: true },
        });

        if (resolvedOwner.userId == null && typeof params.newsletterSubscribed === 'boolean') {
          await tx.auditLog.create({ data: { action: 'CHECKOUT_NEWSLETTER_CHOICE', targetType: 'CHECKOUT_NEWSLETTER_PREFERENCE', targetId: created.id,
            reason: 'GUEST_CHECKOUT', metadata: { subscribed: params.newsletterSubscribed, explicit: true, version: 1 } } });
        }
        await this.reserveStockForCheckoutSnapshot(
          tx,
          created.id,
          preview.computation.lineItems,
        );
        await freezeCheckoutLots(tx, created.id);
        return created;
      };
      const snapshot = options.transaction ? await create(options.transaction) : await this.prisma.$transaction(create);

      if ('checkoutSnapshotId' in snapshot) {
        return snapshot;
      }
      return this.buildCheckoutSnapshotResponse(snapshot, new Date(), false);
    } catch (error) {
      if (options.transaction) throw error;
      if (!this.isUniqueConstraintError(error)) {
        throw error;
      }

      const concurrent = await this.findActiveCheckoutSnapshot(
        resolvedOwner,
        preview.cart.id,
      );
      if (!concurrent) throw error;
      return this.reuseActiveCheckoutSnapshot(
        concurrent,
        requestFingerprint,
        new Date(),
      );
    }
  }
  async claimCheckoutPaymentIntentCreation(
    checkoutSnapshotId: string,
    request?: Prisma.InputJsonValue,
  ): Promise<boolean> {
    const staleBefore = new Date(
      Date.now() - PAYMENT_INTENT_CREATION_CLAIM_STALE_MS,
    );
    const result = await this.prisma.checkoutSnapshot.updateMany({
      where: {
        id: checkoutSnapshotId,
        stripePaymentIntentId: null,
        reservationPhase: 'PRESENCE',
        expiresAt: { gt: new Date() },
        OR: [
          { status: 'RESERVED' },
          {
            status: 'PAYMENT_INTENT_CREATING',
            paymentRecoveryClaimedAt: { lt: staleBefore },
          },
        ],
      },
      data: { status: 'PAYMENT_INTENT_CREATING', paymentRecoveryClaimedAt: new Date(), ...(request ? { stripeCreateRequest: request } : {}) },
    });
    return result.count === 1;
  }

  async getCheckoutCreationRequest(id: string) {
    const row = await this.prisma.checkoutSnapshot.findUnique({ where: { id }, select: { stripeCreateRequest: true } });
    return row?.stripeCreateRequest;
  }

  async bindStripePaymentIntent(
    checkoutSnapshotId: string,
    paymentIntentId: string,
    stripeAccountId: string,
  ): Promise<void> {
    const updated = await this.prisma.checkoutSnapshot.updateMany({
      where: {
        id: checkoutSnapshotId,
        stripePaymentIntentId: null,
        status: 'PAYMENT_INTENT_CREATING',
        expiresAt: { gt: new Date() },
        reservationPhase: 'PRESENCE',
      },
      data: {
        stripePaymentIntentId: paymentIntentId,
        stripeAccountId,
        status: 'PAYMENT_BOUND',
      },
    });

    if (updated.count === 1) return;

    const snapshot = await this.prisma.checkoutSnapshot.findUnique({
      where: { id: checkoutSnapshotId },
      select: {
        stripePaymentIntentId: true,
        stripeAccountId: true,
        expiresAt: true,
      },
    });
    if (
      snapshot?.stripePaymentIntentId === paymentIntentId &&
      snapshot.stripeAccountId === stripeAccountId
    ) {
      return;
    }
    if (snapshot?.expiresAt && snapshot.expiresAt <= new Date()) {
      throw new BadRequestException('CHECKOUT_SNAPSHOT_EXPIRED');
    }
    throw new ConflictException('CHECKOUT_SNAPSHOT_ALREADY_BOUND');
  }

  async recordCheckoutStripeAccount(
    checkoutSnapshotId: string,
    paymentIntentId: string,
    stripeAccountId: string,
  ): Promise<void> {
    const recorded = await this.prisma.checkoutSnapshot.updateMany({
      where: {
        id: checkoutSnapshotId,
        stripePaymentIntentId: paymentIntentId,
        OR: [{ stripeAccountId: null }, { stripeAccountId }],
      },
      data: { stripeAccountId },
    });
    if (recorded.count !== 1) {
      throw new ConflictException('CHECKOUT_STRIPE_ACCOUNT_MISMATCH');
    }
  }

  async resetCheckoutPaymentIntentCreation(
    checkoutSnapshotId: string,
  ): Promise<void> {
    await this.prisma.checkoutSnapshot.updateMany({
      where: {
        id: checkoutSnapshotId,
        stripePaymentIntentId: null,
        status: 'PAYMENT_INTENT_CREATING',
        expiresAt: { gt: new Date() },
      },
      data: { status: 'RESERVED' },
    });
  }

  async claimCheckoutSnapshotReplacement(
    userId: number,
    cartId: number,
    checkoutSnapshotId: string,
  ): Promise<boolean> {
    const claimed = await this.prisma.checkoutSnapshot.updateMany({
      where: {
        id: checkoutSnapshotId,
        userId,
        cartId,
        orderId: null,
        paymentStartedAt: null,
        reservationPhase: 'PRESENCE',
        status: { in: ['RESERVED', 'PAYMENT_BOUND', 'REPLACEMENT_PENDING'] },
      },
      data: { status: 'REPLACEMENT_PENDING' },
    });
    return claimed.count === 1;
  }

  async claimCheckoutSnapshotReplacementForOwner(
    owner: CheckoutOwner,
    cartId: number,
    checkoutSnapshotId: string,
  ): Promise<boolean> {
    const claimed = await this.prisma.checkoutSnapshot.updateMany({
      where: {
        id: checkoutSnapshotId,
        ...this.snapshotOwnerWhere(owner),
        cartId,
        orderId: null,
        paymentStartedAt: null,
        reservationPhase: 'PRESENCE',
        status: { in: ['RESERVED', 'PAYMENT_BOUND', 'REPLACEMENT_PENDING'] },
      },
      data: { status: 'REPLACEMENT_PENDING' },
    });
    return claimed.count === 1;
  }

  async claimUnavailableCheckoutPaymentRecovery(
    input: CheckoutPaymentRecoveryInput,
  ): Promise<CheckoutPaymentRecoveryResult> {
    const token = randomUUID();
    const now = new Date();
    const staleBefore = new Date(
      now.getTime() - PAYMENT_RECOVERY_CLAIM_STALE_MS,
    );

    try {
      return await this.prisma.$transaction(async (tx) => {
        const claimed = await tx.checkoutSnapshot.updateMany({
          where: {
            id: input.checkoutSnapshotId,
            paymentStartedAt: null,
            reservationPhase: 'PRESENCE',
            userId: input.userId,
            anonymousId: input.anonymousId,
            cartId: input.cartId,
            orderId: null,
            stripePaymentIntentId: input.paymentIntentId,
            totalCents: input.amountCents,
            currency: input.currency,
            stripeAccountId: input.allowStripeAccountBackfill
              ? null
              : input.stripeAccountId,
            OR: [
              { status: { in: ['PAYMENT_BOUND', 'REPLACEMENT_PENDING'] } },
              {
                status: 'MISSING_RECOVERY_PENDING',
                paymentRecoveryClaimedAt: { lt: staleBefore },
              },
            ],
          },
          data: {
            status: 'MISSING_RECOVERY_PENDING',
            stripeAccountId: input.stripeAccountId,
            paymentRecoveryToken: token,
            paymentRecoveryClaimedAt: now,
          },
        });
        if (claimed.count !== 1) {
          return { claimed: false, reason: 'RECOVERY_CLAIM_CONFLICT' };
        }

        const blockedReason = await this.getCheckoutPaymentRecoveryBlockReason(
          tx,
          input,
          token,
        );
        if (blockedReason) {
          throw new CheckoutPaymentRecoveryBlockedError(blockedReason);
        }
        return { claimed: true, token };
      });
    } catch (error) {
      if (error instanceof CheckoutPaymentRecoveryBlockedError) {
        return { claimed: false, reason: error.reason };
      }
      throw error;
    }
  }

  async finalizeUnavailableCheckoutPaymentRecovery(
    input: CheckoutPaymentRecoveryInput,
    token: string,
    replacement?: { owner: CheckoutOwner; tabId: string; params: { shippingMethod: ShippingMethodCode; promoCode?: string; shippingAddress?: Record<string, unknown> } },
  ): Promise<{ released: boolean; reason?: string }> {
    try {
      return await this.prisma.$transaction(async (tx) => {
        // Serialize finalization against a signed success webhook, which also
        // locks this snapshot row before creating an order.
        const locked = await tx.checkoutSnapshot.updateMany({
          where: {
            id: input.checkoutSnapshotId,
            status: 'MISSING_RECOVERY_PENDING',
            paymentRecoveryToken: token,
            stripePaymentIntentId: input.paymentIntentId,
            orderId: null,
          },
          data: { paymentRecoveryClaimedAt: new Date() },
        });
        if (locked.count !== 1) {
          return { released: false, reason: 'RECOVERY_CLAIM_LOST' };
        }

        const blockedReason = await this.getCheckoutPaymentRecoveryBlockReason(
          tx,
          input,
          token,
        );
        if (blockedReason) {
          throw new CheckoutPaymentRecoveryBlockedError(blockedReason);
        }

        const snapshot = await tx.checkoutSnapshot.findUnique({
          where: { id: input.checkoutSnapshotId },
          include: { items: true },
        });
        if (!snapshot) {
          throw new CheckoutPaymentRecoveryBlockedError('SNAPSHOT_NOT_FOUND');
        }
        if (replacement) {
          await tx.$queryRaw`SELECT id FROM "Cart" WHERE id = ${snapshot.cartId} FOR UPDATE`;
          const cart = await tx.cart.findUniqueOrThrow({ where: { id: snapshot.cartId }, include: cartInclude });
          const ids = [...new Set([...snapshot.items.map(i => i.variantId), ...cart.items.map(i => i.variantId)])].sort((a, b) => a - b);
          if (ids.length) await tx.$queryRaw(Prisma.sql`SELECT id FROM "ProductVariant" WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`);
        }
        await this.releaseStockReservationsForCheckoutSnapshot(tx, snapshot);
        await tx.checkoutSnapshot.update({
          where: { id: snapshot.id },
          data: {
            status: 'REPLACED',
            paymentRecoveryToken: null,
            paymentRecoveryClaimedAt: null,
          },
        });
        if (replacement) {
          const cart = await tx.cart.findUniqueOrThrow({ where: { id: snapshot.cartId }, include: cartInclude });
          await this.createCheckoutSnapshotForOwner(replacement.owner, replacement.params, { cart, tabId: replacement.tabId, transaction: tx });
        }
        return { released: true };
      });
    } catch (error) {
      if (error instanceof CheckoutPaymentRecoveryBlockedError) {
        return { released: false, reason: error.reason };
      }
      throw error;
    }
  }

  async getOwnedBankTransferSnapshot(owner: CheckoutOwner, paymentIntentId: string, allowDeletedPromo = false) {
    const snapshot = await this.prisma.checkoutSnapshot.findFirst({
      where: { ...this.snapshotOwnerWhere(owner), stripePaymentIntentId: paymentIntentId },
      include: { items: true, order: true },
    });
    if (!snapshot) throw new NotFoundException('BANK_TRANSFER_NOT_FOUND');
    // Bank begin/resume and pending instructions must not bypass deletion.
    // Cancellation may still read the snapshot; paid history remains readable.
    if (!allowDeletedPromo && ACTIVE_CHECKOUT_SNAPSHOT_STATUSES.includes(snapshot.status))
      await this.assertSnapshotPromoAllowed(snapshot);
    return snapshot;
  }

  async getActiveReservation(owner: CheckoutOwner, cartId: number) {
    return this.findActiveCheckoutSnapshot(owner, cartId);
  }

  async replaceCheckoutReservation(owner: CheckoutOwner, id: string, tabId?: string, params?: {
    shippingMethod: ShippingMethodCode; promoCode?: string; shippingAddress?: Record<string, unknown>; billingAddress?: Record<string, unknown>;
  }) {
    // Provider cancellation is verified by the caller BEFORE this transaction.
    // Release + acquire commit together: editing an address/quantity never puts
    // already-held units briefly on sale to another customer.
    return this.prisma.$transaction(async tx => {
      const locked = await tx.checkoutSnapshot.updateMany({ where: { id, ...this.snapshotOwnerWhere(owner),
        status: 'REPLACEMENT_PENDING', reservationPhase: 'PRESENCE', paymentStartedAt: null, expiresAt: { gt: new Date() },
      }, data: { updatedAt: new Date() } });
      if (!locked.count) throw new ConflictException('CHECKOUT_REPLACEMENT_IN_PROGRESS');
      const snapshot = await tx.checkoutSnapshot.findUniqueOrThrow({ where: { id }, include: { items: true } });
      await tx.$queryRaw`SELECT id FROM "Cart" WHERE id = ${snapshot.cartId} FOR UPDATE`;
      const cart = await tx.cart.findUniqueOrThrow({ where: { id: snapshot.cartId }, include: cartInclude });
      if (!this.cartBelongsToOwner(cart, owner)) throw new ForbiddenException('CART_ACCESS_DENIED');
      const ids = [...new Set([...snapshot.items.map(i => i.variantId), ...cart.items.map(i => i.variantId)])].sort((a, b) => a - b);
      if (ids.length) await tx.$queryRaw(Prisma.sql`SELECT id FROM "ProductVariant" WHERE id IN (${Prisma.join(ids)}) ORDER BY id FOR UPDATE`);
      await this.releaseStockReservationsForCheckoutSnapshot(tx, snapshot);
      await tx.checkoutSnapshot.update({ where: { id }, data: { status: 'REPLACED' } });
      const refreshed = await tx.cart.findUniqueOrThrow({ where: { id: snapshot.cartId }, include: cartInclude });
      if (!refreshed.items.length) return null;
      return this.createCheckoutSnapshotForOwner(owner, params ?? { shippingMethod: (snapshot.shippingMethodCode || 'STANDARD') as ShippingMethodCode },
        { cart: refreshed, tabId, presenceOnly: !params, transaction: tx });
    }, { timeout: 15000 });
  }

  async reloadCheckoutCart(owner: CheckoutOwner, cartId: number) {
    const cart = await this.prisma.cart.findUnique({ where: { id: cartId }, include: cartInclude });
    if (!cart || !this.cartBelongsToOwner(cart, owner)) throw new ForbiddenException('CART_ACCESS_DENIED');
    return cart;
  }

  async requiresExplicitReservationRestart(owner: CheckoutOwner, cartId: number) {
    const latest = await this.prisma.checkoutSnapshot.findFirst({ where: { ...this.snapshotOwnerWhere(owner), cartId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], select: { status: true, paymentStartedAt: true } });
    return Boolean(latest?.paymentStartedAt && ['EXPIRED', 'PAYMENT_CANCELLED', 'PAYMENT_CREATION_FAILED'].includes(latest.status));
  }

  async reservationResponse(snapshot: CheckoutSnapshotWithItems, client: Prisma.TransactionClient = this.prisma) {
    const visuals = snapshot.paymentStartedAt ? await client.checkoutItemFinancial.findMany({
      where: { itemId: { in: snapshot.items.map(item => item.id) } }, select: { itemId: true, imageUrl: true },
    }) : [];
    return { ...this.buildCheckoutSnapshotResponse(snapshot, new Date(), true),
      serverNow: new Date(),
      // Only the authorized owner receives these immutable payment details.
      checkout: snapshot.paymentStartedAt ? {
        shippingAddress: snapshot.shippingAddr, customerEmail: snapshot.customerEmail,
        promoCode: snapshot.promoCodeCode,
        items: snapshot.items.map(item => ({ variantId: item.variantId, qty: item.quantity,
          priceAtAdd: item.unitPriceCents, variant: { id: item.variantId, size: '',
            product: { id: item.productId, name: item.title, price: item.unitPriceCents,
              imageUrl: visuals.find(visual => visual.itemId === item.id)?.imageUrl ?? null } } })),
      } : null,
    };
  }

  async updateCheckoutPresence(owner: CheckoutOwner, cartId: number, tabId: string, action: 'enter' | 'heartbeat' | 'leave' | 'depart') {
    return this.prisma.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(192733, ${cartId}::integer)`;
      const ref = await tx.checkoutSnapshot.findFirst({ where: {
        ...this.snapshotOwnerWhere(owner), cartId,
        status: { in: ACTIVE_CHECKOUT_SNAPSHOT_STATUSES },
        OR: [{ orderId: null }, { status: 'BANK_TRANSFER_PENDING' }],
      }, select: { id: true } });
      if (!ref) {
        if (action === 'leave' || action === 'depart') {
          const now = new Date();
          await tx.checkoutPresence.upsert({ where: { cartId_tabId: { cartId, tabId } },
            create: { cartId, tabId, expiresAt: now, departedAt: now }, update: { expiresAt: now, departedAt: now } });
          return { checkoutSnapshotId: '', paymentStartedAt: null, expired: true, status: 'NOT_RESERVED' };
        }
        throw new ConflictException('CHECKOUT_RESERVATION_EXPIRED');
      }
      await tx.checkoutSnapshot.update({ where: { id: ref.id }, data: { updatedAt: new Date() } });
      const snapshot = await tx.checkoutSnapshot.findUniqueOrThrow({ where: { id: ref.id }, include: { items: true } });
      if (!ACTIVE_CHECKOUT_SNAPSHOT_STATUSES.includes(snapshot.status) || snapshot.reservationPhase === 'RECONCILING') throw new ConflictException('CHECKOUT_RESERVATION_RECONCILING');
      await this.assertSnapshotPromoAllowed(snapshot, tx);
      // Departures and heartbeats cannot touch a protected deadline.
      if (snapshot.paymentStartedAt) return this.reservationResponse(snapshot, tx);
      const now = new Date();
      const key = { cartId_tabId: { cartId, tabId } };
      const lease = await tx.checkoutPresence.findUnique({ where: key });
      if (action === 'leave' || action === 'depart') {
        if (!lease) await tx.checkoutPresence.create({ data: { cartId, tabId, expiresAt: now, departedAt: now } });
        if (lease && !lease.departedAt) await tx.checkoutPresence.update({ where: key, data: {
          departedAt: now,
          expiresAt: action === 'leave' ? now : new Date(Math.min(lease.expiresAt.getTime(), now.getTime() + CHECKOUT_DEPARTURE_GRACE_MS)),
        } });
      } else {
        if (snapshot.expiresAt <= now || lease?.departedAt || (action === 'heartbeat' && (!lease || lease.expiresAt <= now))) throw new ConflictException('CHECKOUT_RESERVATION_EXPIRED');
        const expiresAt = new Date(now.getTime() + CHECKOUT_PRESENCE_MS);
        await tx.checkoutPresence.upsert({ where: key, create: { cartId, tabId, expiresAt }, update: { expiresAt } });
      }
      const latest = await tx.checkoutPresence.aggregate({ where: { cartId, expiresAt: { gt: now } }, _max: { expiresAt: true } });
      const updated = await tx.checkoutSnapshot.update({ where: { id: snapshot.id }, data: {
        expiresAt: promoDeadline(latest._max.expiresAt ?? now, hasSnapshotPromo(snapshot), await blackFridayDiscountPolicy(tx)),
      }, include: { items: true } });
      return this.reservationResponse(updated, tx);
    });
  }

  async assertCheckoutPreparationPresence(owner: CheckoutOwner, cartId: number, snapshotId: string, tabId: string) {
    const snapshot = await this.prisma.checkoutSnapshot.findFirst({ where: {
      id: snapshotId, cartId, ...this.snapshotOwnerWhere(owner), status: { in: ACTIVE_CHECKOUT_SNAPSHOT_STATUSES },
    } });
    if (!snapshot || snapshot.reservationPhase === 'RECONCILING') throw new ConflictException('CHECKOUT_RESERVATION_EXPIRED');
    await this.assertSnapshotPromoAllowed(snapshot);
    if (snapshot.expiresAt <= new Date()) throw new ConflictException('CHECKOUT_RESERVATION_EXPIRED');
    if (snapshot.paymentStartedAt) return;
    const lease = await this.prisma.checkoutPresence.findUnique({ where: { cartId_tabId: { cartId, tabId } } });
    if (!lease || lease.departedAt || lease.expiresAt <= new Date()) throw new ConflictException('CHECKOUT_PRESENCE_REQUIRED');
  }

  async startCheckoutPayment(owner: CheckoutOwner, cartId: number, snapshotId: string, paymentIntentId: string, tabId: string) {
    return this.prisma.$transaction(async tx => {
      const locked = await tx.checkoutSnapshot.updateMany({ where: { id: snapshotId, cartId, ...this.snapshotOwnerWhere(owner) }, data: { updatedAt: new Date() } });
      if (!locked.count) throw new ForbiddenException('CHECKOUT_ACCESS_DENIED');
      const snapshot = await tx.checkoutSnapshot.findUniqueOrThrow({ where: { id: snapshotId }, include: { items: true } });
      const now = new Date();
      if (snapshot.stripePaymentIntentId !== paymentIntentId || snapshot.reservationPhase === 'RECONCILING' || !['PAYMENT_BOUND', 'BANK_TRANSFER_PENDING'].includes(snapshot.status)) throw new ConflictException('CHECKOUT_RESERVATION_EXPIRED');
      await this.assertSnapshotPromoAllowed(snapshot, tx);
      if (snapshot.expiresAt <= now) throw new ConflictException('CHECKOUT_RESERVATION_EXPIRED');
      if (snapshot.paymentStartedAt) return this.reservationResponse(snapshot, tx);
      const lease = await tx.checkoutPresence.findUnique({ where: { cartId_tabId: { cartId, tabId } } });
      if (!lease || lease.departedAt || lease.expiresAt <= now) throw new ConflictException('CHECKOUT_PRESENCE_REQUIRED');
      // Lock the cart against concurrent mutations before freezing its revision.
      await tx.$queryRaw`SELECT id FROM "Cart" WHERE id = ${cartId} FOR UPDATE`;
      const cart = await tx.cart.findUnique({ where: { id: cartId } });
      if (!cart || !this.cartBelongsToOwner(cart, owner) || cart.updatedAt.getTime() !== snapshot.cartUpdatedAt.getTime()) throw new ConflictException('CART_CHANGED_DURING_CHECKOUT');
      this.assertCheckoutOwner({ ...owner, customerEmail: snapshot.customerEmail });
      const address = snapshot.shippingAddr as Record<string, unknown> | null;
      if (!address?.firstName || !address.lastName || !address.line1 || !address.city || !address.country || !/^[0-9]{5}$/.test(String(address.postalCode || ''))) throw new BadRequestException('CHECKOUT_SHIPPING_ADDRESS_REQUIRED');
      const protectedSnapshot = await tx.checkoutSnapshot.update({ where: { id: snapshot.id }, data: {
        reservationPhase: 'PROTECTED', paymentStartedAt: now, expiresAt: promoDeadline(new Date(now.getTime() + CHECKOUT_PAYMENT_WINDOW_MS), hasSnapshotPromo(snapshot), await blackFridayDiscountPolicy(tx)),
      }, include: { items: true } });
      return this.reservationResponse(protectedSnapshot, tx);
    });
  }

  async claimCheckoutExpiry(id: string) {
    const policy = await blackFridayDiscountPolicy(this.prisma);
    const deletedPromos = await this.deletedPromoSnapshots();
    return this.prisma.$transaction(async tx => {
      const claimed = await tx.checkoutSnapshot.updateMany({ where: {
        id, AND: [{ OR: [{ expiresAt: { lte: new Date() } }, ...this.blockedPromoSnapshots(policy), ...deletedPromos] }], status: { in: EXPIRABLE_CHECKOUT_SNAPSHOT_STATUSES },
        OR: [{ orderId: null }, { status: 'BANK_TRANSFER_PENDING' }],
      }, data: { reservationPhase: 'RECONCILING' } });
      return claimed.count ? tx.checkoutSnapshot.findUnique({ where: { id }, include: { items: true } }) : null;
    });
  }

  async bindReconciledCheckoutIntent(snapshotId: string, paymentIntentId: string, stripeAccountId: string) {
    const bound = await this.prisma.checkoutSnapshot.updateMany({ where: {
      id: snapshotId, reservationPhase: 'RECONCILING', stripePaymentIntentId: null, status: 'PAYMENT_INTENT_CREATING',
    }, data: { stripePaymentIntentId: paymentIntentId, stripeAccountId, status: 'PAYMENT_BOUND' } });
    if (!bound.count) {
      const current = await this.prisma.checkoutSnapshot.findUnique({ where: { id: snapshotId } });
      if (current?.stripePaymentIntentId !== paymentIntentId) throw new ConflictException('CHECKOUT_RECONCILIATION_CONFLICT');
    }
  }

  async reserveBankTransfer(checkoutSnapshotId: string, paymentIntentId: string, network = 'internal', tabId?: string) {
    return this.prisma.$transaction(async tx => {
      await tx.checkoutSnapshot.update({ where: { id: checkoutSnapshotId }, data: { updatedAt: new Date() } });
      const snapshot = await tx.checkoutSnapshot.findUnique({ where: { id: checkoutSnapshotId }, include: { items: true } });
      if (!snapshot || snapshot.stripePaymentIntentId !== paymentIntentId) throw new ConflictException('STRIPE_PAYMENT_SNAPSHOT_MISMATCH');
      await this.assertSnapshotPromoAllowed(snapshot, tx);
      if (snapshot.status === 'BANK_TRANSFER_PENDING') return snapshot;
      if (snapshot.status !== 'PAYMENT_BOUND' || snapshot.orderId || snapshot.expiresAt <= new Date()) throw new ConflictException('CHECKOUT_NOT_AVAILABLE_FOR_BANK_TRANSFER');
      const admission = await admitBankReservation(tx, snapshot, network);
      const now = new Date();
      if (snapshot.reservationPhase === 'RECONCILING') throw new ConflictException('CHECKOUT_RESERVATION_RECONCILING');
      if (!snapshot.paymentStartedAt) {
        const lease = tabId ? await tx.checkoutPresence.findUnique({ where: { cartId_tabId: { cartId: snapshot.cartId, tabId } } }) : null;
        if (!lease || lease.departedAt || lease.expiresAt <= now) throw new ConflictException('CHECKOUT_PRESENCE_REQUIRED');
        await tx.$queryRaw`SELECT id FROM "Cart" WHERE id = ${snapshot.cartId} FOR UPDATE`;
        const cart = await tx.cart.findUnique({ where: { id: snapshot.cartId } });
        if (!cart || cart.updatedAt.getTime() !== snapshot.cartUpdatedAt.getTime()) throw new ConflictException('CART_CHANGED_DURING_CHECKOUT');
      }
      // Pending orders retain RESERVED inventory. No history, promo redemption,
      // paidAt, account creation or confirmation email occurs here.
      const order = await tx.order.create({ data: {
        userId: snapshot.userId, customerEmail: snapshot.customerEmail,
        status: OrderStatus.PENDING, provider: 'stripe', providerRef: paymentIntentId,
        currency: snapshot.currency, total: this.centsToDecimal(snapshot.totalCents),
        subtotal: this.centsToDecimal(snapshot.subtotalCents), taxRate: snapshot.taxRate,
        taxAmount: this.centsToDecimal(snapshot.taxAmountCents), shippingCost: snapshot.shippingCostCents,
        shippingMethodId: snapshot.shippingMethodId, shippingMethodCode: snapshot.shippingMethodCode,
        discountCents: snapshot.discountCents, promoCodeId: snapshot.promoCodeId, promoCodeCode: snapshot.promoCodeCode,
        shippingAddr: this.toInputJsonValue(snapshot.shippingAddr), billingAddr: this.toInputJsonValue(snapshot.billingAddr),
        items: { create: snapshot.items.map(item => ({ productId: item.productId, variantId: item.variantId,
          title: item.title, quantity: item.quantity, unitPrice: this.centsToDecimal(item.unitPriceCents), lineTotal: this.centsToDecimal(item.lineTotalCents) })) },
      }, include: { items: true } });
      const financial = await tx.checkoutItemFinancial.findMany({ where: { itemId: { in: snapshot.items.map(item => item.id) } } });
      await tx.orderItemFinancial.createMany({ data: order.items.map(item => {
        const source = snapshot.items.find(line => line.variantId === item.variantId);
        const cost = financial.find(line => line.itemId === source?.id);
        return { itemId: item.id, unitCostCents: cost?.unitCostCents ?? null, lotCosts: cost?.lotCosts ?? Prisma.DbNull, productName: cost?.productName ?? item.title, imageUrl: cost?.imageUrl ?? null };
      }) });
      return tx.checkoutSnapshot.update({ where: { id: snapshot.id }, data: {
        status: 'BANK_TRANSFER_PENDING', orderId: order.id,
        ...admission,
        // Bank confirmation is preceded by the same 360-second transition.
        // Never renew it when retrieving/retrying bank instructions.
        reservationPhase: 'PROTECTED',
        paymentStartedAt: snapshot.paymentStartedAt ?? now,
        expiresAt: promoDeadline(snapshot.paymentStartedAt ? snapshot.expiresAt : new Date(now.getTime() + CHECKOUT_PAYMENT_WINDOW_MS), hasSnapshotPromo(snapshot), await blackFridayDiscountPolicy(tx)),
      }, include: { items: true } });
    });
  }

  async releaseCheckoutSnapshot(
    checkoutSnapshotId: string,
    terminalStatus:
      | 'EXPIRED'
      | 'REPLACED'
      | 'PAYMENT_CANCELLED'
      | 'PAYMENT_CREATION_FAILED',
    expectedPaymentIntentId?: string,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
        await assertStripeWebhookFence(tx);
      // Serialize cancellation with signed fulfillment before reading state.
      await tx.checkoutSnapshot.updateMany({ where: { id: checkoutSnapshotId }, data: { updatedAt: new Date() } });
      const snapshot = await tx.checkoutSnapshot.findUnique({
        where: { id: checkoutSnapshotId },
        include: { items: true },
      });
      if (!snapshot || (snapshot.orderId && snapshot.status !== 'BANK_TRANSFER_PENDING')) return;
      if (
        expectedPaymentIntentId !== undefined &&
        snapshot.stripePaymentIntentId !== expectedPaymentIntentId
      ) {
        throw new ConflictException('CHECKOUT_SNAPSHOT_PAYMENT_MISMATCH');
      }
      if (!ACTIVE_CHECKOUT_SNAPSHOT_STATUSES.includes(snapshot.status)) {
        return;
      }

      if (snapshot.orderId) {
        const order = await tx.order.findUnique({ where: { id: snapshot.orderId }, select: { status: true } });
        if (!order || order.status !== OrderStatus.PENDING) throw new ConflictException('BANK_TRANSFER_ORDER_NOT_PENDING');
      }

      await this.releaseStockReservationsForCheckoutSnapshot(tx, snapshot);
      if (snapshot.status === 'BANK_TRANSFER_PENDING' && snapshot.orderId) {
        await tx.order.updateMany({ where: { id: snapshot.orderId, status: OrderStatus.PENDING }, data: { status: OrderStatus.CANCELLED } });
      }
      await tx.checkoutSnapshot.update({
        where: { id: snapshot.id },
        data: { status: terminalStatus },
      });
    });
  }

  async releaseCheckoutSnapshotForCanceledPaymentIntent(
    paymentIntentId: string,
  ): Promise<void> {
    const snapshot = await this.prisma.checkoutSnapshot.findUnique({
      where: { stripePaymentIntentId: paymentIntentId },
      select: { id: true },
    });
    if (!snapshot) return;
    await this.releaseCheckoutSnapshot(
      snapshot.id,
      'PAYMENT_CANCELLED',
      paymentIntentId,
    );
  }

  async listExpiredCheckoutSnapshots(
    limit = 100,
  ): Promise<Array<{ id: string; stripePaymentIntentId: string | null }>> {
    const policy = await blackFridayDiscountPolicy(this.prisma);
    const deletedPromos = await this.deletedPromoSnapshots();
    return this.prisma.checkoutSnapshot.findMany({
      where: {
        OR: [{ orderId: null }, { status: 'BANK_TRANSFER_PENDING' }],
        AND: [
          { OR: [{ expiresAt: { lte: new Date() } }, ...this.blockedPromoSnapshots(policy), ...deletedPromos] },
          { OR: [{ reservationRetryAt: null }, { reservationRetryAt: { lte: new Date() } }] },
        ],
        status: { in: EXPIRABLE_CHECKOUT_SNAPSHOT_STATUSES },
      },
      orderBy: { expiresAt: 'asc' },
      take: Math.max(1, Math.min(limit, 100)),
      select: { id: true, stripePaymentIntentId: true },
    });
  }

  async deferCheckoutReconciliation(id: string) {
    await this.prisma.checkoutSnapshot.updateMany({ where: { id, reservationPhase: 'RECONCILING' }, data: { reservationRetryAt: new Date(Date.now() + 5_000) } });
  }

  async pruneCheckoutPresence() {
    await this.prisma.checkoutPresence.deleteMany({ where: { expiresAt: { lt: new Date(Date.now() - 86400000) } } });
  }

  /**
   * This method has no HTTP controller. It is invoked only after the Stripe
   * webhook signature and PaymentIntent/snapshot binding have been checked.
   */
  async createOrderFromVerifiedStripePayment(input: {
    checkoutSnapshotId: string;
    paymentIntentId: string;
    amountCents: number;
    currency: string;
    occurredAt: Date;
  }, accountConflictRetry = 0): Promise<VerifiedStripeOrderResult> {
    const normalizedCurrency = input.currency.toUpperCase();

    let result: VerifiedStripeOrderResult;
    try {
      result = await this.prisma.$transaction(async (tx) => {
        await assertStripeWebhookFence(tx);
        const snapshotRef = await tx.checkoutSnapshot.findUnique({
          where: { id: input.checkoutSnapshotId },
          select: { id: true },
        });
        if (!snapshotRef)
          throw new NotFoundException('CHECKOUT_SNAPSHOT_NOT_FOUND');

        // Serialize signed success fulfillment against missing-intent recovery
        // finalization. Whichever transaction wins is visible to the other.
        await tx.checkoutSnapshot.update({
          where: { id: snapshotRef.id },
          data: { updatedAt: new Date() },
        });
        const snapshot = await tx.checkoutSnapshot.findUnique({
          where: { id: snapshotRef.id },
          include: { items: true },
        });
        if (!snapshot)
          throw new NotFoundException('CHECKOUT_SNAPSHOT_NOT_FOUND');
        if (snapshot.stripePaymentIntentId !== input.paymentIntentId) {
          throw new BadRequestException('STRIPE_PAYMENT_SNAPSHOT_MISMATCH');
        }
        if (
          snapshot.totalCents !== input.amountCents ||
          snapshot.currency.toUpperCase() !== normalizedCurrency
        ) {
          throw new BadRequestException('STRIPE_PAYMENT_AMOUNT_MISMATCH');
        }
        if (
          [
            'REPLACED',
            'EXPIRED',
            'PAYMENT_CANCELLED',
            'PAYMENT_CREATION_FAILED',
          ].includes(snapshot.status)
        ) {
          throw new ConflictException('CHECKOUT_SNAPSHOT_ALREADY_RELEASED');
        }
        // A deadline stops new attempts, not verified fulfillment. Units stay
        // reserved until provider cancellation is confirmed; success winning
        // that race (including delayed processing) consumes them exactly once.

        const existing = await tx.order.findUnique({
          where: { providerRef: input.paymentIntentId },
          include: { items: true },
        });
        const completingBankTransfer = existing?.status === OrderStatus.PENDING && snapshot.status === 'BANK_TRANSFER_PENDING';
        if (snapshot.status === 'BANK_TRANSFER_PENDING' && existing?.status === OrderStatus.CANCELLED) throw new ConflictException('BANK_TRANSFER_ORDER_CANCELLED');
        if (existing && !completingBankTransfer) {
          return {
            orderId: existing.id,
            userId: existing.userId,
            checkoutSnapshotId: snapshot.id,
            created: false,
            status: existing.status,
            accountCreated: false,
          };
        }

        await lockWelcomeBenefit(tx, snapshot.customerEmail);
        const lifecycleStatus = await this.resolvePersistedPaymentLifecycle(
          tx,
          input.paymentIntentId,
        );
        const promo = snapshot.promoCodeId
          ? await tx.promoCode.findUnique({
              where: { id: snapshot.promoCodeId },
              select: { id: true },
            })
          : null;

        const resolvedAccount =
          lifecycleStatus === OrderStatus.PAID
            ? await this.guestOrderAccountService.resolveUserForCompletedOrder(
                tx,
                snapshot,
              )
            : {
                userId: snapshot.userId,
                accountCreated: false,
              };

        const order = completingBankTransfer
          ? await tx.order.update({ where: { id: existing!.id }, data: { status: lifecycleStatus, paidAt: input.occurredAt, userId: resolvedAccount.userId } })
          : await tx.order.create({
          data: {
            userId: resolvedAccount.userId,
            customerEmail: snapshot.customerEmail,
            status: lifecycleStatus,
            paidAt: input.occurredAt,
            subtotal: this.centsToDecimal(snapshot.subtotalCents),
            taxRate: snapshot.taxRate,
            taxAmount: this.centsToDecimal(snapshot.taxAmountCents),
            shippingCost: snapshot.shippingCostCents,
            shippingMethodId: snapshot.shippingMethodId,
            shippingMethodCode: snapshot.shippingMethodCode,
            discountCents: snapshot.discountCents,
            disputeLostCents: snapshot.disputeLostCents,
            promoCodeId: promo?.id ?? null,
            promoCodeCode: snapshot.promoCodeCode,
            total: this.centsToDecimal(snapshot.totalCents),
            currency: snapshot.currency,
            provider: 'stripe',
            providerRef: input.paymentIntentId,
            shippingAddr: this.toInputJsonValue(snapshot.shippingAddr),
            billingAddr: this.toInputJsonValue(snapshot.billingAddr),
          },
        });

        if (!completingBankTransfer) await tx.orderItem.createMany({
          data: snapshot.items.map((item) => ({
            orderId: order.id,
            productId: item.productId,
            variantId: item.variantId,
            title: item.title,
            unitPrice: this.centsToDecimal(item.unitPriceCents),
            quantity: item.quantity,
            lineTotal: this.centsToDecimal(item.lineTotalCents),
          })),
        });
        const created = await tx.order.findUnique({
          where: { id: order.id },
          include: { items: true },
        });
        if (!created)
          throw new NotFoundException('ORDER_NOT_FOUND_AFTER_CREATE');
        const financialSnapshots = await tx.checkoutItemFinancial.findMany({
          where: { itemId: { in: snapshot.items.map(item => item.id) } },
        });
        if (!completingBankTransfer) await tx.orderItemFinancial.createMany({ data: created.items.map(item => {
          const source = snapshot.items.find(line => line.variantId === item.variantId);
          const financial = financialSnapshots.find(line => line.itemId === source?.id);
          return { itemId: item.id, unitCostCents: financial?.unitCostCents ?? null,
            lotCosts: financial?.lotCosts ?? Prisma.DbNull,
            productName: financial?.productName ?? item.title, imageUrl: financial?.imageUrl ?? null };
        }) });


        await recordWelcomePurchase(tx, created, snapshot.id);
        if (lifecycleStatus === OrderStatus.PAID) {
          await this.consumeStockReservationsForCheckoutSnapshot(
            tx,
            created.id,
            snapshot,
          );
          await this.clearCartIfSnapshotStillCurrent(tx, snapshot);
          if (snapshot.userId != null) {
            await this.fillMissingUserNames(
              tx,
              snapshot.userId,
              this.extractNames(snapshot.shippingAddr),
              this.extractNames(snapshot.billingAddr),
            );
          }
          if (resolvedAccount.userId != null) {
            await this.historialService.incrementOrderProgress(
              resolvedAccount.userId,
              this.computeOrderItemsQuantity(created.items),
              tx,
            );
          }
          await this.handlePromoUsageOnPaid(tx, created);
        } else if (lifecycleStatus === OrderStatus.REFUNDED) {
          await this.releaseStockReservationsForCheckoutSnapshot(tx, snapshot);
          // A refund arriving before success must not leave the purchased items
          // in the cart. This transaction only runs once per PaymentIntent.
          await this.clearCartIfSnapshotStillCurrent(tx, snapshot);
        }

        await tx.checkoutSnapshot.update({
          where: { id: snapshot.id },
          data: {
            orderId: order.id,
            status:
              lifecycleStatus === OrderStatus.PAID
                ? 'ORDER_CREATED'
                : lifecycleStatus,
          },
        });

        // Persist auxiliary obligations in the same commit as the order.
        if (created.status === OrderStatus.PAID) await tx.checkoutEffect.createMany({
          data: ['ANALYTICS', 'INITIAL_SETUP', 'ORDER_CONFIRMATION'].map(kind => ({
            checkoutSnapshotId: snapshot.id, orderId: created.id, userId: resolvedAccount.userId, kind,
            accountScenario: kind === 'INITIAL_SETUP' ? ('passwordSetupScenario' in resolvedAccount ? resolvedAccount.passwordSetupScenario : null) : null,
          })), skipDuplicates: true,
        });

        return {
          orderId: created.id,
          userId: resolvedAccount.userId,
          checkoutSnapshotId: snapshot.id,
          created: true,
          status: created.status,
          accountCreated: resolvedAccount.accountCreated,
        };
      });
    } catch (error) {
      // A stale Stripe event may be reclaimed while the original worker is
      // still committing. providerRef is unique, so a losing concurrent
      // create is a duplicate fulfillment, not a reason to compensate/refund
      // a payment the winning worker successfully created.
      if (!this.isUniqueConstraintError(error)) throw error;
      const existing = await this.prisma.order.findUnique({
        where: { providerRef: input.paymentIntentId },
        select: { id: true, userId: true, status: true },
      });
      if (!existing) {
        // A unique email race aborts the PostgreSQL transaction. Retry the
        // complete fulfillment transaction after the winning account create
        // commits; the next lookup resolves the single canonical User.
        if (accountConflictRetry < 2) {
          return this.createOrderFromVerifiedStripePayment(
            input,
            accountConflictRetry + 1,
          );
        }
        throw error;
      }
      result = {
        orderId: existing.id,
        userId: existing.userId,
        checkoutSnapshotId: input.checkoutSnapshotId,
        created: false,
        status: existing.status,
        accountCreated: false,
      };
    }

    return result;
  }

  async recordCompletedCheckoutAnalytics(
    checkoutSnapshotId: string,
    orderId: number,
  ): Promise<void> {
      await this.prisma.$transaction(async (tx) => {
        const started = await tx.customerActivityEvent.findUnique({
          where: {
            eventType_checkoutSnapshotId: {
              eventType: CustomerActivityEventType.CHECKOUT_STARTED,
              checkoutSnapshotId,
            },
          },
          select: { userId: true, sessionId: true },
        });
        if (!started) return;
        await tx.customerActivityEvent.deleteMany({
          where: {
            eventType: CustomerActivityEventType.CHECKOUT_ABANDONED,
            checkoutSnapshotId,
          },
        });
        await tx.customerActivityEvent.upsert({
          where: {
            eventType_checkoutSnapshotId: {
              eventType: CustomerActivityEventType.CHECKOUT_COMPLETED,
              checkoutSnapshotId,
            },
          },
          update: { orderId },
          create: {
            userId: started.userId,
            sessionId: started.sessionId,
            eventType: CustomerActivityEventType.CHECKOUT_COMPLETED,
            checkoutSnapshotId,
            orderId,
          },
        });
      });
  }

  async applyStripePaymentLifecycle(
    paymentIntentId: string,
    targetStatus: StripeLifecycleStatus,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
        await assertStripeWebhookFence(tx);
      await this.applyStripePaymentLifecycleInTransaction(
        tx,
        paymentIntentId,
        targetStatus,
      );
    });
  }

  /**
   * Stripe can deliver related dispute events out of order. Re-resolve the
   * persisted event ledger by Stripe's occurredAt timestamp instead of using
   * the event currently being delivered as the lifecycle source of truth.
   */
  async reconcileStripePaymentLifecycle(
    paymentIntentId: string,
  ): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
        await assertStripeWebhookFence(tx);
      const targetStatus = await this.resolvePersistedPaymentLifecycle(
        tx,
        paymentIntentId,
      );
      await this.applyStripePaymentLifecycleInTransaction(
        tx,
        paymentIntentId,
        targetStatus,
      );
    });
  }

  /**
   * A closed lost Stripe dispute is not necessarily a full refund. Aggregate
   * the signed amounts of distinct claimed loss events, cap them at the frozen
   * checkout total, and persist that non-additive aggregate. The caller then
   * reconciles the derived lifecycle, including loss-before-success delivery.
   */
  async recordStripeClosedLostDispute(input: {
    eventId: string;
    paymentIntentId: string;
    amountCents: number;
  }): Promise<'FULL' | 'PARTIAL' | 'IGNORED'> {
    if (!Number.isSafeInteger(input.amountCents) || input.amountCents <= 0) {
      return 'IGNORED';
    }

    return this.prisma.$transaction(async (tx) => {
        await assertStripeWebhookFence(tx);
      const snapshotRef = await tx.checkoutSnapshot.findUnique({
        where: { stripePaymentIntentId: input.paymentIntentId },
        select: { id: true },
      });
      if (!snapshotRef) {
        return 'IGNORED';
      }

      // Serialize concurrent closed-loss handlers on the snapshot row before
      // querying the event ledger. Without this lock, two different disputes
      // can each read a partial total and overwrite one another.
      await tx.checkoutSnapshot.update({
        where: { id: snapshotRef.id },
        data: { updatedAt: new Date() },
      });
      const snapshot = await tx.checkoutSnapshot.findUnique({
        where: { id: snapshotRef.id },
        select: {
          id: true,
          orderId: true,
          status: true,
          totalCents: true,
        },
      });
      if (!snapshot || snapshot.status === OrderStatus.REFUNDED) {
        return 'IGNORED';
      }

      // The signed event was already claimed before this method runs. Retain
      // its exact amount; event IDs make the following aggregate replay-safe.
      const updatedEvent = await tx.stripeWebhookEvent.updateMany({
        where: { id: input.eventId, paymentIntentId: input.paymentIntentId },
        data: {
          amountCents: input.amountCents,
        },
      });
      if (updatedEvent.count !== 1) {
        throw new ConflictException('STRIPE_WEBHOOK_EVENT_NOT_CLAIMED');
      }

      const lossEvents = await tx.stripeWebhookEvent.findMany({
        where: {
          paymentIntentId: input.paymentIntentId,
          type: 'charge.dispute.closed',
          amountCents: { not: null },
        },
        select: { amountCents: true },
      });
      let lossCents = 0;
      for (const event of lossEvents) {
        const amount = event.amountCents ?? 0;
        if (!Number.isSafeInteger(amount) || amount <= 0) continue;
        lossCents = Math.min(snapshot.totalCents, lossCents + amount);
      }
      const fullLoss = lossCents >= snapshot.totalCents;
      const eventLifecycleStatus = fullLoss
        ? OrderStatus.REFUNDED
        : OrderStatus.PAID;
      await tx.stripeWebhookEvent.update({
        where: { id: input.eventId },
        data: { lifecycleStatus: eventLifecycleStatus },
      });

      await tx.checkoutSnapshot.update({
        where: { id: snapshot.id },
        data: { disputeLostCents: lossCents },
      });
      if (snapshot.orderId) {
        await tx.order.updateMany({
          where: { id: snapshot.orderId },
          data: { disputeLostCents: lossCents },
        });
      }

      return fullLoss ? 'FULL' : 'PARTIAL';
    });
  }

  private async applyStripePaymentLifecycleInTransaction(
    tx: Prisma.TransactionClient,
    paymentIntentId: string,
    targetStatus: StripeLifecycleStatus,
  ): Promise<void> {
    await tx.$queryRaw`SELECT id FROM "Order" WHERE "providerRef"=${paymentIntentId} FOR UPDATE`;
    const order = await tx.order.findUnique({
      where: { providerRef: paymentIntentId },
      include: { items: true },
    });

    // A signed terminal event can arrive before payment_intent.succeeded.
    // Keep a dispute reservation, but release an unfulfilled full refund.
    if (!order) {
      const snapshot = await tx.checkoutSnapshot.findUnique({
        where: { stripePaymentIntentId: paymentIntentId },
        include: { items: true },
      });
      if (!snapshot) return;

      if (targetStatus === OrderStatus.REFUNDED) {
        await this.releaseStockReservationsForCheckoutSnapshot(tx, snapshot);
        await tx.checkoutSnapshot.update({
          where: { id: snapshot.id },
          data: { status: OrderStatus.REFUNDED },
        });
      } else if (targetStatus === OrderStatus.DISPUTED) {
        await tx.checkoutSnapshot.updateMany({
          where: { id: snapshot.id, orderId: null },
          data: { status: OrderStatus.DISPUTED },
        });
      }
      return;
    }

    const snapshot = await tx.checkoutSnapshot.findUnique({
      where: { orderId: order.id },
      include: { items: true },
    });

    const afterSales=await tx.afterSaleOperation.findMany({where:{orderId:order.id}});
    if(afterSales.length && targetStatus===OrderStatus.REFUNDED) {
      const events=await tx.stripeWebhookEvent.findMany({where:{paymentIntentId,type:'charge.refunded'}});
      const latest=[...events].sort((a,b)=>b.occurredAt.getTime()-a.occurredAt.getTime())[0];
      const refunds=(latest?.payload as any)?.data?.object?.refunds;
      const matched=Array.isArray(refunds?.data) && !refunds.has_more && refunds.data.every((r:any)=>r.status==='succeeded' && afterSales.some(op=>op.externalReference===r.id && op.refundCents===r.amount));
      const returned=afterSales.filter(op=>op.kind==='RETURN').reduce((n,op)=>n+op.refundCents,0);
      if(matched && latest?.refundCumulativeCents===returned) return;
      throw new ConflictException('AFTER_SALE_REFUND_RECONCILIATION_REQUIRED');
    }

    if (targetStatus === OrderStatus.REFUNDED) {
      // A previous direct admin update may already have set REFUNDED while
      // leaving a consumed reservation behind. Always repair stock first;
      // the reservation claim makes both stock and history idempotent.
      const returnedStock = snapshot
        ? await this.returnConsumedStockReservationsForRefund(
            tx,
            order.id,
            snapshot,
          )
        : false;
      if (snapshot) {
        await this.releaseStockReservationsForCheckoutSnapshot(tx, snapshot);
      }

      const wasRefunded = order.status === OrderStatus.REFUNDED;
      const updated = wasRefunded
        ? order
        : await tx.order.update({
            where: { id: order.id },
            data: {
              status: OrderStatus.REFUNDED,
              preDisputeStatus: null,
            },
            include: { items: true },
          });

      if ((!wasRefunded || returnedStock) && updated.userId != null) {
        // Stock restoration has its own idempotency claim. Accreditation is
        // derived from the newly authoritative REFUNDED status even when an
        // older order has no reservation rows to return.
        await this.historialService.syncFromOrders(updated.userId, tx);
      }

      await tx.checkoutSnapshot.updateMany({
        where: { orderId: order.id },
        data: { status: OrderStatus.REFUNDED },
      });
      return;
    }

    // A refund is terminal. Do not let a stale dispute/reinstatement change
    // a locally reconciled full refund.
    if (order.status === OrderStatus.REFUNDED) return;

    if (targetStatus === OrderStatus.DISPUTED) {
      if (order.status === OrderStatus.DISPUTED) return;

      await tx.order.update({
        where: { id: order.id },
        data: {
          status: OrderStatus.DISPUTED,
          preDisputeStatus: order.status,
        },
      });
      await tx.checkoutSnapshot.updateMany({
        where: { orderId: order.id },
        data: { status: OrderStatus.DISPUTED },
      });
      return;
    }

    // A reinstated/won dispute must restore fulfillment progress. If the
    // original successful event had not yet consumed the reservation, consume
    // it now; otherwise leave already-consumed stock untouched.
    if (order.status !== OrderStatus.DISPUTED) return;
    if (!snapshot) throw new NotFoundException('CHECKOUT_SNAPSHOT_NOT_FOUND');

    const consumedNow = await this.consumeStockReservationsForCheckoutSnapshot(
      tx,
      order.id,
      snapshot,
    );
    const restoredStatus = order.preDisputeStatus ?? OrderStatus.PAID;
    const restored = await tx.order.update({
      where: { id: order.id },
      data: { status: restoredStatus, preDisputeStatus: null },
      include: { items: true },
    });
    if (consumedNow) {
      await this.clearCartIfSnapshotStillCurrent(tx, snapshot);
      if (restored.userId != null) {
        await this.historialService.incrementOrderProgress(
          restored.userId,
          this.computeOrderItemsQuantity(restored.items),
          tx,
        );
      }
      await this.handlePromoUsageOnPaid(tx, restored, OrderStatus.DISPUTED);
      if (restoredStatus === OrderStatus.PAID) await tx.checkoutEffect.createMany({
        data: ['ANALYTICS', 'INITIAL_SETUP', 'ORDER_CONFIRMATION'].map(kind => ({
          checkoutSnapshotId: snapshot.id, orderId: restored.id, userId: restored.userId, kind,
        })), skipDuplicates: true,
      });
    }
    await tx.checkoutSnapshot.update({
      where: { id: snapshot.id },
      data: { status: 'ORDER_CREATED' },
    });
  }
  async claimOrderConfirmationEmail(
    checkoutSnapshotId: string,
  ): Promise<boolean> {
    const result = await this.prisma.checkoutSnapshot.updateMany({
      where: {
        id: checkoutSnapshotId,
        confirmationEmailSentAt: null,
        OR: [
          { confirmationEmailClaimedAt: null },
          {
            confirmationEmailClaimedAt: {
              lt: new Date(Date.now() - CONFIRMATION_EMAIL_CLAIM_STALE_MS),
            },
          },
        ],
      },
      data: { confirmationEmailClaimedAt: new Date() },
    });
    return result.count === 1;
  }

  async markOrderConfirmationEmailSent(
    checkoutSnapshotId: string,
  ): Promise<void> {
    await this.prisma.checkoutSnapshot.update({
      where: { id: checkoutSnapshotId },
      data: { confirmationEmailSentAt: new Date() },
    });
  }

  async releaseOrderConfirmationEmailClaim(
    checkoutSnapshotId: string,
  ): Promise<void> {
    await this.prisma.checkoutSnapshot.updateMany({
      where: { id: checkoutSnapshotId, confirmationEmailSentAt: null },
      data: { confirmationEmailClaimedAt: null },
    });
  }

  async getPaymentProcessingStatus(
    userId: number,
    providerRef?: string,
  ): Promise<Record<string, unknown>> {
    return this.getPaymentProcessingStatusForOwner({ userId }, providerRef);
  }

  async getPaymentProcessingStatusForOwner(
    owner: CheckoutOwner,
    providerRef?: string,
  ): Promise<Record<string, unknown>> {
    const normalizedProviderRef = String(providerRef ?? '').trim();

    if (!normalizedProviderRef) {
      throw new BadRequestException('PROVIDER_REF_REQUIRED');
    }

    const isAuthenticatedOwner = typeof owner.userId === 'number';
    const numericOrderId = isAuthenticatedOwner && /^\d+$/.test(normalizedProviderRef)
      ? Number(normalizedProviderRef)
      : null;
    let order: {
      id: number;
      status: OrderStatus;
      providerRef: string | null;
      updatedAt: Date;
    } | null;
    if (isAuthenticatedOwner) {
      order = await this.prisma.order.findFirst({
        where: {
          userId: owner.userId,
          OR: [
            { providerRef: normalizedProviderRef },
            ...(Number.isSafeInteger(numericOrderId) && numericOrderId! > 0
              ? [{ id: numericOrderId! }]
              : []),
          ],
        },
        select: {
          id: true,
          status: true,
          providerRef: true,
          updatedAt: true,
        },
      });
    } else {
      const snapshot = await this.prisma.checkoutSnapshot.findFirst({
        where: {
          ...this.snapshotOwnerWhere(owner),
          stripePaymentIntentId: normalizedProviderRef,
          order: {
            is: {
              OR: [
                { providerRef: normalizedProviderRef },
              ],
            },
          },
        },
        select: {
          order: {
            select: {
              id: true,
              status: true,
              providerRef: true,
              updatedAt: true,
            },
          },
        },
      });
      order = snapshot?.order ?? null;
    }

    if (!order) {
      return {
        providerRef: normalizedProviderRef,
        found: false,
        isProcessed: false,
      };
    }

    const isProcessed =
      order.status === OrderStatus.PAID ||
      order.status === OrderStatus.PROCESSING ||
      order.status === OrderStatus.REFUNDED ||
      order.status === OrderStatus.SHIPPED ||
      order.status === OrderStatus.DELIVERED;

    return {
      ...(numericOrderId === null ? { providerRef: order.providerRef } : {}),
      found: true,
      orderId: order.id,
      orderStatus: order.status,
      isProcessed,
      updatedAt: order.updatedAt,
    };
  }

  async getCurrentCheckoutPaymentProcessingStatus(
    userId: number,
  ): Promise<Record<string, unknown>> {
    return this.getCurrentCheckoutPaymentProcessingStatusForOwner({ userId });
  }

  async getCurrentCheckoutPaymentProcessingStatusForOwner(
    owner: CheckoutOwner,
  ): Promise<Record<string, unknown>> {
    const snapshot = await this.prisma.checkoutSnapshot.findFirst({
      where: {
        ...this.snapshotOwnerWhere(owner),
        stripePaymentIntentId: { not: null },
        status: {
          in: ['PAYMENT_BOUND', 'REPLACEMENT_PENDING', 'ORDER_CREATED'],
        },
      },
      orderBy: { updatedAt: 'desc' },
      select: {
        status: true,
        order: {
          select: { id: true, status: true, updatedAt: true },
        },
      },
    });

    if (!snapshot) {
      return { found: false, isProcessed: false, paymentPending: false };
    }
    if (!snapshot.order) {
      return { found: false, isProcessed: false, paymentPending: true };
    }

    const isProcessed =
      snapshot.order.status === OrderStatus.PAID ||
      snapshot.order.status === OrderStatus.PROCESSING ||
      snapshot.order.status === OrderStatus.REFUNDED ||
      snapshot.order.status === OrderStatus.SHIPPED ||
      snapshot.order.status === OrderStatus.DELIVERED;
    return {
      found: true,
      orderId: snapshot.order.id,
      orderStatus: snapshot.order.status,
      isProcessed,
      paymentPending: !isProcessed,
      updatedAt: snapshot.order.updatedAt,
    };
  }

  async listOrders(
    user: AuthenticatedUser,
    pagination: PaginationDto,
  ): Promise<{
    data: Record<string, unknown>[];
    meta: Record<string, number>;
  }> {
    const page = pagination.page ?? 1;
    const requestedPageSize = pagination.pageSize ?? 20;
    const pageSize = Math.min(requestedPageSize, 100);
    const skip = (page - 1) * pageSize;

    const orderBy = this.resolveOrderBy(pagination.sort, pagination.order);

    const canAccessAll = hasAnyRole(user.role, [
      Role.SUPERADMIN,
    ]);
    const where = canAccessAll ? {} : { userId: user.id };

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        orderBy,
        skip,
        take: pageSize,
        include: { items: true },
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders.map((order) => this.serializeOrder(order)),
      meta: {
        page,
        pageSize,
        total,
      },
    };
  }

  async getOrderById(
    user: AuthenticatedUser,
    orderId: number,
  ): Promise<Record<string, unknown>> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });

    if (!order) {
      throw new NotFoundException('ORDER_NOT_FOUND');
    }

    const isOwner = order.userId === user.id;
    const canAccessAll = hasAnyRole(user.role, [
      Role.SUPERADMIN,
    ]);
    if (!canAccessAll && !isOwner) {
      throw new ForbiddenException('ACCESS_DENIED');
    }

    return this.serializeOrder(order);
  }

  private async resolvePersistedPaymentLifecycle(
    tx: Prisma.TransactionClient,
    paymentIntentId: string,
  ): Promise<StripeLifecycleStatus> {
    const events = await tx.stripeWebhookEvent.findMany({
      where: {
        paymentIntentId,
        lifecycleStatus: { not: null },
      },
      orderBy: [{ occurredAt: 'desc' }, { createdAt: 'desc' }],
      select: { lifecycleStatus: true, occurredAt: true, type: true },
    });

    // Every row here was signature-verified before it was persisted. A FAILED
    // processing attempt is still authoritative Stripe lifecycle evidence and
    // must not be ignored while waiting for its retry.
    // A refund is terminal even if a later unrelated event is delivered after
    // it. This specifically handles refund-before-success delivery order.
    if (
      events.some((event) => event.lifecycleStatus === OrderStatus.REFUNDED)
    ) {
      return OrderStatus.REFUNDED;
    }

    const latestOccurredAt = events[0]?.occurredAt.getTime();
    const latestEvents =
      latestOccurredAt === undefined
        ? []
        : events.filter(
            (event) => event.occurredAt.getTime() === latestOccurredAt,
          );

    // Stripe Event.created has second precision. If a stale dispute and its
    // closing/reinstating event share a second, do not fall back to database
    // delivery order: a verified PAID resolution wins over DISPUTED.
    if (
      latestEvents.some((event) => event.lifecycleStatus === OrderStatus.PAID)
    ) {
      return OrderStatus.PAID;
    }
    if (
      latestEvents.some(
        (event) => event.lifecycleStatus === OrderStatus.DISPUTED,
      )
    ) {
      return OrderStatus.DISPUTED;
    }
    return OrderStatus.PAID;
  }

  private async clearCartIfSnapshotStillCurrent(
    tx: Prisma.TransactionClient,
    snapshot: CheckoutSnapshotWithItems,
  ): Promise<void> {
    // Lock the server-owned cart row inside the fulfillment transaction. Cart
    // writes serialize behind this update, so subtraction and total
    // recalculation cannot race a concurrent customer edit.
    const cartClaim = await tx.cart.updateMany({
      where: {
        id: snapshot.cartId,
        userId: snapshot.userId,
        anonymousId: snapshot.anonymousId,
      },
      data: { updatedAt: new Date() },
    });
    if (cartClaim.count !== 1) return;

    const purchasedByVariant = new Map<number, number>();
    for (const item of snapshot.items) {
      purchasedByVariant.set(
        item.variantId,
        (purchasedByVariant.get(item.variantId) ?? 0) + item.quantity,
      );
    }

    const currentItems = await tx.cartItem.findMany({
      where: { cartId: snapshot.cartId },
      select: { id: true, variantId: true, qty: true, priceAtAdd: true },
    });
    for (const item of currentItems) {
      const purchasedQuantity = purchasedByVariant.get(item.variantId) ?? 0;
      if (purchasedQuantity <= 0) continue;

      const remainingQuantity = Math.max(0, item.qty - purchasedQuantity);
      if (remainingQuantity === 0) {
        await tx.cartItem.delete({ where: { id: item.id } });
      } else {
        await tx.cartItem.update({
          where: { id: item.id },
          data: { qty: remainingQuantity },
        });
      }
    }

    const remainingItems = await tx.cartItem.findMany({
      where: { cartId: snapshot.cartId },
      select: { qty: true, priceAtAdd: true },
    });
    await tx.cart.update({
      where: { id: snapshot.cartId },
      data: {
        itemsCount: remainingItems.reduce((sum, item) => sum + item.qty, 0),
        subtotal: remainingItems.reduce(
          (sum, item) => sum + item.qty * item.priceAtAdd,
          0,
        ),
      },
    });
  }

  private async findActiveCheckoutSnapshot(
    owner: CheckoutOwner,
    cartId: number,
    client: Pick<Prisma.TransactionClient, 'checkoutSnapshot'> = this.prisma,
  ): Promise<CheckoutSnapshotWithItems | null> {
    return client.checkoutSnapshot.findFirst({
      where: {
        ...this.snapshotOwnerWhere(owner),
        cartId,
        OR: [{ orderId: null }, { status: 'BANK_TRANSFER_PENDING' }],
        status: { in: ACTIVE_CHECKOUT_SNAPSHOT_STATUSES },
      },
      orderBy: { createdAt: 'desc' },
      include: { items: true },
    });
  }

  private async getCheckoutPaymentRecoveryBlockReason(
    tx: Prisma.TransactionClient,
    input: CheckoutPaymentRecoveryInput,
    token: string,
  ): Promise<string | null> {
    const snapshot = await tx.checkoutSnapshot.findUnique({
      where: { id: input.checkoutSnapshotId },
      select: {
        userId: true,
        anonymousId: true,
        cartId: true,
        orderId: true,
        status: true,
        stripePaymentIntentId: true,
        stripeAccountId: true,
        paymentRecoveryToken: true,
        totalCents: true,
        currency: true,
      },
    });
    if (!snapshot) return 'SNAPSHOT_NOT_FOUND';
    if (
      snapshot.userId !== input.userId ||
      snapshot.anonymousId !== input.anonymousId ||
      snapshot.cartId !== input.cartId ||
      snapshot.orderId !== null ||
      snapshot.status !== 'MISSING_RECOVERY_PENDING' ||
      snapshot.paymentRecoveryToken !== token ||
      snapshot.stripePaymentIntentId !== input.paymentIntentId ||
      snapshot.stripeAccountId !== input.stripeAccountId ||
      snapshot.totalCents !== input.amountCents ||
      snapshot.currency.toUpperCase() !== input.currency.toUpperCase()
    ) {
      return 'SNAPSHOT_STATE_MISMATCH';
    }

    const cart = await tx.cart.findUnique({
      where: { id: input.cartId },
      select: { userId: true, anonymousId: true, updatedAt: true },
    });
    if (
      !cart ||
      cart.userId !== input.userId ||
      cart.anonymousId !== input.anonymousId ||
      cart.updatedAt.getTime() !== input.cartUpdatedAt.getTime()
    ) {
      return 'CART_CHANGED_OR_NOT_OWNED';
    }

    const [order, successfulWebhook, competingSnapshot, reservations] =
      await Promise.all([
        tx.order.findFirst({
          where: { providerRef: input.paymentIntentId },
          select: { id: true },
        }),
        tx.stripeWebhookEvent.findFirst({
          where: {
            paymentIntentId: input.paymentIntentId,
            OR: [
              {
                type: {
                  in: ['payment_intent.succeeded', 'charge.succeeded'],
                },
              },
              { lifecycleStatus: OrderStatus.PAID },
            ],
          },
          select: { id: true },
        }),
        tx.checkoutSnapshot.findFirst({
          where: {
            id: { not: input.checkoutSnapshotId },
            userId: input.userId,
            anonymousId: input.anonymousId,
            cartId: input.cartId,
            orderId: null,
            stripePaymentIntentId: { not: null },
            status: { in: ACTIVE_CHECKOUT_SNAPSHOT_STATUSES },
          },
          select: { id: true },
        }),
        tx.checkoutStockReservation.findMany({
          where: { checkoutSnapshotId: input.checkoutSnapshotId },
          select: { status: true },
        }),
      ]);

    if (order) return 'ORDER_ALREADY_EXISTS';
    if (successfulWebhook) return 'SUCCESSFUL_WEBHOOK_EXISTS';
    if (competingSnapshot) return 'COMPETING_PAYMENT_EXISTS';
    if (
      !reservations.length ||
      reservations.some((reservation) => reservation.status !== 'RESERVED')
    ) {
      return 'RESERVATION_STATE_AMBIGUOUS';
    }
    return null;
  }

  private reuseActiveCheckoutSnapshot(
    snapshot: CheckoutSnapshotWithItems,
    requestFingerprint: string,
    now: Date,
  ): CheckoutSnapshotResponse {
    if (snapshot.reservationPhase === 'RECONCILING') throw new ConflictException('CHECKOUT_RESERVATION_RECONCILING');
    if (snapshot.paymentStartedAt) return this.buildCheckoutSnapshotResponse(snapshot, now, true);
    const replacementRequired =
      snapshot.status === 'REPLACEMENT_PENDING' ||
      snapshot.expiresAt <= now ||
      snapshot.requestFingerprint !== requestFingerprint;
    return this.buildCheckoutSnapshotResponse(
      snapshot,
      now,
      true,
      replacementRequired,
    );
  }

  private buildCheckoutSnapshotResponse(
    snapshot: CheckoutSnapshotWithItems,
    now: Date,
    reused: boolean,
    replacementRequired = false,
  ): CheckoutSnapshotResponse {
    const shippingCostCents = snapshot.shippingCostCents;
    const shippingMethod: ShippingMethodPublic = {
      id: snapshot.shippingMethodId ?? 0,
      code: snapshot.shippingMethodCode as ShippingMethodCode,
      label: snapshot.shippingMethodLabel ?? snapshot.shippingMethodCode ?? '',
      priceCents: snapshot.shippingMethodPriceCents ?? shippingCostCents,
      amountCents: shippingCostCents,
      description: snapshot.shippingMethodDescription,
      amount: this.formatMoney(shippingCostCents),
    };

    return {
      checkoutSnapshotId: snapshot.id,
      cartId: snapshot.cartId,
      amountCents: snapshot.totalCents,
      currency: snapshot.currency,
      summary: {
        currency: snapshot.currency,
        subtotal: this.formatMoney(snapshot.subtotalCents),
        taxRate: this.formatRate(snapshot.taxRate),
        taxAmount: this.formatMoney(snapshot.taxAmountCents),
        shippingCost: this.formatMoney(shippingCostCents),
        discount: this.formatMoney(-snapshot.discountCents),
        total: this.formatMoney(snapshot.totalCents),
      },
      lineItems: snapshot.items.map((item) => ({
        productId: item.productId,
        title: item.title,
        quantity: item.quantity,
        unitPrice: this.formatMoney(item.unitPriceCents),
        lineTotal: this.formatMoney(item.lineTotalCents),
      })),
      shippingMethod,
      totals: {
        subtotalCents: snapshot.subtotalCents,
        shippingCents: shippingCostCents,
        discountCents: snapshot.discountCents,
        totalCents: snapshot.totalCents,
      },
      paymentIntentId: snapshot.stripePaymentIntentId,
      stripeAccountId: snapshot.stripeAccountId,
      status: snapshot.status,
      expiresAt: snapshot.expiresAt,
      reservationPhase: snapshot.reservationPhase,
      paymentStartedAt: snapshot.paymentStartedAt,
      reused,
      expired: snapshot.expiresAt <= now,
      replacementRequired,
    };
  }

  private buildCheckoutRequestFingerprint(
    owner: CheckoutOwner,
    preview: CheckoutPreview,
    params: {
      newsletterSubscribed?: boolean;
      shippingMethod: ShippingMethodCode;
      promoCode?: string;
      shippingAddress?: Record<string, unknown>;
      billingAddress?: Record<string, unknown>;
    },
  ): string {
    const fingerprintInput = {
      ...(owner.userId == null && typeof params.newsletterSubscribed === 'boolean' ? { newsletterSubscribed: params.newsletterSubscribed } : {}),
      owner:
        owner.userId != null
          ? `user:${owner.userId}`
          : `anonymous:${owner.anonymousId}`,
      cartId: preview.cart.id,
      cartUpdatedAt: preview.cart.updatedAt.toISOString(),
      customerEmail: owner.customerEmail || '',
      shippingMethod: preview.shippingMethod.code,
      promoCode:
        preview.appliedPromo?.valid && preview.appliedPromo.code
          ? preview.appliedPromo.code
          : this.normalizePromoCode(params.promoCode),
      shippingAddress: this.canonicalizeJsonValue(params.shippingAddress),
      billingAddress: this.canonicalizeJsonValue(params.billingAddress),
    };
    return createHash('sha256')
      .update(JSON.stringify(fingerprintInput))
      .digest('hex');
  }

  private async resolveCheckoutOwner(
    owner: CheckoutOwner,
    client: Pick<Prisma.TransactionClient, 'user'> = this.prisma,
  ): Promise<ResolvedCheckoutOwner> {
    if (owner.userId != null && !owner.customerEmail) {
      const user = await client.user.findUnique({
        where: { id: owner.userId },
        select: { email: true },
      });
      if (!user?.email) {
        throw new ForbiddenException('CHECKOUT_OWNER_NOT_FOUND');
      }
      return { userId: owner.userId, customerEmail: user.email.trim().toLowerCase() };
    }
    return {
      ...owner,
      customerEmail: owner.customerEmail?.trim().toLowerCase(),
    } as ResolvedCheckoutOwner;
  }

  private assertCheckoutOwner(owner: CheckoutOwner, presenceOnly = false): void {
    const hasUser = Number.isSafeInteger(owner.userId) && Number(owner.userId) > 0;
    const hasAnonymous =
      typeof owner.anonymousId === 'string' && owner.anonymousId.length >= 16;
    const hasEmail =
      typeof owner.customerEmail === 'string' &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(owner.customerEmail.trim());
    if (hasUser === hasAnonymous || (!presenceOnly && !hasEmail)) {
      throw new ForbiddenException('INVALID_CHECKOUT_OWNER');
    }
  }

  private toCartContext(owner: CheckoutOwner): {
    userId?: number;
    anonymousId?: string;
  } {
    return owner.userId != null
      ? { userId: owner.userId }
      : { anonymousId: owner.anonymousId };
  }

  private cartBelongsToOwner(
    cart: { userId: number | null; anonymousId: string | null },
    owner: CheckoutOwner,
  ): boolean {
    return owner.userId != null
      ? cart.userId === owner.userId && cart.anonymousId == null
      : cart.userId === null && cart.anonymousId === owner.anonymousId;
  }

  private snapshotOwnerWhere(
    owner: CheckoutOwner,
  ): Prisma.CheckoutSnapshotWhereInput {
    return owner.userId != null
      ? { userId: owner.userId }
      : { userId: null, anonymousId: owner.anonymousId };
  }

  private canonicalizeJsonValue(value: unknown): unknown {
    if (value === null || value === undefined) return null;
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      return value;
    }
    if (Array.isArray(value)) {
      return value.map((entry) => this.canonicalizeJsonValue(entry));
    }
    if (typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value as Record<string, unknown>)
          .sort(([left], [right]) => left.localeCompare(right))
          .map(([key, entry]) => [key, this.canonicalizeJsonValue(entry)]),
      );
    }
    return String(value);
  }

  private isUniqueConstraintError(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }

  private async reserveStockForCheckoutSnapshot(
    tx: Prisma.TransactionClient,
    checkoutSnapshotId: string,
    lineItems: CheckoutLineItem[],
  ): Promise<void> {
    for (const productId of [...new Set(lineItems.map(item => item.productId))].sort((a,b)=>a-b)) {
      await tx.$queryRaw`SELECT id FROM "Product" WHERE id=${productId} FOR UPDATE`;
    }
    const quantities = new Map<number, number>();
    for (const item of lineItems) {
      quantities.set(
        item.variantId,
        (quantities.get(item.variantId) ?? 0) + item.quantity,
      );
    }

    for (const [variantId, quantity] of [...quantities].sort(([a], [b]) => a - b)) {
      if (!Number.isInteger(quantity) || quantity <= 0) {
        throw new BadRequestException('INVALID_CART_ITEM_QUANTITY');
      }

      const line = lineItems.find(item => item.variantId === variantId);
      const locked = await tx.$queryRaw<Array<{ activeLotId: string | null; price: number; offer?: WebOffer }>>`
        SELECT p."activeLotId", COALESCE(v.price,p.price) AS price,
          jsonb_build_object('id',l.id,'archived',l.archived,'webOfferPriceCents',l."webOfferPriceCents",'webOfferPreviousCents',l."webOfferPreviousCents",
            'webOfferStartsAt',l."webOfferStartsAt",'webOfferEndsAt',l."webOfferEndsAt",
            'webOfferDisabledAt',l."webOfferDisabledAt",'webOfferConfirmedAt',l."webOfferConfirmedAt") AS offer
        FROM "ProductVariant" v JOIN "Product" p ON p.id=v."productId"
        LEFT JOIN "InventoryLot" l ON l.id=p."activeLotId"
        WHERE v.id=${variantId} FOR UPDATE OF v`;
      if (locked[0]) locked[0].price = resolveWebPrice({ price: locked[0].price, activeLotId: locked[0].activeLotId, inventoryLots: locked[0].offer ? [locked[0].offer] : [] }).effectivePrice;
      if (locked[0]?.activeLotId && (locked[0].activeLotId !== line?.lotId || locked[0].price !== Number(line?.unitPrice.mul(100)))) throw new ConflictException({code:'PRODUCT_EDITION_CHANGED',message:'La tirada ha cambiado. Revisa la cesta antes de pagar.'});
      const updated = await tx.productVariant.updateMany({
        where: {
          id: variantId,
          isActive: true,
          product: { is: { isActive: true } },
          stockQty: { gte: quantity },
        },
        data: { stockQty: { decrement: quantity } },
      });
      if (updated.count !== 1) {
        const item = lineItems.find(line => line.variantId === variantId);
        throw new ConflictException({ code: 'INSUFFICIENT_STOCK_AT_CHECKOUT', message: 'No queda stock suficiente para reservar todos los artículos.', items: [{ variantId, productId: item?.productId, title: item?.title, requested: quantity }] });
      }

      await allocateLots(tx, variantId, quantity, 'checkout:' + checkoutSnapshotId, 'RESERVED');
      await tx.checkoutStockReservation.create({
        data: {
          checkoutSnapshotId,
          variantId,
          quantity,
          status: 'RESERVED',
        },
      });
      await tx.stockMovement.create({
        data: {
          variantId,
          delta: -quantity,
          reason: 'checkout_reservation',
          checkoutSnapshotId,
        },
      });
    }
  }

  private async consumeStockReservationsForCheckoutSnapshot(
    tx: Prisma.TransactionClient,
    orderId: number,
    snapshot: CheckoutSnapshotWithItems,
  ): Promise<boolean> {
    const reservations = await tx.checkoutStockReservation.findMany({
      where: { checkoutSnapshotId: snapshot.id },
      select: { id: true, variantId: true, quantity: true, status: true },
    });
    const expected = new Map<number, number>();
    for (const item of snapshot.items) {
      expected.set(
        item.variantId,
        (expected.get(item.variantId) ?? 0) + item.quantity,
      );
    }
    if (
      reservations.length !== expected.size ||
      reservations.some(
        (reservation) =>
          expected.get(reservation.variantId) !== reservation.quantity,
      )
    ) {
      throw new ConflictException('CHECKOUT_STOCK_RESERVATION_MISSING');
    }

    const statuses = new Set(
      reservations.map((reservation) => reservation.status),
    );
    if (statuses.size === 1 && statuses.has('CONSUMED')) {
      return false;
    }
    if (statuses.size !== 1 || !statuses.has('RESERVED')) {
      throw new ConflictException('CHECKOUT_STOCK_RESERVATION_UNAVAILABLE');
    }

    for (const reservation of reservations) {
      const claimed = await tx.checkoutStockReservation.updateMany({
        where: { id: reservation.id, status: 'RESERVED' },
        data: { status: 'CONSUMED', consumedAt: new Date() },
      });
      if (claimed.count !== 1) {
        throw new ConflictException('CHECKOUT_STOCK_RESERVATION_UNAVAILABLE');
      }
    }

    const movements = await tx.stockMovement.updateMany({
      where: {
        checkoutSnapshotId: snapshot.id,
        orderId: null,
        reason: 'checkout_reservation',
      },
      data: { orderId, reason: 'order' },
    });
    if (movements.count !== reservations.length) {
      throw new ConflictException('CHECKOUT_STOCK_RESERVATION_MISSING');
    }
    await consumeLots(tx, snapshot.id, orderId);
    return true;
  }

  private async releaseStockReservationsForCheckoutSnapshot(
    tx: Prisma.TransactionClient,
    snapshot: CheckoutSnapshotWithItems,
  ): Promise<void> {
    const reservations = await tx.checkoutStockReservation.findMany({
      where: { checkoutSnapshotId: snapshot.id, status: 'RESERVED' },
      select: { id: true, variantId: true, quantity: true },
    });

    for (const reservation of reservations) {
      const claimed = await tx.checkoutStockReservation.updateMany({
        where: { id: reservation.id, status: 'RESERVED' },
        data: { status: 'RELEASED', releasedAt: new Date() },
      });
      if (claimed.count !== 1) continue;

      await tx.productVariant.update({
        where: { id: reservation.variantId },
        data: { stockQty: { increment: reservation.quantity } },
      });
      await returnLots(tx, reservation.variantId, reservation.quantity, 'checkout:' + snapshot.id, true);
      await tx.stockMovement.create({
        data: {
          variantId: reservation.variantId,
          delta: reservation.quantity,
          reason: 'checkout_reservation_release',
          checkoutSnapshotId: snapshot.id,
        },
      });
    }
  }

  /**
   * A full refund returns stock that was already consumed by a paid order.
   * This is intentionally distinct from releasing an uncharged reservation:
   * CONSUMED -> RETURNED is claimed per row so Stripe retries and an admin
   * refund/webhook race cannot increment inventory twice.
   */
  private async returnConsumedStockReservationsForRefund(
    tx: Prisma.TransactionClient,
    orderId: number,
    snapshot: CheckoutSnapshotWithItems,
  ): Promise<boolean> {
    // Claim the complete return before touching individual reservation rows.
    // This also gates Historial.registerReturn, whose aggregate update is not
    // itself idempotent when an admin action races a Stripe webhook.
    const claimedSnapshot = await tx.checkoutSnapshot.updateMany({
      where: { id: snapshot.id, stockReturnedAt: null },
      data: { stockReturnedAt: new Date() },
    });
    if (claimedSnapshot.count !== 1) return false;

    const reservations = await tx.checkoutStockReservation.findMany({
      where: { checkoutSnapshotId: snapshot.id, status: 'CONSUMED' },
      select: { id: true, variantId: true, quantity: true },
    });

    let returnedAny = false;
    for (const reservation of reservations) {
      const claimed = await tx.checkoutStockReservation.updateMany({
        where: { id: reservation.id, status: 'CONSUMED' },
        data: { status: 'RETURNED', returnedAt: new Date() },
      });
      if (claimed.count !== 1) continue;

      await tx.productVariant.update({
        where: { id: reservation.variantId },
        data: { stockQty: { increment: reservation.quantity } },
      });
      await returnLots(tx, reservation.variantId, reservation.quantity, 'order:' + orderId);
      await tx.stockMovement.create({
        data: {
          variantId: reservation.variantId,
          delta: reservation.quantity,
          reason: 'refund',
          orderId,
          checkoutSnapshotId: snapshot.id,
        },
      });
      returnedAny = true;
    }

    return returnedAny;
  }

  private isCompletedOrderStatus(status: OrderStatus): boolean {
    const completedStatuses: OrderStatus[] = [
      OrderStatus.PAID,
      OrderStatus.PROCESSING,
      OrderStatus.SHIPPED,
      OrderStatus.DELIVERED,
    ];
    return completedStatuses.includes(status);
  }

  private buildCheckoutSummary(
    computation: CheckoutComputation,
  ): CheckoutSummaryResponse {
    // [STRIPE]
    return {
      currency: computation.currency,
      subtotal: this.formatMoney(computation.subtotal),
      taxRate: this.formatRate(computation.taxRate),
      taxAmount: this.formatMoney(computation.taxAmount),
      shippingCost: this.formatMoney(computation.shippingCost),
      discount: this.formatMoney(computation.discount.mul(-1)),
      total: this.formatMoney(computation.total),
    };
  }

  private buildPublicLineItems(
    lineItems: CheckoutLineItem[],
  ): CheckoutLineItemResponse[] {
    // [STRIPE]
    return lineItems.map((item) => ({
      productId: item.productId,
      title: item.title,
      quantity: item.quantity,
      unitPrice: this.formatMoney(item.unitPrice),
      lineTotal: this.formatMoney(item.lineTotal),
    }));
  }

  calculateCartTotals(
    cart: CartSnapshot | null,
    shippingMethod: ShippingMethodOption | null,
    discountCents = 0,
  ): CheckoutTotals {
    const subtotalCents = this.computeItemsTotalCents(cart);
    const safeDiscount = Math.max(0, Math.min(discountCents, subtotalCents));
    const netItemsCents = Math.max(0, subtotalCents - safeDiscount);
    let shippingCents = 0;

    if (shippingMethod) {
      const anyMethod = shippingMethod as any;
      const rawPrice =
        typeof anyMethod.price === 'number' ? anyMethod.price : 0;
      const baseShipping =
        (typeof anyMethod.priceCents === 'number' && anyMethod.priceCents) ??
        rawPrice ??
        0;
      const candidateAmount =
        (typeof anyMethod.amountCents === 'number' && anyMethod.amountCents) ??
        baseShipping;

      if (
        anyMethod.code === ShippingMethodCode.STANDARD &&
        netItemsCents >= FREE_SHIPPING_THRESHOLD_CENTS
      ) {
        shippingCents = 0;
      } else {
        shippingCents = candidateAmount;
      }
    }

    const totalCents = Math.max(0, netItemsCents + shippingCents);

    return {
      subtotalCents,
      shippingCents,
      discountCents: safeDiscount,
      totalCents,
    };
  }

  private normalizePromoCode(code?: string | null): string | null {
    if (!code || typeof code !== 'string') return null;
    const normalized = code.replace(/\s+/g, '').toUpperCase();
    return normalized || null;
  }

  private async computePromoApplication(
    _cart: CartSnapshot,
    _shippingMethod: ShippingMethodOption,
    promoCode: string,
    baseTotals: CheckoutTotals,
    options: {
      userId?: number;
      customerEmail?: string;
      client?: PrismaClientOrTx;
    } = {},
  ): Promise<PromoApplication> {
    const client = options.client ?? this.prisma;
    const code = this.normalizePromoCode(promoCode);
    const itemsTotalCents = baseTotals.subtotalCents;
    const shippingCents = baseTotals.shippingCents;
    const totalBeforeCents = Math.max(0, itemsTotalCents + shippingCents);
    if ((await blackFridayDiscountPolicy(client)).blocked) return {
      valid: false, code: code || undefined, discountCents: 0, totalBeforeCents, totalAfterCents: totalBeforeCents,
      message: BLACK_FRIDAY_PROMO_MESSAGE,
    };

    if (!code) {
      return {
        valid: false,
        discountCents: 0,
        totalBeforeCents,
        totalAfterCents: totalBeforeCents,
        message: 'Este código de descuento no existe',
      };
    }

    const promo = await client.promoCode.findFirst({
      where: { code },
      select: {
        id: true,
        code: true,
        type: true,
        value: true,
        minCartValue: true,
        startsAt: true,
        expiresAt: true,
        isActive: true,
        deletedAt: true,
        singleUsePerUser: true,
        ownerUserId: true,
        ownerEmail: true,
        firstOrderOnly: true,
        usageLimit: true,
        usageCount: true,
      },
    });

    const invalidResponse = (message: string): PromoApplication => ({
      valid: false,
      code,
      discountCents: 0,
      totalBeforeCents,
      totalAfterCents: totalBeforeCents,
      message,
    });

    if (!promo) {
      return invalidResponse('Este código de descuento no existe');
    }

    const validation = await this.validatePromoAvailability(promo, {
      userId: options.userId,
      customerEmail: options.customerEmail,
      client,
    });

    if (!validation.valid) {
      return invalidResponse(validation.message ?? 'Este código no es válido');
    }

    const minValue = promo.minCartValue ?? null;
    if (minValue && itemsTotalCents < minValue) {
      const minLabel = this.formatMoney(this.centsToDecimal(minValue));
      return invalidResponse(`Compra mínima: ${minLabel}`);
    }

    const baseAmountCents = itemsTotalCents;
    let discountCents = 0;

    if (promo.type === PromoCodeType.PERCENT) {
      discountCents = Math.floor((baseAmountCents * promo.value) / 100);
    } else {
      discountCents = promo.value;
    }

    discountCents = Math.max(0, Math.min(discountCents, baseAmountCents));
    const totalsAfterPromo = this.calculateCartTotals(
      _cart,
      _shippingMethod,
      discountCents,
    );
    const netItemsCents = Math.max(
      0,
      totalsAfterPromo.subtotalCents - totalsAfterPromo.discountCents,
    );
    const totalAfterCents = Math.max(0, totalsAfterPromo.totalCents);

    const discountLineLabel =
      promo.type === PromoCodeType.PERCENT
        ? `-${promo.value}% (${this.formatMoney(this.centsToDecimal(discountCents))})`
        : `-${this.formatMoney(this.centsToDecimal(discountCents))}`;

    return {
      valid: true,
      code,
      promoId: promo.id,
      discountCents,
      totalBeforeCents,
      totalAfterCents,
      discountLineLabel,
      message: 'Código aplicado',
    };
  }

  private async validatePromoAvailability(
    promo: {
      deletedAt?: Date | null;
      id: number;
      code?: string;
      startsAt: Date | null;
      expiresAt: Date | null;
      isActive: boolean;
      singleUsePerUser: boolean;
      ownerUserId?: number | null;
      ownerEmail?: string | null;
      firstOrderOnly?: boolean;
      usageLimit: number | null;
      usageCount: number;
    },
    options: {
      userId?: number;
      customerEmail?: string;
      client?: PrismaClientOrTx;
      excludeOrderId?: number;
    } = {},
  ): Promise<{ valid: boolean; message?: string }> {
    const now = new Date();

    if (promo.deletedAt) return { valid: false, message: 'Código no disponible' };

    if (promo.firstOrderOnly) {
      const client = options.client ?? this.prisma;
      const user = options.userId != null
        ? await client.user.findUnique({ where: { id: options.userId }, select: { id: true, email: true, firstOrderDiscountUsed: true } })
        : null;
      const email = normalizeEmail(user?.email || options.customerEmail);
      if (!email || email !== normalizeEmail(promo.ownerEmail)) {
        return { valid: false, message: 'Utiliza el correo que recibió este código de bienvenida.' };
      }
      const userId = user?.id ?? await this.resolvePromoRedemptionUserId(client, { customerEmail: email });
      const owner = user ?? (userId ? await client.user.findUnique({ where: { id: userId }, select: { firstOrderDiscountUsed: true } }) : null);
      const legacy = promo.code ? await client.discountCode.findUnique({ where: { code: promo.code }, select: { used: true, usedAt: true } }) : null;
      if (owner?.firstOrderDiscountUsed || legacy?.used || legacy?.usedAt) return { valid: false, message: PROMO_ALREADY_REDEEMED_MESSAGE };
      const benefit = await client.accountWelcomeBenefit.findUnique({ where: { promoCodeId: promo.id }, include: { welcomeJob: true } });
      if (benefit) {
        if (benefit.userId !== userId || benefit.email !== email || !benefit.sentAt || !benefit.smtpMessageId ||
            benefit.welcomeJob.kind !== 'WELCOME' || benefit.welcomeJob.userId !== benefit.userId || benefit.welcomeJob.email !== email ||
            benefit.welcomeJob.status !== 'SENT' || benefit.welcomeJob.sentAt?.getTime() !== benefit.sentAt.getTime()) {
          return { valid: false, message: 'El código estará disponible cuando se registre el envío de tu bienvenida.' };
        }
        if (options.excludeOrderId === benefit.originOrderId || (benefit.firstOnlineOrderId && benefit.firstOnlineOrderId !== options.excludeOrderId)) {
          return { valid: false, message: 'El descuento de bienvenida es solo para el primer pedido online posterior a su envío.' };
        }
      }
      {
        const previous = await client.order.findFirst({ where: {
          OR: [{ customerEmail: { equals: email, mode: 'insensitive' } }, ...(userId ? [{ userId }] : [])],
          status: { notIn: [OrderStatus.PENDING, OrderStatus.CANCELLED] },
          source: 'ONLINE',
          ...(benefit ? {
            AND: [
              { id: { notIn: [benefit.originOrderId, options.excludeOrderId].filter((id): id is number => id != null) } },
              { OR: [{ paidAt: { gte: benefit.sentAt! } }, { paidAt: null }] },
            ],
          } : options.excludeOrderId ? { id: { not: options.excludeOrderId } } : {}),
        }, select: { id: true } });
        if (previous) return { valid: false, message: 'El descuento de bienvenida es solo para el primer pedido online.' };
      }
    }

    if (promo.ownerUserId != null) {
      // An email typed into guest checkout is not proof of account ownership.
      if (options.userId !== promo.ownerUserId) {
        return { valid: false, message: 'Este código es personal. Inicia sesión con la cuenta que lo recibió.' };
      }
      const user = await (options.client ?? this.prisma).user.findUnique({
        where: { id: options.userId }, select: { email: true },
      });
      if (!user || normalizeEmail(user.email) !== normalizeEmail(promo.ownerEmail)) {
        return { valid: false, message: 'Este código no corresponde a tu cuenta.' };
      }
    }

    if (!promo.isActive) {
      return { valid: false, message: 'Código caducado' };
    }

    if (promo.startsAt && promo.startsAt > now) {
      return { valid: false, message: 'Aún no disponible' };
    }

    if (promo.expiresAt && promo.expiresAt < now) {
      return { valid: false, message: 'Código caducado' };
    }

    if (promo.usageLimit != null && promo.usageCount >= promo.usageLimit) {
      return { valid: false, message: 'Límite de usos alcanzado' };
    }

    if (promo.singleUsePerUser) {
      const client = options.client ?? this.prisma;
      const guestEmail = normalizeEmail(options.customerEmail);
      if (options.userId == null && !guestEmail) {
        return {
          valid: false,
          message: 'Introduce tu correo electrónico para utilizar este código.',
        };
      }
      const userId = await this.resolvePromoRedemptionUserId(client, options);
      const alreadyRedeemed = userId
        ? await client.promoCodeRedemption.findFirst({
            where: { promoCodeId: promo.id, userId },
            select: { id: true },
          })
        : null;

      if (alreadyRedeemed) {
        return {
          valid: false,
          message: PROMO_ALREADY_REDEEMED_MESSAGE,
        };
      }
    }

    return { valid: true };
  }

  private async resolvePromoRedemptionUserId(
    client: PrismaClientOrTx,
    identity: { userId?: number; customerEmail?: string },
  ): Promise<number | null> {
    if (identity.userId != null) return identity.userId;

    const email = normalizeEmail(identity.customerEmail);
    if (!email) return null;

    const user = await client.user.findFirst({
      where: { email: { equals: email, mode: 'insensitive' } },
      select: { id: true },
    });
    return user?.id ?? null;
  }

  private pickShippingMethod(
    methods: CheckoutShippingMethod[],
    requested?: ShippingMethodCode,
  ): CheckoutShippingMethod | null {
    if (!methods.length) {
      return null;
    }

    if (requested) {
      const desired = methods.find((method) => method.code === requested);
      if (desired) {
        return desired;
      }
    }

    return methods.reduce((cheapest, current) =>
      current.amountCents < cheapest.amountCents ? current : cheapest,
    );
  }

  private async reservedStockForCart(cart: CartSnapshot | null, client: Pick<Prisma.TransactionClient, 'checkoutStockReservation'> = this.prisma): Promise<Map<number, number>> {
    const reserved = new Map<number, number>();
    if (!cart?.id || !cart.items.some(item => item.variant && item.qty > item.variant.stockQty)) return reserved;
    if (cart.userId == null && !cart.anonymousId) return reserved;
    // Available inventory already excludes reservations. Only this cart's
    // still-reserved units may be credited during preview/retry; another
    // shopper's stock and consumed/released reservations never qualify.
    const rows = await client.checkoutStockReservation.findMany({
      where: {
        status: 'RESERVED',
        checkoutSnapshot: {
          cartId: cart.id,
          ...(cart.userId != null
            ? { userId: cart.userId }
            : { userId: null, anonymousId: cart.anonymousId }),
          OR: [{ orderId: null }, { status: 'BANK_TRANSFER_PENDING' }],
          status: { in: ACTIVE_CHECKOUT_SNAPSHOT_STATUSES },
        },
      },
      select: { variantId: true, quantity: true },
    });
    for (const row of rows) reserved.set(row.variantId, (reserved.get(row.variantId) ?? 0) + row.quantity);
    return reserved;
  }

  private assertCartEligibleForCheckout(cart: CartSnapshot | null, reserved = new Map<number, number>()): void {
    if (!cart?.items?.length) return;

    const changedEditions = cart.items.filter(item => item.variant?.product?.activeLotId && (item.lotAtAdd !== item.variant.product.activeLotId || item.priceAtAdd !== resolveWebPrice(item.variant.product, item.variant).effectivePrice) && !reserved.has(item.variantId));
    if (changedEditions.length) throw new ConflictException({ code:'PRODUCT_EDITION_CHANGED', message:'Ha cambiado la tirada o el precio de un producto. Revisa la cesta y confirma la ficha actual antes de pagar.' });

    const currencies = new Set(cart.items.map(item => (item.variant?.product?.currency ?? DEFAULT_CURRENCY).trim().toUpperCase()));
    if (currencies.size > 1) throw new BadRequestException('MIXED_CART_CURRENCIES');

    const unavailable = cart.items.filter(item => item.variant && item.qty > item.variant.stockQty + (reserved.get(item.variantId) ?? 0));
    if (unavailable.length) throw new ConflictException({ code: 'INSUFFICIENT_STOCK_AT_CHECKOUT',
      message: 'No queda stock suficiente para reservar todos los artículos.',
      items: unavailable.map(item => ({ productId: item.variant.productId, variantId: item.variantId,
        title: `${item.variant.product.name} (${variantSizeLabel(item.variant.size)})`, requested: item.qty,
        available: item.variant.stockQty + (reserved.get(item.variantId) ?? 0) })),
    });

    for (const item of cart.items) {
      const variant = item.variant;
      const product = variant?.product;
      if (!variant || !product) {
        throw new BadRequestException('INVALID_CART_ITEM_VARIANT');
      }
      if (!variant.isActive || !product.isActive) {
        throw new BadRequestException('INACTIVE_PRODUCT_OR_VARIANT');
      }
      if (!Number.isInteger(item.qty) || item.qty <= 0) {
        throw new BadRequestException('INVALID_CART_ITEM_QUANTITY');
      }
      if (item.qty > variant.stockQty + (reserved.get(item.variantId) ?? 0)) {
        throw new BadRequestException('INSUFFICIENT_STOCK_AT_CHECKOUT');
      }
      this.getCheckoutUnitPriceCents(item);
    }
  }

  private getCheckoutUnitPriceCents(
    item: CartSnapshot['items'][number],
  ): number {
    const variant = item.variant;
    const product = variant?.product;
    if (!variant || !product) {
      throw new BadRequestException('INVALID_CART_ITEM_VARIANT');
    }

    const price = resolveWebPrice(product, variant).effectivePrice;
    if (!Number.isInteger(price) || price < 0) {
      throw new BadRequestException('VARIANT_PRICE_NOT_SET');
    }
    return price;
  }

  private computeItemsTotalCents(cart: CartSnapshot | null): number {
    if (!cart || !Array.isArray(cart.items) || !cart.items.length) {
      return 0;
    }

    return cart.items.reduce(
      (acc, item) => acc + this.getCheckoutUnitPriceCents(item) * item.qty,
      0,
    );
  }

  private computeOrderItemsQuantity(items: OrderWithItems['items']): number {
    if (!Array.isArray(items) || !items.length) return 0;
    return items.reduce((total, item) => total + Math.max(0, item.quantity), 0);
  }

  private buildCheckoutComputation(
    cart: CartSnapshot | null,
    options: {
      shippingCostCents: number;
      itemsTotalCents: number;
      discountCents?: number;
    },
  ): CheckoutComputation {
    const taxRate = this.rateFromNumber(this.taxConfig.getDefaultVat());
    const shippingCost = this.centsToDecimal(options.shippingCostCents);
    const discountCents = Math.max(0, options.discountCents ?? 0);
    const discount = this.centsToDecimal(discountCents);
    const currency =
      cart?.items[0]?.variant?.product?.currency ?? DEFAULT_CURRENCY;

    if (!cart || !cart.items.length) {
      return {
        currency,
        taxRate,
        subtotal: this.moneyFromNumber(0),
        taxAmount: this.moneyFromNumber(0),
        shippingCost,
        shippingCostCents: options.shippingCostCents,
        discount,
        discountCents,
        total: shippingCost,
        lineItems: [],
        itemsTotalCents: 0,
      };
    }

    const lineItems: CheckoutLineItem[] = cart.items.map((item) =>
      this.buildLineItem(item),
    );
    const discountedItemsCents = Math.max(
      0,
      options.itemsTotalCents - discountCents,
    );
    const discountedSubtotal = this.centsToDecimal(discountedItemsCents);
    const subtotal = this.centsToDecimal(options.itemsTotalCents);

    const taxAmount = (() => {
      if (discountedItemsCents <= 0) {
        return this.moneyFromNumber(0);
      }

      const taxBase = this.roundMoney(
        discountedSubtotal.dividedBy(taxRate.add(1)),
      );
      return this.roundMoney(discountedSubtotal.minus(taxBase));
    })();
    const rawTotal = discountedSubtotal.add(shippingCost);
    const total = rawTotal.isNegative()
      ? this.moneyFromNumber(0)
      : this.roundMoney(rawTotal);

    return {
      currency,
      taxRate,
      subtotal,
      taxAmount,
      shippingCost,
      shippingCostCents: options.shippingCostCents,
      discount,
      discountCents,
      total,
      lineItems,
      itemsTotalCents: discountedItemsCents,
    };
  }

  private buildLineItem(item: CartSnapshot['items'][number]): CheckoutLineItem {
    if (!item.variant || !item.variant.product) {
      throw new BadRequestException('INVALID_CART_ITEM_VARIANT');
    }

    const unitPrice = this.centsToDecimal(this.getCheckoutUnitPriceCents(item));
    const lineTotal = this.roundMoney(unitPrice.mul(item.qty));
    const sizeLabel = item.variant.size
      ? ` (${variantSizeLabel(item.variant.size)})`
      : '';
    const title = `${item.variant.product.name}${sizeLabel}`;

    return {
      lotId: item.variant.product.activeLotId,
      productId: item.variant.productId,
      variantId: item.variantId,
      title,
      quantity: item.qty,
      unitPrice,
      lineTotal,
    };
  }

  private resolveOrderBy(
    sort: PaginationDto['sort'],
    order: PaginationDto['order'],
  ): Prisma.OrderOrderByWithRelationInput {
    const direction = order ?? 'desc';

    switch (sort) {
      case 'total':
        return { total: direction };
      case 'status':
        return { status: direction };
      case 'createdAt':
      default:
        return { createdAt: direction };
    }
  }

  private centsToDecimal(cents: number): Prisma.Decimal {
    return this.roundMoney(new Decimal(cents).dividedBy(100));
  }

  private decimalToCents(value: Prisma.Decimal): number {
    return Number(value.mul(100).toFixed(0));
  }

  private toInputJsonValue(
    value: Prisma.JsonValue | Record<string, unknown> | null | undefined,
  ): Prisma.InputJsonValue | typeof Prisma.JsonNull {
    if (value === null || value === undefined) {
      return Prisma.JsonNull;
    }
    if (typeof value === 'object' && !Array.isArray(value)) {
      return normalizeAddressCountryForRead(
        value as Record<string, unknown>,
      ) as Prisma.InputJsonValue;
    }
    return value as Prisma.InputJsonValue;
  }

  private normalizeApplicationAddress(
    address: Record<string, unknown> | undefined,
  ): Record<string, unknown> | undefined {
    if (!address) return undefined;
    if (address.country === undefined || address.country === null) {
      return { ...address };
    }

    const country = normalizeCountry(address.country);
    if (!country) {
      throw new BadRequestException(UNSUPPORTED_COUNTRY_MESSAGE);
    }
    return { ...address, country };
  }

  private normalizeName(value: unknown): string | undefined {
    if (typeof value !== 'string') return undefined;
    const trimmed = value.trim();
    return trimmed || undefined;
  }

  private extractNames(
    input: unknown,
  ): { firstName?: string; lastName?: string } | null {
    if (!input || typeof input !== 'object') return null;
    const record = input as Record<string, unknown>;
    const primaryFirst =
      this.normalizeName(record.firstName) ||
      this.normalizeName(record.firstname) ||
      this.normalizeName(record.first_name);
    const primaryLast =
      this.normalizeName(record.lastName) ||
      this.normalizeName(record.lastname) ||
      this.normalizeName(record.last_name);

    let firstName = primaryFirst;
    let lastName = primaryLast;

    if (!firstName && !lastName && typeof record.name === 'string') {
      const parts = record.name.trim().split(/\s+/);
      if (parts.length > 0) {
        firstName = parts.shift();
        lastName = parts.join(' ') || undefined;
      }
    }

    if (!firstName && !lastName) {
      return null;
    }

    return {
      firstName: firstName || undefined,
      lastName: lastName || undefined,
    };
  }

  private async fillMissingUserNames(
    tx: Prisma.TransactionClient,
    userId: number,
    primary?: { firstName?: string; lastName?: string } | null,
    fallback?: { firstName?: string; lastName?: string } | null,
  ) {
    const user = await tx.user.findUnique({
      where: { id: userId },
      select: { firstName: true, lastName: true },
    });

    if (!user) return;

    const needsFirst = !user.firstName || !user.firstName.trim();
    const needsLast = !user.lastName || !user.lastName.trim();

    if (!needsFirst && !needsLast) {
      return;
    }

    const firstName = primary?.firstName ?? fallback?.firstName;
    const lastName = primary?.lastName ?? fallback?.lastName;
    // Postal names remain on the order/address. Do not silently truncate them
    // into new account fields, or repopulate fields above the account limits.
    if ((firstName?.length ?? 0) > ACCOUNT_FIRST_NAME_MAX ||
      (lastName?.length ?? 0) > ACCOUNT_LAST_NAME_MAX) return;

    const data: Prisma.UserUpdateInput = {};

    if (needsFirst && firstName) data.firstName = firstName;
    if (needsLast && lastName) data.lastName = lastName;

    if (Object.keys(data).length === 0) {
      return;
    }

    await tx.user.update({
      where: { id: userId },
      data,
    });
  }

  private moneyFromNumber(amount: number): Prisma.Decimal {
    return new Decimal(amount.toFixed(2));
  }

  private rateFromNumber(rate: number): Prisma.Decimal {
    return new Decimal(rate.toFixed(4));
  }

  private roundMoney(value: Prisma.Decimal): Prisma.Decimal {
    return new Decimal(value.toFixed(2));
  }

  private formatMoney(value: Prisma.Decimal | number, digits = 2): string {
    if (typeof value === 'number') {
      return (value / 100).toFixed(digits);
    }

    return value.toFixed(digits);
  }

  private formatRate(value: Prisma.Decimal): string {
    return value.toFixed(4);
  }

  async markOrderAsRefunded(providerRef: string): Promise<void> {
    await this.applyStripePaymentLifecycle(providerRef, OrderStatus.REFUNDED);
  }
  private async handlePromoUsageOnPaid(
    tx: Prisma.TransactionClient,
    order: OrderWithItems,
    previousStatus?: OrderStatus | null,
  ) {
    if (
      !order ||
      order.status !== OrderStatus.PAID ||
      previousStatus === OrderStatus.PAID
    ) {
      return;
    }

    if (!order.promoCodeId) {
      return;
    }

    const promo = await tx.promoCode.findUnique({
      where: { id: order.promoCodeId },
      select: {
        id: true,
        code: true,
        startsAt: true,
        expiresAt: true,
        isActive: true,
        deletedAt: true,
        singleUsePerUser: true,
        ownerUserId: true,
        ownerEmail: true,
        firstOrderOnly: true,
        usageLimit: true,
        usageCount: true,
      },
    });

    if (!promo) {
      return;
    }

    if (promo.firstOrderOnly) {
      await lockWelcomeBenefit(tx, order.customerEmail);
      const benefit = await tx.accountWelcomeBenefit.findUnique({ where: { promoCodeId: promo.id } });
      if (benefit && (!benefit.sentAt || !order.paidAt || order.paidAt < benefit.sentAt || order.id === benefit.originOrderId)) throw new BadRequestException('WELCOME_PAYMENT_BEFORE_SEND');
    }
    // A verified payment can win Stripe cancellation. Preserve its authorized
    // discount and usage even when deletion occurred before webhook delivery.
    const validation = promo.deletedAt ? { valid: true } : await this.validatePromoAvailability(promo, {
      userId: order.userId ?? undefined,
      client: tx,
      excludeOrderId: order.id,
      customerEmail: order.customerEmail,
    });

    if (!validation.valid) {
      throw new BadRequestException(
        validation.message ?? 'PROMO_NOT_AVAILABLE',
      );
    }

    const usageLimitCondition =
      promo.usageLimit != null ? { usageCount: { lt: promo.usageLimit } } : {};

    const incremented = await tx.promoCode.updateMany({
      where: { id: promo.id, ...usageLimitCondition },
      data: { usageCount: { increment: 1 } },
    });

    if (incremented.count === 0) {
      throw new BadRequestException('Límite de usos alcanzado');
    }

    if (promo.firstOrderOnly && order.userId != null) {
      await tx.user.update({ where: { id: order.userId }, data: { firstOrderDiscountUsed: true } });
      await tx.discountCode.updateMany({ where: { code: promo.code, type: 'FIRST_ORDER' }, data: { used: true, usedAt: new Date() } });
    }

    if (order.userId != null) {
      if (promo.singleUsePerUser) {
        try {
          await tx.promoCodeRedemption.create({
            data: {
              promoCodeId: promo.id,
              userId: order.userId,
              orderId: order.id,
            },
          });
        } catch (error) {
          if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2002'
          ) {
            throw new BadRequestException(
              PROMO_ALREADY_REDEEMED_MESSAGE,
            );
          }
          throw error;
        }
      } else {
        await tx.promoCodeRedemption.upsert({
          where: {
            promoCodeId_userId: {
              promoCodeId: promo.id,
              userId: order.userId,
            },
          },
          create: {
            promoCodeId: promo.id,
            userId: order.userId,
            orderId: order.id,
          },
          update: {},
        });
      }
    }

    if (!order.promoCodeCode) {
      await tx.order.update({
        where: { id: order.id },
        data: { promoCodeCode: promo.code },
      });
    }
  }

  private serializeOrder(order: OrderWithItems): Record<string, unknown> {
    return {
      id: order.id,
      userId: order.userId,
      status: order.status,
      subtotal: this.formatMoney(order.subtotal),
      taxRate: this.formatRate(order.taxRate),
      taxAmount: this.formatMoney(order.taxAmount),
      shippingCost: this.formatMoney(order.shippingCost),
      discount: this.formatMoney(this.centsToDecimal(order.discountCents)),
      disputeLostCents: order.disputeLostCents,
      total: this.formatMoney(order.total),
      currency: order.currency,
      provider: order.provider,
      providerRef: order.providerRef,
      source: order.source,
      excludedFromStatistics: order.excludedFromStatistics,
      paymentMethod: order.paymentMethod,
      purchasedAt: order.purchasedAt,
      promoCode: order.promoCodeCode,
      shippingMethodId: order.shippingMethodId,
      shippingMethodCode: order.shippingMethodCode,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      shippingAddr:
        order.shippingAddr && typeof order.shippingAddr === 'object'
          ? normalizeAddressCountryForRead(
              order.shippingAddr as Record<string, unknown>,
            )
          : order.shippingAddr,
      billingAddr:
        order.billingAddr && typeof order.billingAddr === 'object'
          ? normalizeAddressCountryForRead(
              order.billingAddr as Record<string, unknown>,
            )
          : order.billingAddr,
      items: order.items.map((item) => ({
        id: item.id,
        orderId: item.orderId,
        productId: item.productId,
        variantId: item.variantId,
        title: item.title,
        unitPrice: this.formatMoney(item.unitPrice),
        quantity: item.quantity,
        lineTotal: this.formatMoney(item.lineTotal),
      })),
    };
  }
}
