import { addOrderPayments, addPointPayments, emptyPayments, orderPaymentCategories, paymentCategory } from './payment-breakdown';
import { FinanceEvent, FinanceOrder, financePaymentDate } from './financial-calculations';

const at = new Date('2026-03-29T00:00:00Z');
const order = (patch: Partial<FinanceOrder> = {}): FinanceOrder => ({ id:1,status:'PAID',currency:'EUR',source:'ONLINE',providerRef:'pi_1',paidAt:at,purchasedAt:null,createdAt:at,voidedAt:null,total:'23.99',shippingCost:0,discountCents:101,disputeLostCents:0,stockMovements:[],items:[
  {id:1,productId:1,variantId:1,title:'A',quantity:2,lineTotal:'20.00'},
  {id:2,productId:2,variantId:2,title:'B',quantity:1,lineTotal:'5.00'},
],...patch });
describe('shared payment breakdown', () => {
  it.each([
    ['EXTERNAL_STRIPE','EXTERNAL_STRIPE'],['EXTERNAL_CARD','EXTERNAL_STRIPE'],['card','EXTERNAL_STRIPE'],['card_present','EXTERNAL_STRIPE'],
    ['BIZUM','BIZUM'],[' bizum_external ','BIZUM'],['CASH','CASH'],['EFECTIVO','CASH'],['CASH_RECEIVED','CASH'],
    [null,'OTHER'],[undefined,'OTHER'],['','OTHER'],['STRIPE','OTHER'],['BANK_TRANSFER','OTHER'],['OTHER','OTHER'],['paypal','OTHER'],['unknown','OTHER'],
  ])('classifies %s exactly once as %s', (value, method) => expect(paymentCategory(value)).toBe(method));
  it('uses actual provider method rather than STRIPE or its allowed methods, and does not expose payloads', async () => {
    const tx:any = {order:{findMany:jest.fn().mockResolvedValue([{id:1,paymentMethod:'STRIPE'}])},$queryRaw:jest.fn().mockResolvedValue([{paymentIntentId:'pi_1',method:'bizum'},{paymentIntentId:'pi_1',method:'bizum'}])};
    const result = await orderPaymentCategories(tx,[order()]);
    expect(result.get(1)).toBe('BIZUM');
    const sql = tx.$queryRaw.mock.calls[0][0];
    expect(sql.sql).not.toContain('payment_method_types');
    expect(sql.sql).not.toContain('SELECT payload');
    tx.$queryRaw.mockResolvedValue([{paymentIntentId:'pi_1',method:'paypal'}]);
    expect((await orderPaymentCategories(tx,[order()])).get(1)).toBe('OTHER');
    tx.$queryRaw.mockResolvedValue([{paymentIntentId:'pi_1',method:'card'},{paymentIntentId:'pi_1',method:'bizum'}]);
    expect((await orderPaymentCategories(tx,[order()])).get(1)).toBe('OTHER');
    tx.$queryRaw.mockResolvedValue([]);
    tx.order.findMany.mockResolvedValue([{id:1,paymentMethod:'OTHER',registerSale:{paymentMethod:'BIZUM'}}]);
    expect((await orderPaymentCategories(tx,[order()])).get(1)).toBe('BIZUM');
    tx.order.findMany.mockResolvedValue([]);
    expect((await orderPaymentCategories(tx,[order()])).get(1)).toBe('OTHER');
  });
  it('counts one sale with multiple lines/units, exact discounts and no delivery revenue', () => {
    const rows = emptyPayments();
    addOrderPayments(rows,[order({total:'26.00',shippingCost:201})],[],new Map([[1,'CASH']]),'2026-03-29','2026-03-29');
    expect(rows).toEqual([{method:'EXTERNAL_STRIPE',salesCount:0,totalCents:0},{method:'BIZUM',salesCount:0,totalCents:0},{method:'CASH',salesCount:1,totalCents:2399},{method:'OTHER',salesCount:0,totalCents:0}]);
  });
  it('excludes unpaid/pending/cancelled records, but preserves an evidenced historical cancellation', () => {
    for (const status of ['PENDING','FAILED','CANCELLED']) expect(financePaymentDate(order({status,paidAt:null,source:'IN_PERSON_ADMIN',purchasedAt:at}),[])).toBeNull();
    expect(financePaymentDate(order({status:'PENDING',paidAt:null,providerRef:null}),[{id:'unbound',type:'payment_intent.succeeded',paymentIntentId:null,occurredAt:at,lifecycleStatus:null,refundCumulativeCents:null,amountCents:1000}])).toBeNull();
    expect(financePaymentDate(order({status:'CANCELLED',paidAt:null,historicalQualified:true}),[])).toEqual(at);
  });
  it('deduplicates repeated payment/refund webhooks and keeps refund-only days negative with zero new sales', () => {
    const source = order({total:'30.00',discountCents:0,items:[{id:1,productId:1,variantId:1,title:'Original',quantity:3,lineTotal:'30.00'}]});
    const refund = (id:string,cents:number,date:string):FinanceEvent => ({id,type:'charge.refunded',paymentIntentId:'pi_1',occurredAt:new Date(date),lifecycleStatus:null,refundCumulativeCents:cents,amountCents:null});
    const events = [refund('r1',500,'2026-03-30T12:00Z'),refund('r1-retry',500,'2026-03-30T12:00Z'),refund('r2',3000,'2026-03-31T12:00Z'),refund('r2-retry',3000,'2026-03-31T12:00Z')];
    for (const [from,to,count,amount] of [['2026-03-29','2026-03-31',1,0],['2026-03-30','2026-03-30',0,-500],['2026-03-31','2026-03-31',0,-2500]] as const) {
      const rows=emptyPayments();addOrderPayments(rows,[source],events,new Map([[1,'EXTERNAL_STRIPE']]),from,to);
      expect(rows[0]).toMatchObject({salesCount:count,totalCents:amount});
    }
  });
  it('preserves uncertainty for a partial provider refund whose product/shipping allocation is unknown', () => {
    const rows=emptyPayments();
    addOrderPayments(rows,[order({total:'26.00',shippingCost:201})],[{id:'r',type:'charge.refunded',paymentIntentId:'pi_1',occurredAt:at,lifecycleStatus:null,refundCumulativeCents:500,amountCents:null}],new Map([[1,'BIZUM']]),'2026-03-29','2026-03-29');
    expect(rows[1]).toMatchObject({salesCount:1,totalCents:null});
  });
  it('uses the point ledger for corrections, returns and date transfers without multiplying sales by lines', () => {
    const delta = {productId:1,variantId:1,name:'A',size:'M',revenueCents:1000,costCents:300,commissionCents:100,unitsSold:2,unitsReturned:0};
    const sale = {state:{paymentMethod:'CASH'}};
    const entries:any[] = [
      {saleId:'sale',sale,kind:'SALE',occurredAt:at,lines:[delta,{...delta,productId:2}],expenseCents:0},
      {saleId:'sale',sale,kind:'RETURN',occurredAt:at,lines:[{...delta,revenueCents:-500,costCents:0,unitsSold:0,unitsReturned:1}],expenseCents:0},
      {saleId:'sale',sale,kind:'CORRECTION',occurredAt:at,after:{dateTransfer:true,salesCountDelta:-1},lines:[{...delta,revenueCents:-2000,costCents:-600,unitsSold:-4}],expenseCents:0},
      {saleId:'sale',sale,kind:'CORRECTION',occurredAt:at,after:{dateTransfer:true,salesCountDelta:1},lines:[{...delta,revenueCents:2000,costCents:600,unitsSold:4}],expenseCents:0},
      {kind:'EXPENSE',occurredAt:at,lines:[],expenseCents:1000},
    ];
    const rows=emptyPayments();addPointPayments(rows,entries,'2026-03-29','2026-03-29');
    expect(rows[2]).toMatchObject({salesCount:1,totalCents:1500});
    expect(rows.reduce((n,r)=>n+r.salesCount,0)).toBe(1);
  });
});
