CREATE TABLE `rooms` (
	`code` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`revision` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL,
	`creator` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `rooms_creator_updated` ON `rooms` (`creator`,`updated_at`);