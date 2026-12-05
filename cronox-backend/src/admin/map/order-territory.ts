import { BadRequestException } from '@nestjs/common';
import {
  classifyShipping,
  Location,
  PROVINCES,
  REGIONS,
} from './spain-geography';

export type OrderTerritory = Location & { origin: 'automatic-v1' | 'manual' };

// Persist only territorial codes/reasons, never the address, postal code, city,
// recipient or contact information in the permanent financial archive.
export function validTerritory(value: unknown): value is OrderTerritory {
  if (!value || typeof value !== 'object') return false;
  const t = value as OrderTerritory;
  if (!['automatic-v1', 'manual'].includes(t.origin)) return false;
  if (t.group === 'identified') {
    if (t.provinceId)
      return PROVINCES.some(
        (p) => p.id === t.provinceId && p.regionId === t.regionId,
      );
    return REGIONS.some((r) => r.id === t.regionId);
  }
  return (
    ['foreign', 'unknownSpain', 'unresolved'].includes(t.group) &&
    !t.provinceId &&
    !t.regionId
  );
}

export function resolveOrderTerritory(
  snapshot: Record<string, any>,
  shipping: unknown,
): OrderTerritory {
  if (validTerritory(snapshot.shippingTerritory))
    return snapshot.shippingTerritory;
  return { ...classifyShipping(shipping), origin: 'automatic-v1' };
}

export function manualTerritory(
  group: string,
  provinceId?: string,
): OrderTerritory {
  if (group === 'identified') {
    const province = PROVINCES.find((p) => p.id === provinceId);
    if (!province)
      throw new BadRequestException('Selecciona una provincia INE válida.');
    return {
      origin: 'manual',
      group: 'identified',
      provinceId: province.id,
      regionId: province.regionId,
    };
  }
  if (!['foreign', 'unknownSpain', 'unresolved'].includes(group) || provinceId)
    throw new BadRequestException('Destino territorial inválido.');
  return {
    origin: 'manual',
    group: group as OrderTerritory['group'],
    reason:
      group === 'foreign'
        ? 'Destino extranjero confirmado manualmente'
        : 'Sin asignar: pendiente de información fiable',
  };
}
