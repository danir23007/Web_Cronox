const address = { name:'Ana Ejemplo', line1:'Calle de Prueba 12', line2:'2 B', postalCode:'28001', city:'Madrid', state:'Madrid', country:'España', phone:'+34 600 000 000' };
const one = { id:49, createdAt:'2026-11-27T12:00:00Z', status:'PAID', total:77, currency:'EUR', subtotal:77, discountCents:0, shippingCostCents:0, taxAmount:13.36, taxesIncluded:true,
  shippingRequired:true, shippingAddress:address, items:[{id:1,name:'CAMISETA WASHED NEGRA',title:'CAMISETA WASHED NEGRA (M)',size:'M',color:'Negro',quantity:1,unitPrice:77,lineTotal:77,imageUrl:'/assets/products/camiseta_washed_negra.png'}] };
const multi = { ...one, id:52,createdAt:'2026-11-28T12:00:00Z',subtotal:160,discountCents:1000,shippingCostCents:500,total:155,taxAmount:26.90,
  trackingState:'En reparto',shippingCarrier:'Transportista de prueba',trackingNumber:'LOCAL-FIXTURE-52',trackingUrl:'https://tracking.example.test/52',
  items:[{...one.items[0],name:'CAMISETA WASHED — edición histórica con un nombre especialmente largo para comprobar el ajuste en pantallas pequeñas',quantity:2,unitPrice:45,lineTotal:90},
    {id:2,name:'ANILLO DE ARCHIVO',size:'US 9',color:null,quantity:1,unitPrice:35.5,lineTotal:35.5,imageUrl:'/assets/products/camiseta_washed_gris.png'},
    {id:3,name:'Producto eliminado del catálogo (edición histórica)',size:'XL',color:'Gris',quantity:1,unitPrice:34.5,lineTotal:34.5,imageUrl:'/missing-historical-image.png'}] };
module.exports={ user:{id:7,firstName:'Ana',lastName:'Ejemplo',email:'fixture@example.test',memberCode:'CRX-000007',circleLevel:1,hasPassword:true},
  empty:[],one:[one],many:[{...one,id:46,status:'REFUNDED',createdAt:'2026-10-01',afterSales:[{kind:'RETURN',occurredAt:'2026-10-02',refundCents:7700,units:[{name:'Camiseta',fromSize:'M'}]}]},one,
  {...one,id:47,status:'CANCELLED',createdAt:'2026-11-02'},multi,{...one,id:48,status:'DELIVERED',deliveredAt:'2026-11-26',createdAt:'2026-11-20'}] };
