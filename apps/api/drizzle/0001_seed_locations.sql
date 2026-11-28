-- Región de lanzamiento: Arequipa > Camaná. Debe coincidir con LAUNCH_REGION en
-- packages/contracts/src/locations/index.ts. Códigos UBIGEO del INEI. Idempotente.
INSERT INTO "departments" ("code", "name") VALUES ('04', 'Arequipa')
ON CONFLICT ("code") DO UPDATE SET "name" = EXCLUDED."name";
--> statement-breakpoint
INSERT INTO "provinces" ("code", "department_code", "name", "is_active") VALUES ('0402', '04', 'Camaná', true)
ON CONFLICT ("code") DO UPDATE SET "name" = EXCLUDED."name", "is_active" = true;
--> statement-breakpoint
INSERT INTO "districts" ("code", "province_code", "name") VALUES
  ('040201', '0402', 'Camaná'),
  ('040202', '0402', 'José María Quimper'),
  ('040203', '0402', 'Mariano Nicolás Valcárcel'),
  ('040204', '0402', 'Mariscal Cáceres'),
  ('040205', '0402', 'Nicolás de Piérola'),
  ('040206', '0402', 'Ocoña'),
  ('040207', '0402', 'Quilca'),
  ('040208', '0402', 'Samuel Pastor')
ON CONFLICT ("code") DO UPDATE SET "name" = EXCLUDED."name";
