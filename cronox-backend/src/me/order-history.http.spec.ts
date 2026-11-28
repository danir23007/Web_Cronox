import { CanActivate, ExecutionContext, INestApplication, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { MeController } from './me.controller';
import { MeService } from './me.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

// Isolated HTTP fixture: authenticated identities replace only credential
// verification; the real controller, owner scoping and customer projection run.
class FixtureIdentity implements CanActivate {
  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest();
    const id = ({ 'Bearer fixture-seven': 7, 'Bearer fixture-eight': 8 } as Record<string, number>)[req.headers.authorization];
    if (!id) throw new UnauthorizedException();
    req.user = { id }; return true;
  }
}
describe('owner-only account order details over HTTP', () => {
  let app: INestApplication;
  const orders = [7, 8].map(userId => ({ id: userId + 40, userId, createdAt: new Date('2026-11-27'), status: 'PAID', total: 77, currency: 'EUR', subtotal: 77, taxAmount: 13.36,
    items: [{ id: userId, title: 'Histórico (M)', quantity: 1, unitPrice: 77, lineTotal: 77, afterSaleUnits: [], financialSnapshot: { productName: 'Histórico', imageUrl: null, unitCostCents: 999, lotCosts: 'private' } }] }));
  const db = { order: { findMany: jest.fn(async (q: any) => orders.filter(o => o.userId === q.where.userId)),
    findFirst: jest.fn(async (q: any) => orders.find(o => o.id === q.where.id && o.userId === q.where.userId) || null) }, orderTrackingEvent: { findMany: jest.fn(async () => []) } };
  beforeAll(async () => {
    const module = await Test.createTestingModule({ controllers: [MeController], providers: [{ provide: MeService, useValue: new MeService(db as any, {} as any) }] })
      .overrideGuard(JwtAuthGuard).useClass(FixtureIdentity).compile();
    app = module.createNestApplication(); app.setGlobalPrefix('api'); await app.init();
  });
  afterAll(async () => app?.close());
  it('ignores a requested foreign owner and returns only the authenticated account and safe historical fields', async () => {
    for (const id of [7, 8]) {
      const response = await request(app.getHttpServer()).get('/api/me/orders?userId=' + (id === 7 ? 8 : 7)).set('Authorization', id === 7 ? 'Bearer fixture-seven' : 'Bearer fixture-eight').expect(200);
      expect(response.body.map((o: any) => o.id)).toEqual([id + 40]);
      expect(response.body[0].items[0]).toMatchObject({ name: 'Histórico', size: 'M', unitPrice: 77, lineTotal: 77 });
      expect(JSON.stringify(response.body)).not.toMatch(/unitCost|lotCosts|private|customerEmail|providerRef/);
    }
  });
  it('rejects anonymous access and another owner tracking detail', async () => {
    await request(app.getHttpServer()).get('/api/me/orders').expect(401);
    await request(app.getHttpServer()).get('/api/me/orders/48/tracking').set('Authorization', 'Bearer fixture-seven').expect(404);
    expect(db.orderTrackingEvent.findMany).not.toHaveBeenCalled();
  });
});
