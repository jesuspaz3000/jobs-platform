CREATE TABLE "contact_reveals" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "contact_reveals_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"viewer_id" bigint NOT NULL,
	"target_user_id" bigint NOT NULL,
	"post_id" bigint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "contact_reveals_once" UNIQUE NULLS NOT DISTINCT("viewer_id","target_user_id","post_id")
);
--> statement-breakpoint
CREATE TABLE "post_interests" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "post_interests_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"post_id" bigint NOT NULL,
	"user_id" bigint NOT NULL,
	"message" varchar(300),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"seen_at" timestamp with time zone,
	"withdrawn_at" timestamp with time zone,
	CONSTRAINT "post_interests_once" UNIQUE("post_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "posts" ADD COLUMN "contact_mode" varchar(20) DEFAULT 'WHATSAPP' NOT NULL;--> statement-breakpoint
ALTER TABLE "contact_reveals" ADD CONSTRAINT "contact_reveals_viewer_id_users_id_fk" FOREIGN KEY ("viewer_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact_reveals" ADD CONSTRAINT "contact_reveals_target_user_id_users_id_fk" FOREIGN KEY ("target_user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "contact_reveals" ADD CONSTRAINT "contact_reveals_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_interests" ADD CONSTRAINT "post_interests_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_interests" ADD CONSTRAINT "post_interests_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "contact_reveals_viewer_idx" ON "contact_reveals" USING btree ("viewer_id","last_at");--> statement-breakpoint
CREATE INDEX "contact_reveals_post_idx" ON "contact_reveals" USING btree ("post_id");--> statement-breakpoint
CREATE INDEX "post_interests_user_idx" ON "post_interests" USING btree ("user_id","created_at");
--> statement-breakpoint
-- Quien ya ocultaba su WhatsApp no lo muestra tampoco en sus avisos.
UPDATE "posts" SET "contact_mode" = 'INTEREST' FROM "users" WHERE "users"."id" = "posts"."author_id" AND NOT "users"."show_whatsapp";
