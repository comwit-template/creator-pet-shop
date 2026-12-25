CREATE TABLE `subscriptions` (
	`id` text PRIMARY KEY NOT NULL,
	`customer_id` text NOT NULL,
	`customer_email` text NOT NULL,
	`sku_id` text NOT NULL,
	`quantity` integer NOT NULL,
	`weeks` integer NOT NULL,
	`unit_price` integer NOT NULL,
	`shipping_fee` integer NOT NULL,
	`shipping_address` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`next_on` text NOT NULL,
	`skipped_from` text,
	`billing_key` text,
	`card_label` text DEFAULT '' NOT NULL,
	`failed_count` integer DEFAULT 0 NOT NULL,
	`ended_at` integer,
	`end_reason` text DEFAULT '' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	`deleted_at` integer,
	FOREIGN KEY (`customer_id`) REFERENCES `app_auth__user`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`sku_id`) REFERENCES `skus`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "subscriptions_values_check" CHECK("subscriptions"."quantity" BETWEEN 1 AND 9 AND "subscriptions"."weeks" BETWEEN 1 AND 12 AND "subscriptions"."unit_price" > 0 AND "subscriptions"."shipping_fee" >= 0)
);
--> statement-breakpoint
CREATE INDEX `subscriptions_customer_idx` ON `subscriptions` (`customer_id`,`status`,`next_on`);--> statement-breakpoint
CREATE INDEX `subscriptions_due_idx` ON `subscriptions` (`status`,`next_on`);--> statement-breakpoint
CREATE INDEX `subscriptions_list_idx` ON `subscriptions` (`deleted_at`,`created_at`);--> statement-breakpoint
ALTER TABLE `orders` ADD `subscription_id` text;--> statement-breakpoint
CREATE INDEX `orders_subscription_idx` ON `orders` (`subscription_id`,`status`);--> statement-breakpoint
ALTER TABLE `payments` ADD `channel` text DEFAULT 'widget' NOT NULL;