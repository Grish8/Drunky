ALTER TABLE public.users
  ALTER COLUMN date_of_birth TYPE date USING date_of_birth::date,
  ALTER COLUMN status SET DEFAULT 'active';

ALTER TABLE public.user_availability
  ALTER COLUMN radius_km SET DEFAULT 10;

ALTER TABLE public.user_profiles
  ALTER COLUMN gender DROP NOT NULL,
  ALTER COLUMN visibility SET DEFAULT '{}'::jsonb,
  ALTER COLUMN verification
    SET DEFAULT '{"age":"pending","identity":"pending","photo":"pending"}'::jsonb,
  ALTER COLUMN location_privacy SET DEFAULT '{}'::jsonb;

ALTER TABLE public.user_locations
  ALTER COLUMN accuracy_m TYPE integer USING round(accuracy_m)::integer;

ALTER TABLE public.venues
  ALTER COLUMN category DROP DEFAULT,
  ALTER COLUMN rating TYPE numeric(2, 1) USING round(rating::numeric, 1);

ALTER TABLE public.user_reports
  ALTER COLUMN description SET NOT NULL;

ALTER TABLE public.payments
  ALTER COLUMN provider TYPE varchar(50) USING provider::text;

ALTER TABLE public.subscriptions
  ALTER COLUMN provider TYPE public.provider USING provider::text::public.provider;
