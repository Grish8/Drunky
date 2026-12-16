CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
ALTER TABLE user_locations ADD COLUMN IF NOT EXISTS location geography(Point,4326);
UPDATE user_locations SET location=ST_SetSRID(ST_MakePoint(longitude,latitude),4326)::geography;
CREATE INDEX IF NOT EXISTS user_locations_gix ON user_locations USING GIST(location);
ALTER TABLE venues ADD COLUMN IF NOT EXISTS location geography(Point,4326);
UPDATE venues SET location=ST_SetSRID(ST_MakePoint(longitude,latitude),4326)::geography;
CREATE INDEX IF NOT EXISTS venues_location_gix ON venues USING GIST(location);
