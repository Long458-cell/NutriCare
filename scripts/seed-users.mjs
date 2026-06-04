// Script tạo tài khoản test cho NutriCare
// Chạy: node scripts/seed-users.mjs

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

// Đọc .env.local thủ công (không cần dotenv)
const envPath = resolve(__dirname, "../.env.local");
const envContent = readFileSync(envPath, "utf-8");
const env = Object.fromEntries(
  envContent
    .split("\n")
    .filter((l) => l.trim() && !l.startsWith("#"))
    .map((l) => l.split("=").map((p) => p.trim()))
    .filter(([k]) => k)
    .map(([k, ...v]) => [k, v.join("=")])
);

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY || SERVICE_ROLE_KEY === "your_service_role_key_here") {
  console.error("❌ Chưa cấu hình SUPABASE_SERVICE_ROLE_KEY trong .env.local");
  console.error("   Vào Supabase Dashboard → Settings → API → copy service_role secret");
  process.exit(1);
}

// Dùng service_role để bypass RLS
const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const TEST_USERS = [
  {
    email: "admin@nutricare.test",
    password: "NutriCare@2026",
    full_name: "Admin NutriCare",
    role: "admin",
  },
  {
    email: "user@nutricare.test",
    password: "NutriCare@2026",
    full_name: "Nguyen Van A",
    role: "user",
  },
];

async function createTestUsers() {
  console.log("🚀 Bắt đầu tạo tài khoản test...\n");

  for (const u of TEST_USERS) {
    console.log(`─── Tạo tài khoản: ${u.email}`);

    // 1. Tạo user trong auth.users
    const { data: authData, error: authError } =
      await supabase.auth.admin.createUser({
        email: u.email,
        password: u.password,
        email_confirm: true, // bỏ qua xác thực email
        user_metadata: { full_name: u.full_name },
      });

    if (authError) {
      if (authError.message.includes("already been registered")) {
        console.log(`   ⚠️  Email đã tồn tại, bỏ qua tạo mới.`);
        // Lấy user hiện tại để cập nhật role
        const { data: existing } = await supabase.auth.admin.listUsers();
        const existingUser = existing?.users?.find((u2) => u2.email === u.email);
        if (existingUser) {
          await supabase
            .from("profiles")
            .update({ role: u.role })
            .eq("id", existingUser.id);
          console.log(`   ✓ Đã cập nhật role = ${u.role}`);
        }
      } else {
        console.error(`   ❌ Lỗi:`, authError.message);
      }
      continue;
    }

    const userId = authData.user.id;
    console.log(`   ✓ Tạo auth user thành công (id: ${userId.slice(0, 8)}...)`);

    // 2. Cập nhật role trong profiles (trigger đã tạo profile tự động)
    // Chờ trigger chạy một chút
    await new Promise((r) => setTimeout(r, 500));

    const { error: profileError } = await supabase
      .from("profiles")
      .update({ role: u.role, full_name: u.full_name })
      .eq("id", userId);

    if (profileError) {
      console.error(`   ❌ Lỗi cập nhật profile:`, profileError.message);
    } else {
      console.log(`   ✓ Set role = ${u.role}`);
    }

    console.log(`   ✅ Xong!\n`);
  }

  console.log("═══════════════════════════════════════");
  console.log("✅ Hoàn tất! Đăng nhập tại http://localhost:3000/login");
  console.log("");
  console.log("  👤 USER");
  console.log("     Email   : user@nutricare.test");
  console.log("     Password: NutriCare@2026");
  console.log("");
  console.log("  🛡️  ADMIN");
  console.log("     Email   : admin@nutricare.test");
  console.log("     Password: NutriCare@2026");
  console.log("═══════════════════════════════════════");
}

createTestUsers().catch(console.error);
