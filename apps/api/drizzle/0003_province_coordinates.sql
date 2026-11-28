ALTER TABLE "provinces" ADD COLUMN "latitude" double precision;--> statement-breakpoint
ALTER TABLE "provinces" ADD COLUMN "longitude" double precision;--> statement-breakpoint
-- Centro de Camaná (plaza principal). Debe coincidir con LAUNCH_REGION.province.center.
UPDATE "provinces" SET "latitude" = -16.6242, "longitude" = -72.7113 WHERE "code" = '0402';
