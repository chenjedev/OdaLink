import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "../../../../lib/supabaseAdmin";

const RESERVED_SLUGS = new Set([
  "login", "signup", "dashboard", "privacy", "store", "api", "admin",
  "settings", "reset-password", "terms", "about", "help",
]);

function slugify(name) {
  const base = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 30)
    .replace(/-+$/g, "");
  if (!base) return "shop";
  if (RESERVED_SLUGS.has(base)) return `${base}-shop`;
  return base;
}

async function makeUniqueSlug(name, shopId) {
  const base = slugify(name);
  for (let i = 1; i <= 20; i++) {
    const candidate = i === 1 ? base : `${base}-${i}`;
    const { data, error } = await supabaseAdmin
      .from("shops")
      .select("id")
      .eq("slug", candidate)
      .maybeSingle();
    if (error) break;
    if (!data || data.id === shopId) return candidate;
  }
  return `${base}-${Math.random().toString(36).slice(2, 6)}`;
}

export async function POST(request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const userClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false } }
  );
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const userId = userData.user.id;

  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  const shopName = typeof body.name === "string" ? body.name.trim() : "";
  const phone = typeof body.phone === "string" ? body.phone.trim() : "";
  if (shopName.length < 2 || !phone) {
    return NextResponse.json({ error: "invalid_details" }, { status: 400 });
  }

  const { data: existing, error: shopError } = await supabaseAdmin
    .from("shops")
    .select("id, name, slug, phone, is_active, expires_at, created_at")
    .eq("owner_id", userId)
    .maybeSingle();

  if (shopError) {
    console.error("Setup shop lookup failed:", shopError.message);
    return NextResponse.json({ error: "lookup_failed" }, { status: 500 });
  }
  if (!existing) {
    return NextResponse.json({ error: "shop_not_found" }, { status: 404 });
  }

  const isDefaultSlug = /^shop-[a-z0-9]+(-[a-z0-9]+)?$/i.test(existing.slug || "");
  const nextSlug = isDefaultSlug ? await makeUniqueSlug(shopName, existing.id) : existing.slug;

  const { data, error: updateError } = await supabaseAdmin
    .from("shops")
    .update({
      name: shopName,
      phone,
      ...(nextSlug !== existing.slug ? { slug: nextSlug } : {}),
    })
    .eq("id", existing.id)
    .select("id, name, slug, phone, is_active, expires_at, created_at")
    .maybeSingle();

  if (updateError || !data) {
    console.error("Setup shop update failed:", updateError?.message);
    return NextResponse.json({ error: "update_failed" }, { status: 500 });
  }

  if (nextSlug !== existing.slug) {
    revalidateTag("storefront-shops", "max");
  }
  return NextResponse.json({ shop: data });
}
