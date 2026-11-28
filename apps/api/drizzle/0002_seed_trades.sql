-- Catálogo inicial de oficios. Debe coincidir con TRADES en packages/contracts/src/trades/index.ts.
-- Idempotente: se puede re-ejecutar sin duplicar (actualiza nombre, grupo y orden).
INSERT INTO "trades" ("slug", "name", "group", "sort_order") VALUES
  ('maestro-de-obra', 'Maestro de obra', 'OBRA', 10),
  ('operario', 'Operario', 'OBRA', 20),
  ('oficial', 'Oficial', 'OBRA', 30),
  ('ayudante', 'Ayudante / Peón', 'OBRA', 40),
  ('albanil', 'Albañil', 'OBRA', 50),
  ('fierrero', 'Fierrero', 'ESPECIALIDAD', 60),
  ('encofrador', 'Encofrador / Carpintero de obra', 'ESPECIALIDAD', 70),
  ('electricista', 'Electricista', 'ESPECIALIDAD', 80),
  ('gasfitero', 'Gasfitero', 'ESPECIALIDAD', 90),
  ('soldador', 'Soldador / Estructuras metálicas', 'ESPECIALIDAD', 100),
  ('pintor', 'Pintor', 'ESPECIALIDAD', 110),
  ('enchapador', 'Enchapador (mayólica, porcelanato)', 'ESPECIALIDAD', 120),
  ('drywall', 'Drywall y cielo raso', 'ESPECIALIDAD', 130),
  ('carpintero', 'Carpintero (madera, melamina)', 'ESPECIALIDAD', 140),
  ('vidriero', 'Vidriero / Aluminio', 'ESPECIALIDAD', 150),
  ('operador-maquinaria', 'Operador de maquinaria', 'ESPECIALIDAD', 160),
  ('ingeniero-civil', 'Ingeniero civil', 'PROFESIONAL', 170),
  ('arquitecto', 'Arquitecto', 'PROFESIONAL', 180),
  ('topografo', 'Topógrafo', 'PROFESIONAL', 190),
  ('contratista', 'Contratista', 'PROFESIONAL', 200)
ON CONFLICT ("slug") DO UPDATE SET "name" = EXCLUDED."name", "group" = EXCLUDED."group", "sort_order" = EXCLUDED."sort_order";
