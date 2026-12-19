CREATE OR REPLACE FUNCTION is_iana_time_zone(value text) RETURNS boolean
  LANGUAGE plpgsql
  IMMUTABLE
  STRICT
AS $$
BEGIN
  PERFORM TIMESTAMPTZ '2000-01-01 00:00:00+00' AT TIME ZONE value;
  RETURN TRUE;
EXCEPTION
  WHEN invalid_parameter_value THEN
    RETURN FALSE;
END;
$$;

ALTER TABLE "restaurants"
  ADD CONSTRAINT "restaurants_time_zone_is_iana"
  CHECK (is_iana_time_zone("time_zone"));
