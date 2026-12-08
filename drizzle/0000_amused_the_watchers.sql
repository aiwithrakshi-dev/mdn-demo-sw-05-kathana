CREATE TABLE `ad_imports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`source` enum('ads_manager_csv','meta_simulated') NOT NULL,
	`filename` varchar(255),
	`rows` int NOT NULL DEFAULT 0,
	`matched` int NOT NULL DEFAULT 0,
	`unmatched` json NOT NULL,
	`column_map` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ad_imports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `ad_metrics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`import_id` int,
	`variant_code` varchar(32) NOT NULL,
	`metric_date` varchar(16) NOT NULL,
	`impressions` int NOT NULL DEFAULT 0,
	`reach` int NOT NULL DEFAULT 0,
	`plays_3s` int NOT NULL DEFAULT 0,
	`thruplays` int NOT NULL DEFAULT 0,
	`link_clicks` int NOT NULL DEFAULT 0,
	`spend` double NOT NULL DEFAULT 0,
	`results` int NOT NULL DEFAULT 0,
	`platform` varchar(40) NOT NULL DEFAULT 'Reels',
	`placement` varchar(64) NOT NULL DEFAULT 'Vertical feed',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `ad_metrics_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `approvals` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`render_id` int NOT NULL,
	`approved_by` varchar(160) NOT NULL,
	`via_review_link` boolean NOT NULL DEFAULT false,
	`decision` enum('approved','changes_requested') NOT NULL DEFAULT 'approved',
	`note` text,
	`at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `approvals_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `audit_log` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int,
	`user_id` int,
	`action` varchar(100) NOT NULL,
	`entity_type` varchar(64) NOT NULL,
	`entity_id` varchar(64),
	`details` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `batches` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`brand_id` int NOT NULL,
	`name` varchar(160) NOT NULL,
	`render_ids` json NOT NULL,
	`status` enum('draft','in_review','approved','exported') NOT NULL DEFAULT 'draft',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `batches_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `brands` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`name` varchar(160) NOT NULL,
	`category` enum('fashion','beauty','food','home','electronics','health','kids','other') NOT NULL,
	`kit` json NOT NULL,
	`disclosures` json NOT NULL,
	`substantiation` json NOT NULL,
	`deleted_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `brands_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `claims` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`script_id` int NOT NULL,
	`line_index` int NOT NULL,
	`fact_id` int,
	`reason` text NOT NULL,
	`status` enum('supported','unsupported','overridden') NOT NULL,
	`override_note` text,
	`overridden_by` int,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `claims_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `consents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`person_name_enc` text NOT NULL,
	`contact_enc` text NOT NULL,
	`display_label` varchar(160) NOT NULL,
	`scope` enum('face','voice','both') NOT NULL,
	`brand_ids` json NOT NULL,
	`expires_on` timestamp NOT NULL,
	`document_path` varchar(512),
	`revoked_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `consents_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `demo_video` (
	`id` int AUTO_INCREMENT NOT NULL,
	`version` varchar(32) NOT NULL,
	`files` json NOT NULL,
	`captions_path` varchar(512) NOT NULL,
	`chapters_path` varchar(512) NOT NULL,
	`poster_path` varchar(512) NOT NULL,
	`transcript` text NOT NULL,
	`chapters` json NOT NULL,
	`duration_s` int NOT NULL,
	`recorded_at` timestamp NOT NULL DEFAULT (now()),
	`app_version` varchar(32) NOT NULL,
	CONSTRAINT `demo_video_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `exports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`batch_id` int NOT NULL,
	`zip_path` varchar(512) NOT NULL,
	`naming` json NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `exports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `hook_archetypes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(80) NOT NULL,
	`name` varchar(160) NOT NULL,
	`family` varchar(80) NOT NULL,
	`description` text NOT NULL,
	`patterns` json NOT NULL,
	`category_fit` json NOT NULL,
	`needs_native_review` boolean NOT NULL DEFAULT true,
	`active` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `hook_archetypes_id` PRIMARY KEY(`id`),
	CONSTRAINT `hook_archetypes_key_idx` UNIQUE(`key`)
);
--> statement-breakpoint
CREATE TABLE `hook_stats` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`category` varchar(40) NOT NULL,
	`language` enum('en','hi','kn','ta','te') NOT NULL,
	`hook_archetype` varchar(80) NOT NULL,
	`impressions` int NOT NULL DEFAULT 0,
	`plays_3s` int NOT NULL DEFAULT 0,
	`thruplays` int NOT NULL DEFAULT 0,
	`clicks` int NOT NULL DEFAULT 0,
	`spend` double NOT NULL DEFAULT 0,
	`results` int NOT NULL DEFAULT 0,
	`alpha` double NOT NULL DEFAULT 1,
	`beta` double NOT NULL DEFAULT 1,
	`posterior` json NOT NULL,
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `hook_stats_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `integrations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`kind` enum('meta_ads','presenter_provider','voice_provider','email') NOT NULL,
	`status` enum('connected','disconnected','error') NOT NULL DEFAULT 'connected',
	`simulated` boolean NOT NULL DEFAULT true,
	`settings` json NOT NULL,
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `integrations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `invites` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`email` varchar(320) NOT NULL,
	`role` enum('owner','creative_lead','editor','analyst') NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`invited_by` int NOT NULL,
	`expires_at` timestamp NOT NULL,
	`used_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `invites_id` PRIMARY KEY(`id`),
	CONSTRAINT `invites_token_idx` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `job_runs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`job_name` varchar(100) NOT NULL,
	`status` enum('running','ok','failed') NOT NULL,
	`summary` text,
	`started_at` timestamp NOT NULL DEFAULT (now()),
	`finished_at` timestamp,
	CONSTRAINT `job_runs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `jobs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`kind` varchar(64) NOT NULL,
	`payload` json NOT NULL,
	`status` enum('queued','running','completed','failed') NOT NULL DEFAULT 'queued',
	`attempts` int NOT NULL DEFAULT 0,
	`max_attempts` int NOT NULL DEFAULT 3,
	`locked_by` varchar(80),
	`locked_until` timestamp,
	`priority` int NOT NULL DEFAULT 5,
	`run_after` timestamp NOT NULL DEFAULT (now()),
	`error` text,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `jobs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `memberships` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`user_id` int NOT NULL,
	`role` enum('owner','creative_lead','editor','analyst') NOT NULL,
	`status` enum('active','invited','suspended') NOT NULL DEFAULT 'active',
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `memberships_id` PRIMARY KEY(`id`),
	CONSTRAINT `memberships_org_user_idx` UNIQUE(`org_id`,`user_id`)
);
--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`user_id` int,
	`title` varchar(160) NOT NULL,
	`body` text NOT NULL,
	`read_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `organizations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`kind` enum('agency','brand') NOT NULL DEFAULT 'agency',
	`name` varchar(160) NOT NULL,
	`slug` varchar(120) NOT NULL,
	`naming_convention` varchar(255) NOT NULL DEFAULT '{brand}_{lang}_{hook}_{code}_{ratio}',
	`languages` json NOT NULL,
	`watermark_on` boolean NOT NULL DEFAULT true,
	`credits_used` int NOT NULL DEFAULT 0,
	`credits_limit` int NOT NULL DEFAULT 500,
	`is_demo` boolean NOT NULL DEFAULT false,
	`onboarding_complete` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `organizations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `outbox` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int,
	`to_email` varchar(320) NOT NULL,
	`subject` varchar(240) NOT NULL,
	`body` text NOT NULL,
	`kind` varchar(64) NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `outbox_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `password_resets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`expires_at` timestamp NOT NULL,
	`used_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `password_resets_id` PRIMARY KEY(`id`),
	CONSTRAINT `password_resets_token_idx` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `presenters` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`kind` enum('stylised_ai_simulated','creator_footage','none') NOT NULL,
	`name` varchar(160) NOT NULL,
	`style_tag` varchar(80),
	`assets` json NOT NULL,
	`consent_id` int,
	`ai_label_required` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `presenters_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `product_facts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`product_id` int NOT NULL,
	`text` text NOT NULL,
	`kind` enum('benefit','ingredient','spec','price','offer','rating','review') NOT NULL,
	`source` enum('page_jsonld','page_text','brand_sheet','manual') NOT NULL,
	`source_ref` varchar(512),
	`confirmed_by` int,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `product_facts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `products` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`brand_id` int NOT NULL,
	`source_url` varchar(1024),
	`title` varchar(240) NOT NULL,
	`description` text,
	`price` double NOT NULL,
	`mrp` double,
	`currency` varchar(8) NOT NULL DEFAULT 'INR',
	`images` json NOT NULL,
	`attributes` json NOT NULL,
	`image_rights_confirmed` boolean NOT NULL DEFAULT false,
	`imported_at` timestamp NOT NULL DEFAULT (now()),
	`deleted_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `products_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `recommendations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`brand_id` int NOT NULL,
	`batch_suggestion` json NOT NULL,
	`reason` text NOT NULL,
	`applied_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `recommendations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `renders` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`timeline_id` int NOT NULL,
	`script_id` int NOT NULL,
	`brand_id` int NOT NULL,
	`aspect_ratio` enum('9:16','4:5','1:1') NOT NULL DEFAULT '9:16',
	`status` enum('queued','rendering','ready','failed','approved','exported') NOT NULL DEFAULT 'queued',
	`frames_done` int NOT NULL DEFAULT 0,
	`frames_total` int NOT NULL DEFAULT 600,
	`duration_ms` int NOT NULL DEFAULT 20000,
	`file_path` varchar(512),
	`thumbnail_path` varchar(512),
	`captions_path` varchar(512),
	`watermark` boolean NOT NULL DEFAULT true,
	`ai_label_included` boolean NOT NULL DEFAULT true,
	`checksum` varchar(64),
	`error_log` text,
	`locked_immutable` boolean NOT NULL DEFAULT false,
	`deleted_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `renders_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `review_comments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`render_id` int NOT NULL,
	`author` varchar(120) NOT NULL,
	`timecode_ms` int NOT NULL DEFAULT 0,
	`body` text NOT NULL,
	`resolved` boolean NOT NULL DEFAULT false,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `review_comments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `review_links` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`batch_id` int NOT NULL,
	`token_hash` varchar(64) NOT NULL,
	`demo_plain_token` varchar(128),
	`expires_at` timestamp NOT NULL,
	`revoked_at` timestamp,
	`views` int NOT NULL DEFAULT 0,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `review_links_id` PRIMARY KEY(`id`),
	CONSTRAINT `review_links_token_idx` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `scripts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`product_id` int NOT NULL,
	`brand_id` int NOT NULL,
	`language` enum('en','hi','kn','ta','te') NOT NULL,
	`hook_archetype` varchar(80) NOT NULL,
	`angle` varchar(80) NOT NULL,
	`duration_s` int NOT NULL DEFAULT 20,
	`lines` json NOT NULL,
	`cta` varchar(240) NOT NULL,
	`status` enum('draft','flagged','approved') NOT NULL DEFAULT 'draft',
	`variant_code` varchar(32) NOT NULL,
	`version` int NOT NULL DEFAULT 1,
	`machine_translated` boolean NOT NULL DEFAULT false,
	`deleted_at` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `scripts_id` PRIMARY KEY(`id`),
	CONSTRAINT `scripts_variant_code_idx` UNIQUE(`variant_code`)
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`user_id` int NOT NULL,
	`org_id` int,
	`token_hash` varchar(64) NOT NULL,
	`expires_at` timestamp NOT NULL,
	`ip` varchar(64),
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `sessions_id` PRIMARY KEY(`id`),
	CONSTRAINT `sessions_token_hash_idx` UNIQUE(`token_hash`)
);
--> statement-breakpoint
CREATE TABLE `templates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(80) NOT NULL,
	`name` varchar(160) NOT NULL,
	`description` text NOT NULL,
	`aspect_ratios` json NOT NULL,
	`scenes` json NOT NULL,
	`version` int NOT NULL DEFAULT 1,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `templates_id` PRIMARY KEY(`id`),
	CONSTRAINT `templates_key_idx` UNIQUE(`key`)
);
--> statement-breakpoint
CREATE TABLE `timelines` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`script_id` int NOT NULL,
	`template_id` int NOT NULL,
	`presenter_id` int,
	`voice_id` int,
	`music_key` varchar(80) NOT NULL DEFAULT 'warm-tabla-pulse',
	`aspect_ratio` enum('9:16','4:5','1:1') NOT NULL DEFAULT '9:16',
	`scenes` json NOT NULL,
	`captions` json NOT NULL,
	`edits` json NOT NULL,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `timelines_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `usage_events` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int,
	`kind` varchar(64) NOT NULL,
	`amount` int NOT NULL DEFAULT 1,
	`meta` json,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `usage_events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` int AUTO_INCREMENT NOT NULL,
	`email` varchar(320) NOT NULL,
	`name` varchar(160) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`platform_role` enum('admin','user') NOT NULL DEFAULT 'user',
	`locale` varchar(16) NOT NULL DEFAULT 'en',
	`theme` enum('dark','light') NOT NULL DEFAULT 'dark',
	`failed_logins` int NOT NULL DEFAULT 0,
	`locked_until` timestamp,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_email_idx` UNIQUE(`email`)
);
--> statement-breakpoint
CREATE TABLE `voices` (
	`id` int AUTO_INCREMENT NOT NULL,
	`org_id` int NOT NULL,
	`kind` enum('local_tts','recorded','provider_simulated') NOT NULL,
	`language` enum('en','hi','kn','ta','te') NOT NULL,
	`name` varchar(160) NOT NULL,
	`engine_voice` varchar(80),
	`sample_path` varchar(512),
	`consent_id` int,
	`ai_label_required` boolean NOT NULL DEFAULT true,
	`created_at` timestamp NOT NULL DEFAULT (now()),
	`updated_at` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `voices_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE INDEX `ad_imports_org_idx` ON `ad_imports` (`org_id`);--> statement-breakpoint
CREATE INDEX `ad_metrics_org_idx` ON `ad_metrics` (`org_id`);--> statement-breakpoint
CREATE INDEX `ad_metrics_variant_idx` ON `ad_metrics` (`variant_code`);--> statement-breakpoint
CREATE INDEX `approvals_org_idx` ON `approvals` (`org_id`);--> statement-breakpoint
CREATE INDEX `approvals_render_idx` ON `approvals` (`render_id`);--> statement-breakpoint
CREATE INDEX `audit_log_org_idx` ON `audit_log` (`org_id`);--> statement-breakpoint
CREATE INDEX `batches_org_idx` ON `batches` (`org_id`);--> statement-breakpoint
CREATE INDEX `brands_org_idx` ON `brands` (`org_id`);--> statement-breakpoint
CREATE INDEX `claims_org_idx` ON `claims` (`org_id`);--> statement-breakpoint
CREATE INDEX `claims_script_idx` ON `claims` (`script_id`);--> statement-breakpoint
CREATE INDEX `consents_org_idx` ON `consents` (`org_id`);--> statement-breakpoint
CREATE INDEX `exports_org_idx` ON `exports` (`org_id`);--> statement-breakpoint
CREATE INDEX `hook_stats_org_idx` ON `hook_stats` (`org_id`);--> statement-breakpoint
CREATE INDEX `integrations_org_idx` ON `integrations` (`org_id`);--> statement-breakpoint
CREATE INDEX `invites_org_idx` ON `invites` (`org_id`);--> statement-breakpoint
CREATE INDEX `jobs_org_idx` ON `jobs` (`org_id`);--> statement-breakpoint
CREATE INDEX `jobs_status_idx` ON `jobs` (`status`);--> statement-breakpoint
CREATE INDEX `memberships_org_idx` ON `memberships` (`org_id`);--> statement-breakpoint
CREATE INDEX `notifications_org_idx` ON `notifications` (`org_id`);--> statement-breakpoint
CREATE INDEX `outbox_org_idx` ON `outbox` (`org_id`);--> statement-breakpoint
CREATE INDEX `presenters_org_idx` ON `presenters` (`org_id`);--> statement-breakpoint
CREATE INDEX `product_facts_org_idx` ON `product_facts` (`org_id`);--> statement-breakpoint
CREATE INDEX `product_facts_product_idx` ON `product_facts` (`product_id`);--> statement-breakpoint
CREATE INDEX `products_org_idx` ON `products` (`org_id`);--> statement-breakpoint
CREATE INDEX `products_brand_idx` ON `products` (`brand_id`);--> statement-breakpoint
CREATE INDEX `recommendations_org_idx` ON `recommendations` (`org_id`);--> statement-breakpoint
CREATE INDEX `renders_org_idx` ON `renders` (`org_id`);--> statement-breakpoint
CREATE INDEX `renders_timeline_idx` ON `renders` (`timeline_id`);--> statement-breakpoint
CREATE INDEX `renders_status_idx` ON `renders` (`status`);--> statement-breakpoint
CREATE INDEX `review_comments_org_idx` ON `review_comments` (`org_id`);--> statement-breakpoint
CREATE INDEX `review_comments_render_idx` ON `review_comments` (`render_id`);--> statement-breakpoint
CREATE INDEX `review_links_org_idx` ON `review_links` (`org_id`);--> statement-breakpoint
CREATE INDEX `scripts_org_idx` ON `scripts` (`org_id`);--> statement-breakpoint
CREATE INDEX `scripts_product_idx` ON `scripts` (`product_id`);--> statement-breakpoint
CREATE INDEX `sessions_user_idx` ON `sessions` (`user_id`);--> statement-breakpoint
CREATE INDEX `timelines_org_idx` ON `timelines` (`org_id`);--> statement-breakpoint
CREATE INDEX `timelines_script_idx` ON `timelines` (`script_id`);--> statement-breakpoint
CREATE INDEX `usage_events_org_idx` ON `usage_events` (`org_id`);--> statement-breakpoint
CREATE INDEX `voices_org_idx` ON `voices` (`org_id`);