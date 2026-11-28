/** Customer projection of frozen order data. Never read the current catalogue,
 * expose private cost snapshots, or reconstruct prices from current offers. */
export function historicalOrderDetail(order: any) {
  const amount = (value: any) => value == null ? null : Number(value.toString());
  const subtotal = amount(order.subtotal), taxAmount = amount(order.taxAmount), total = amount(order.total);
  const shippingCostCents = order.shippingCost ?? 0, discountCents = order.discountCents ?? 0;
  const base = subtotal == null ? null : Math.round(subtotal * 100) + shippingCostCents - discountCents;
  const paid = total == null ? null : Math.round(total * 100);
  // Identify the recorded accounting convention, without recalculating a price
  // or replacing any persisted amount. Older inconsistent records stay unknown.
  const taxesIncluded = base == null || paid == null || taxAmount == null ? null
    : paid === base ? true : paid === base + Math.round(taxAmount * 100) ? false : null;
  const address = order.shippingAddr && typeof order.shippingAddr === 'object' ? order.shippingAddr : {};
  const pick = (...keys: string[]) => keys.map(k => address[k]).find(v => typeof v === 'string' && v.trim())?.trim() || null;
  return {
    purchasedAt: order.purchasedAt ?? null, subtotal, discountCents, shippingCostCents, taxAmount, taxesIncluded,
    shippingAddress: {
      name: pick('fullName', 'name', 'full_name') || [pick('firstName', 'first_name'), pick('lastName', 'last_name')].filter(Boolean).join(' ') || null,
      line1: pick('line1', 'address1'), line2: pick('line2', 'address2'), city: pick('city', 'town'),
      state: pick('state', 'province', 'region'), postalCode: pick('postalCode', 'postal_code', 'zip', 'zipCode'),
      country: pick('country'), phone: pick('phone', 'phoneNumber'),
    },
    items: (order.items || []).map((item: any) => {
      const title = String(item.title || 'Producto');
      const variant = /\s+\(([^()]*)\)\s*$/.exec(title);
      const sizePattern = '(?:XXXL|XXL|XL|XS|S|M|L|US[ _]\\d{1,2})';
      const sizeOnly = variant?.[1].match(new RegExp(`^${sizePattern}$`, 'i'));
      const colorSize = variant?.[1].match(new RegExp(`^(.+?)\\s*[/·|]\\s*(${sizePattern})$`, 'i'));
      const sizeColor = variant?.[1].match(new RegExp(`^(${sizePattern})\\s*[/·|]\\s*(.+)$`, 'i'));
      const size = sizeOnly?.[0] || colorSize?.[2] || sizeColor?.[1] || null;
      const color = colorSize?.[1].trim() || sizeColor?.[2].trim() || null;
      return { id: item.id, name: item.financialSnapshot?.productName || (size ? title.slice(0, variant!.index) : title),
        title, size: size?.replace(/^US_/i, 'US ') || null, color,
        imageUrl: item.financialSnapshot?.imageUrl || null,
        quantity: item.quantity, unitPrice: amount(item.unitPrice), lineTotal: amount(item.lineTotal) };
    }),
  };
}
