-- Modalidad de pago: "por obra" (JOB) pasa a llamarse "por contrato" (CONTRACT); se suman jornal y sueldo mensual.
UPDATE "posts" SET "pay_period" = 'CONTRACT' WHERE "pay_period" = 'JOB';
