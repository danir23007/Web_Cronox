import {
  manualTerritory,
  resolveOrderTerritory,
  validTerritory,
} from './order-territory';
import { geographySql } from './geography-sql';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('Historical order territory', () => {
  it('does not depend on host ICU country display names', () => {
    const displayNames = jest.spyOn(Intl, 'DisplayNames').mockImplementation(() => { throw Error('Host ICU unavailable'); });
    try {
      jest.isolateModules(() => {
        const portable = require('./geography-sql');
        expect(portable.geographySql()).toBe(geographySql());
        const buildCatalogue = require('../../../scripts/load-map-geography.cjs')();
        expect(buildCatalogue.PROVINCES).toHaveLength(52);
        expect(buildCatalogue.classifyShipping({country:'ES',state:'Oviedo',postalCode:'33009'})).toMatchObject({provinceId:'33',regionId:'03'});
      });
    } finally { displayNames.mockRestore(); }
  });
  it('reuses the INE catalogue in the checked-in generated SQL', () => {
    const actual = readFileSync(
      resolve(
        __dirname,
        '../../../prisma/migrations/20261204150000_historical_order_territory/migration.sql',
      ),
      'utf8',
    ).replace(/\r\n/g, '\n');
    expect(actual.slice(actual.indexOf('CREATE OR REPLACE FUNCTION'))).toBe(
      geographySql(),
    );
  });
  it('preserves valid manual corrections without reading a profile or the current address', () => {
    const correction = manualTerritory('identified', '28');
    expect(
      resolveOrderTerritory(
        { shippingTerritory: correction },
        { country: 'España', state: 'Oviedo', postalCode: '33009' },
      ),
    ).toEqual(correction);
    expect(
      resolveOrderTerritory({ shippingTerritory: correction }, null),
    ).toEqual(correction);
  });
  it('rejects inconsistent codes, and never derives a municipality or exposes personal fields', () => {
    expect(
      validTerritory({
        origin: 'manual',
        group: 'identified',
        provinceId: '33',
        regionId: '13',
      }),
    ).toBe(false);
    expect(() => manualTerritory('identified', '99')).toThrow();
    const location = resolveOrderTerritory(
      {},
      {
        country: 'ESP',
        state: 'Oviedo',
        postalCode: '33009',
        name: 'PRIVATE',
        line1: 'PRIVATE',
      },
    );
    expect(location).toMatchObject({ provinceId: '33', regionId: '03' });
    expect(JSON.stringify(location)).not.toContain('PRIVATE');
  });
});
