import "dotenv/config";
import crypto from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { Pool } from "pg";

async function main() {
  const email = process.env.SEED_PLATFORM_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_PLATFORM_ADMIN_PASSWORD;
  const firstName = process.env.SEED_PLATFORM_ADMIN_FIRST_NAME?.trim() || "Platform";
  const lastName = process.env.SEED_PLATFORM_ADMIN_LAST_NAME?.trim() || "Admin";

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const databaseUrl = process.env.DATABASE_URL;

  if (!email || !password) {
    throw new Error(
      "SEED_PLATFORM_ADMIN_EMAIL and SEED_PLATFORM_ADMIN_PASSWORD must be set in your environment."
    );
  }
  if (password.length < 8) {
    throw new Error("SEED_PLATFORM_ADMIN_PASSWORD must be at least 8 characters.");
  }
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.");
  }
  if (!databaseUrl) {
    throw new Error("DATABASE_URL must be set.");
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  // Check if user already exists in Supabase Auth
  const { data: listData, error: listError } = await supabase.auth.admin.listUsers({
    page: 1,
    perPage: 1000,
  });
  if (listError) {
    throw new Error(`Failed to list Supabase users: ${listError.message}`);
  }

  let authUser = listData.users.find(
    (u) => u.email?.toLowerCase() === email
  );

  if (!authUser) {
    const { data: created, error: createError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        first_name: firstName,
        last_name: lastName,
        role: "PLATFORM_ADMIN",
      },
    });
    if (createError || !created.user) {
      throw new Error(`Failed to create Supabase auth user: ${createError?.message}`);
    }
    authUser = created.user;
    console.log(`Created Supabase auth user for ${email} (${authUser.id})`);
  } else {
    const { error: updateError } = await supabase.auth.admin.updateUserById(authUser.id, {
      password,
      email_confirm: true,
      user_metadata: {
        ...(authUser.user_metadata || {}),
        first_name: firstName,
        last_name: lastName,
        role: "PLATFORM_ADMIN",
      },
    });
    if (updateError) {
      throw new Error(`Failed to update Supabase auth user: ${updateError.message}`);
    }
    console.log(`Updated existing Supabase auth user for ${email} (${authUser.id})`);
  }

  const pool = new Pool({ connectionString: databaseUrl });
  try {
    await pool.query("BEGIN");

    await pool.query(
      `INSERT INTO "User" (
        "id", "organizationId", "role", "status", "firstName", "lastName", "email", "emailVerifiedAt", "createdAt", "updatedAt"
      ) VALUES (
        $1::uuid, NULL, 'PLATFORM_ADMIN'::"UserRole", 'ACTIVE'::"UserStatus", $2, $3, $4, NOW(), NOW(), NOW()
      )
      ON CONFLICT ("id") DO UPDATE SET
        "organizationId" = NULL,
        "role" = 'PLATFORM_ADMIN'::"UserRole",
        "status" = 'ACTIVE'::"UserStatus",
        "firstName" = EXCLUDED."firstName",
        "lastName" = EXCLUDED."lastName",
        "email" = EXCLUDED."email",
        "emailVerifiedAt" = COALESCE("User"."emailVerifiedAt", NOW()),
        "updatedAt" = NOW()`,
      [authUser.id, firstName, lastName, email]
    );

    await pool.query(
      `INSERT INTO "AuditLog" (
        "id", "organizationId", "actorUserId", "action", "entityType", "entityId", "metadata", "createdAt"
      ) VALUES (
        $1::uuid, NULL, $2::uuid, 'PLATFORM_ADMIN_BOOTSTRAPPED', 'User', $3, $4::jsonb, NOW()
      )`,
      [
        crypto.randomUUID(),
        authUser.id,
        authUser.id,
        JSON.stringify({ email, firstName, lastName }),
      ]
    );

    await pool.query("COMMIT");
    console.log(`Platform Admin record synced in database for ${email}.`);
  } catch (err) {
    await pool.query("ROLLBACK");
    throw err;
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error("[seed-platform-admin] Error:", err);
  process.exit(1);
});
