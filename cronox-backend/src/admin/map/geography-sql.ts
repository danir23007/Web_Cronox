import { countryNames, fold, PROVINCES, regionNames } from './spain-geography';

const literal = (value: unknown) =>
  "'" + JSON.stringify(value).replace(/'/g, "''") + "'::jsonb";

// Generated from the same INE catalogue and aliases as the TypeScript resolver.
// Persist only coarse territorial codes, with no names/addresses of customers.
export function geographySql() {
  const provinces = Object.fromEntries(
    PROVINCES.flatMap((p) =>
      p.aliases.map((alias) => [
        fold(alias),
        { id: p.id, regionId: p.regionId },
      ]),
    ),
  );
  const prefixes = Object.fromEntries(PROVINCES.map((p) => [p.id, p.regionId]));
  const regions = Object.fromEntries(
    [...regionNames].map(([alias, r]) => [alias, r.id]),
  );
  return `CREATE OR REPLACE FUNCTION cronox_shipping_territory(a JSONB) RETURNS JSONB LANGUAGE plpgsql IMMUTABLE AS $body$
DECLARE countries JSONB := ${literal(Object.fromEntries(countryNames))}; provinces JSONB := ${literal(provinces)};
 regions JSONB := ${literal(regions)}; prefixes JSONB := ${literal(prefixes)};
 key TEXT; raw JSONB; normalized TEXT; country TEXT; candidate TEXT; province TEXT; region TEXT; postal TEXT;
 seen_country TEXT; seen_zip TEXT; conflict BOOLEAN := false; country_conflict BOOLEAN := false; unknown_country BOOLEAN := false;
 unknown_province BOOLEAN := false; spanish BOOLEAN := false; foreign_country BOOLEAN := false;
 result JSONB; reason TEXT;
BEGIN
 IF a IS NULL OR jsonb_typeof(a)<>'object' THEN a:='{}'; END IF;
 FOREACH key IN ARRAY ARRAY['country','countryCode'] LOOP
  raw:=a->key;
  IF raw IS NULL OR raw='null'::jsonb THEN CONTINUE; END IF;
  IF jsonb_typeof(raw)<>'string' THEN unknown_country:=true; CONTINUE; END IF;
  IF lower(trim(a->>key)) ~ '^(n[/.]a[.]?|unknown|desconocido|-)$' THEN unknown_country:=true; CONTINUE; END IF;
  normalized:=regexp_replace(lower(normalize(trim(a->>key),NFD)),U&'[\\0300-\\036f]','','g');
  normalized:=regexp_replace(normalized,'[^a-z0-9]','','g');
  IF normalized='' THEN CONTINUE; END IF;
  country:=countries->>normalized;
  IF country IS NULL THEN unknown_country:=true; END IF;
  IF seen_country IS NOT NULL AND seen_country IS DISTINCT FROM country THEN country_conflict:=true; END IF;
  seen_country:=country;
  spanish:=spanish OR country='ES'; foreign_country:=foreign_country OR country<>'ES';
 END LOOP;
 FOREACH key IN ARRAY ARRAY['zip','postalCode','postal_code'] LOOP
  raw:=a->key;
  IF raw IS NULL OR raw='null'::jsonb OR raw='""'::jsonb THEN CONTINUE; END IF;
  candidate:=CASE WHEN jsonb_typeof(raw)='string' THEN trim(a->>key) WHEN jsonb_typeof(raw)='number' AND (a->>key) ~ '^[0-9]{5}(\\.0+)?$' THEN split_part(a->>key,'.',1) ELSE 'invalid' END;
  IF seen_zip IS NOT NULL AND seen_zip<>candidate THEN conflict:=true; END IF;
  seen_zip:=candidate;
  IF candidate ~ '^(0[1-9]|[1-4][0-9]|5[0-2])[0-9]{3}$' AND right(candidate,3)<>'000' THEN postal:=left(candidate,2); END IF;
 END LOOP;
 FOREACH key IN ARRAY ARRAY['state','province','community','autonomousCommunity','region'] LOOP
  IF jsonb_typeof(a->key)<>'string' THEN CONTINUE; END IF;
  normalized:=regexp_replace(lower(normalize(trim(a->>key),NFD)),U&'[\\0300-\\036f]','','g');
  normalized:=regexp_replace(normalized,'[^a-z0-9]','','g');
  IF normalized='' THEN CONTINUE; END IF;
  IF key IN ('state','province') THEN
   candidate:=provinces->normalized->>'id';
   IF candidate IS NOT NULL THEN
    IF province IS NOT NULL AND province<>candidate THEN conflict:=true; END IF;
    province:=candidate;
   ELSIF NOT regions ? normalized THEN unknown_province:=true; END IF;
  END IF;
  candidate:=regions->>normalized;
  IF candidate IS NOT NULL THEN
   IF region IS NOT NULL AND region<>candidate THEN conflict:=true; END IF;
   region:=candidate;
  END IF;
 END LOOP;
 IF unknown_country THEN result:=jsonb_build_object('group','unresolved','reason','País no reconocido');
 ELSIF country_conflict THEN result:=jsonb_build_object('group','unresolved','reason','Países contradictorios');
 ELSIF foreign_country THEN result:=jsonb_build_object('group','foreign');
  IF province IS NOT NULL THEN result:=result||jsonb_build_object('reason','País extranjero con provincia española: no se asigna a España'); END IF;
 ELSE
  candidate:=coalesce(postal,province);
  IF conflict OR (postal IS NOT NULL AND province IS NOT NULL AND postal<>province) OR (region IS NOT NULL AND candidate IS NOT NULL AND region<>prefixes->>candidate) THEN reason:='Código postal y provincia contradictorios o ambiguos';
  ELSIF NOT coalesce(spanish,false) AND NOT (postal IS NOT NULL AND province IS NOT NULL AND postal=province) THEN reason:='País ausente; no hay evidencia inequívoca de España';
  ELSIF candidate IS NOT NULL THEN
   result:=jsonb_build_object('group','identified','provinceId',candidate,'regionId',prefixes->>candidate);
   IF postal IS NOT NULL AND unknown_province THEN result:=result||jsonb_build_object('reason','Provincia resuelta por código postal; texto provincial no reconocido'); END IF;
  ELSIF spanish AND region IS NOT NULL THEN result:=jsonb_build_object('group','identified','regionId',region,'reason','Comunidad identificada; provincia sin identificar');
  ELSE reason:='Sin código postal o provincia reconocibles'; END IF;
  IF result IS NULL THEN result:=jsonb_build_object('group',CASE WHEN spanish THEN 'unknownSpain' ELSE 'unresolved' END,'reason',reason); END IF;
 END IF;
 RETURN result||jsonb_build_object('origin','automatic-v1');
END $body$;

CREATE OR REPLACE FUNCTION cronox_archive_shipping_territory() RETURNS TRIGGER LANGUAGE plpgsql AS $body$
BEGIN
 IF NOT NEW.snapshot ? 'shippingTerritory' THEN
  NEW.snapshot:=NEW.snapshot||jsonb_build_object('shippingTerritory',cronox_shipping_territory((SELECT "shippingAddr" FROM "Order" WHERE id=NEW."orderId")));
 END IF;
 RETURN NEW;
END $body$;
DROP TRIGGER IF EXISTS finance_archive_shipping_territory ON "FinanceArchive";
CREATE TRIGGER finance_archive_shipping_territory BEFORE INSERT ON "FinanceArchive" FOR EACH ROW EXECUTE FUNCTION cronox_archive_shipping_territory();
CREATE INDEX IF NOT EXISTS "AfterSaleOperation_occurredAt_orderId_idx" ON "AfterSaleOperation"("occurredAt","orderId");
`;
}
