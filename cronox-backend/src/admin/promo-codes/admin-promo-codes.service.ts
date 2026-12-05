import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  AdminCreatePromoCodeDto,
  AdminPromoCodeQueryDto,
  AdminUpdatePromoCodeDto,
} from './dto/admin-promo-code.dto';
import { ADMIN_PAGE_SIZES } from '../admin-pagination.constants';
import { welcomeCodeOrigin } from '../../newsletter/welcome-code-origin';
import { CheckoutReservationCleanupService } from '../../payments/checkout-reservation-cleanup.service';

@Injectable()
export class AdminPromoCodesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly checkoutCleanup: CheckoutReservationCleanupService,
  ) {}

  async list(query: AdminPromoCodeQueryDto) {
    const page = query.page ?? 1;
    const limit = Math.min(
      query.limit ?? ADMIN_PAGE_SIZES.PROMO_CODES,
      ADMIN_PAGE_SIZES.PROMO_CODES,
    );
    const skip = (page - 1) * limit;

    // Origin is the persisted welcome-code relation, never a code pattern/value.
    const where: Prisma.PromoCodeWhereInput = { deletedAt: null, NOT: welcomeCodeOrigin };

    if (query.search?.trim()) {
      const term = query.search.trim();
      where.code = { contains: term, mode: 'insensitive' };
    }

    if (query.isActive === 'true') {
      where.isActive = true;
    } else if (query.isActive === 'false') {
      where.isActive = false;
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.promoCode.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.promoCode.count({ where }),
    ]);

    return {
      meta: {
        page,
        limit,
        total,
        pageCount: Math.ceil(total / limit) || 1,
      },
      items,
    };
  }

  async create(dto: AdminCreatePromoCodeDto, adminId?: number) {
    const code = this.normalizeCode(dto.code);
    try {
      const created = await this.prisma.promoCode.create({
        data: {
          code,
          type: dto.type,
          value: dto.value,
          minCartValue: dto.minCartValue ?? null,
          startsAt: dto.startsAt ?? null,
          expiresAt: dto.expiresAt ?? null,
          isActive: dto.isActive ?? true,
          singleUsePerUser: dto.singleUsePerUser ?? false,
          usageLimit: dto.usageLimit ?? null,
          usageCount: 0,
        },
      });

      await this.recordAudit(
        'promo.create',
        { promoCodeId: created.id, code },
        adminId,
      );
      return created;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('El código ya existe');
      }
      throw error;
    }
  }

  async update(id: number, dto: AdminUpdatePromoCodeDto, adminId?: number) {
    const data: Prisma.PromoCodeUpdateInput = {};

    if (dto.code !== undefined) {
      data.code = this.normalizeCode(dto.code);
    }

    if (dto.type !== undefined) data.type = dto.type;
    if (dto.value !== undefined) data.value = dto.value;
    if (dto.minCartValue !== undefined) data.minCartValue = dto.minCartValue;
    if (dto.startsAt !== undefined) data.startsAt = dto.startsAt;
    if (dto.expiresAt !== undefined) data.expiresAt = dto.expiresAt;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.singleUsePerUser !== undefined) {
      data.singleUsePerUser = dto.singleUsePerUser;
    }
    if (dto.usageLimit !== undefined) data.usageLimit = dto.usageLimit;

    try {
      const updated = await this.prisma.promoCode.update({
        where: { id, deletedAt: null },
        data,
      });

      await this.recordAudit(
        'promo.update',
        { promoCodeId: id, payload: JSON.parse(JSON.stringify(dto)) },
        adminId,
      );
      return updated;
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException('El código ya existe');
        }
        if (error.code === 'P2025') {
          throw new NotFoundException('El código no existe o se ha eliminado.');
        }
      }
      throw error;
    }
  }

  async softDelete(id: number, adminId?: number) {
    // Keep the unique code and all historical relations, including old snapshots.
    // Never replay purchase effects or rewrite an order's applied discount.
    const deleted = await this.prisma.$transaction(async tx => {
      const changed = await tx.promoCode.updateMany({
        where: { id, deletedAt: null },
        data: { isActive: false, deletedAt: new Date() },
      });
      const code = await tx.promoCode.findUnique({ where: { id } });
      if (!code) throw new NotFoundException('Código no encontrado.');
      if (changed.count) await tx.auditLog.create({ data: {
        actorId: adminId ?? null, action: 'promo.delete',
        metadata: { promoCodeId: id, code: code.code },
      } });
      return code;
    });
    // The persistent tombstone also feeds the existing worker after a crash or
    // provider failure. Never release inventory before Stripe confirms cancel.
    const pending = await this.prisma.checkoutSnapshot.findMany({ where: {
      OR: [{ promoCodeId: id }, { promoCodeCode: deleted.code }],
      AND: [{ OR: [{ orderId: null }, { status: 'BANK_TRANSFER_PENDING' }] }],
      status: { in: ['RESERVED', 'PAYMENT_INTENT_CREATING', 'PAYMENT_BOUND', 'REPLACEMENT_PENDING', 'MISSING_RECOVERY_PENDING', 'BANK_TRANSFER_PENDING'] },
    }, select: { id: true } });
    for (let offset = 0; offset < pending.length; offset += 8)
      await Promise.all(pending.slice(offset, offset + 8).map(row => this.checkoutCleanup.reconcile(row.id)));
    return { id, deleted: true };
  }

  private normalizeCode(code?: string | null) {
    return (code || '').replace(/\s+/g, '').toUpperCase();
  }

  private async recordAudit(
    action: string,
    metadata: Prisma.InputJsonValue,
    adminId?: number,
  ) {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: adminId ?? null,
          action,
          metadata,
        },
      });
    } catch (error) {
      // eslint-disable-next-line no-console
      console.warn('[AUDIT_LOG] Error registrando auditoría', error);
    }
  }
}
