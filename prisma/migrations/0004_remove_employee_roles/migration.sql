-- Migration: 0004_remove_employee_roles
-- Safely remove COMPANY_EMPLOYEE and DISTRIBUTOR_EMPLOYEE from UserRole,
-- and EMPLOYEE from InvitationType, updating dependent constraints and trigger functions.

-- 1. Safety guard: abort if any existing rows still reference removed enum values
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "User"
    WHERE "role"::text IN ('COMPANY_EMPLOYEE', 'DISTRIBUTOR_EMPLOYEE')
  ) THEN
    RAISE EXCEPTION 'Cannot remove employee roles: existing User rows still reference COMPANY_EMPLOYEE or DISTRIBUTOR_EMPLOYEE';
  END IF;

  IF EXISTS (
    SELECT 1 FROM "UserInvitation"
    WHERE "role"::text IN ('COMPANY_EMPLOYEE', 'DISTRIBUTOR_EMPLOYEE')
       OR "invitationType"::text = 'EMPLOYEE'
  ) THEN
    RAISE EXCEPTION 'Cannot remove employee roles: existing UserInvitation rows still reference removed enum values';
  END IF;
END $$;

-- 2. Drop trigger and check constraints that depend on "User"."role", "UserRole", or "InvitationType"
DROP TRIGGER IF EXISTS "trg_user_role_org_type" ON "User";

ALTER TABLE "User"
  DROP CONSTRAINT IF EXISTS "User_platform_admin_org_chk";

ALTER TABLE "UserInvitation"
  DROP CONSTRAINT IF EXISTS "UserInvitation_type_role_chk";

-- 3. Recreate "UserRole" enum with only the four supported roles
CREATE TYPE "UserRole_new" AS ENUM (
  'PLATFORM_ADMIN',
  'COMPANY_ADMIN',
  'DISTRIBUTOR_ADMIN',
  'SALESMAN'
);

ALTER TABLE "User"
  ALTER COLUMN "role" TYPE "UserRole_new"
  USING ("role"::text::"UserRole_new");

ALTER TABLE "UserInvitation"
  ALTER COLUMN "role" TYPE "UserRole_new"
  USING ("role"::text::"UserRole_new");

DROP TYPE "UserRole";
ALTER TYPE "UserRole_new" RENAME TO "UserRole";

-- 4. Recreate "InvitationType" enum without EMPLOYEE
CREATE TYPE "InvitationType_new" AS ENUM (
  'SALESMAN',
  'SPONSORED_DISTRIBUTOR'
);

ALTER TABLE "UserInvitation"
  ALTER COLUMN "invitationType" TYPE "InvitationType_new"
  USING ("invitationType"::text::"InvitationType_new");

DROP TYPE "InvitationType";
ALTER TYPE "InvitationType_new" RENAME TO "InvitationType";

-- 5. Recreate check constraints referencing the updated enums
ALTER TABLE "User"
  ADD CONSTRAINT "User_platform_admin_org_chk" CHECK (
    ("role" = 'PLATFORM_ADMIN' AND "organizationId" IS NULL)
    OR ("role" <> 'PLATFORM_ADMIN' AND "organizationId" IS NOT NULL)
  );

ALTER TABLE "UserInvitation"
  ADD CONSTRAINT "UserInvitation_type_role_chk" CHECK (
    ("invitationType" = 'SALESMAN' AND "role" = 'SALESMAN')
    OR ("invitationType" = 'SPONSORED_DISTRIBUTOR' AND "role" = 'DISTRIBUTOR_ADMIN')
  );

-- 6. Update trigger function enforce_user_role_org_type() for the four supported roles
CREATE OR REPLACE FUNCTION enforce_user_role_org_type()
RETURNS TRIGGER AS $$
DECLARE
  v_org_type "OrganizationType";
BEGIN
  IF NEW."role" = 'PLATFORM_ADMIN' THEN
    RETURN NEW;
  END IF;

  SELECT "type" INTO v_org_type
  FROM "Organization"
  WHERE "id" = NEW."organizationId";

  IF v_org_type IS NULL THEN
    RAISE EXCEPTION 'Organization % not found for user %', NEW."organizationId", NEW."id";
  END IF;

  IF NEW."role" = 'COMPANY_ADMIN' AND v_org_type <> 'COMPANY' THEN
    RAISE EXCEPTION 'Role % requires a COMPANY organization', NEW."role";
  END IF;

  IF NEW."role" IN ('DISTRIBUTOR_ADMIN', 'SALESMAN') AND v_org_type <> 'DISTRIBUTOR' THEN
    RAISE EXCEPTION 'Role % requires a DISTRIBUTOR organization', NEW."role";
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER "trg_user_role_org_type"
BEFORE INSERT OR UPDATE OF "role", "organizationId" ON "User"
FOR EACH ROW EXECUTE FUNCTION enforce_user_role_org_type();
