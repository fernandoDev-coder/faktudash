"use server";

import { enforceActionLimit } from "@/lib/rate-limit";
import { reauthenticatePassword } from "@/lib/supabase/reauthenticate";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { validatePassword } from "@/lib/password";
import { arePaymentsEnabled, isBetaMode, isStripeLiveEnabled } from "@/lib/beta-config";
import { accountFiles, clearAccountFiles } from "@/lib/account-files";
import { getStripe } from "@/lib/stripe";
import { createAdminClient, createClient, requireUser } from "@/lib/supabase/server";

function accountRedirect(message: string): never {
  redirect(`/settings/account?message=${encodeURIComponent(message)}`);
}

export async function saveAccountProfileAction(formData: FormData) {
  const user = await requireUser();
  await enforceActionLimit("mutation", user.id, "/dashboard");
  const fullName = String(formData.get("full_name") ?? "").trim();

  if (fullName.length > 120) {
    accountRedirect("El nombre no puede superar 120 caracteres.");
  }

  const { error } = await (await createClient())
    .from("profiles")
    .update({ full_name: fullName || null, email: user.email ?? null })
    .eq("id", user.id);

  if (error) {
    accountRedirect("No se pudo actualizar el perfil.");
  }

  revalidatePath("/settings/account");
  accountRedirect("Perfil actualizado.");
}

export async function changePasswordAction(formData: FormData) {
  const user = await requireUser();
  await enforceActionLimit("mutation", user.id, "/dashboard");
  const currentPassword = String(formData.get("current_password") ?? "");
  const newPassword = String(formData.get("new_password") ?? "");
  const confirmPassword = String(formData.get("confirm_password") ?? "");

  if (!user.email) {
    accountRedirect("No se pudo identificar el email de la cuenta.");
  }

  if (!currentPassword || !newPassword || !confirmPassword) {
    accountRedirect("Completa todos los campos de contrasena.");
  }

  const passwordError = validatePassword(newPassword);
  if (passwordError) {
    accountRedirect(passwordError);
  }

  if (newPassword !== confirmPassword) {
    accountRedirect("Las contrasenas nuevas no coinciden.");
  }

  const supabase = await createClient();
  await enforceActionLimit("login", user.id, "/settings/account");
  if (!await reauthenticatePassword(user, currentPassword)) {
    accountRedirect("La contrasena actual no es correcta.");
  }

  const { error } = await supabase.auth.updateUser({ password: newPassword });

  if (error) {
    accountRedirect("No se pudo actualizar la contraseña.");
  }

  accountRedirect("Contrasena actualizada.");
}

export async function deleteAccountAction(formData: FormData) {
  const user = await requireUser();
  await enforceActionLimit("mutation", user.id, "/dashboard");
  const confirmationEmail = String(formData.get("confirm_email") ?? "").trim().toLowerCase();
  const userEmail = user.email?.trim().toLowerCase();

  if (!userEmail || confirmationEmail !== userEmail) {
    accountRedirect("Escribe tu email exactamente para confirmar el borrado de la cuenta.");
  }

  const supabase = await createClient();
  const password = String(formData.get("current_password") ?? "");
  await enforceActionLimit("login", user.id, "/settings/account");
  if (!password || !await reauthenticatePassword(user, password)) {
    accountRedirect("No se pudo confirmar la contraseña actual.");
  }
  const admin = createAdminClient();
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("is_super_admin,stripe_subscription_id,stripe_customer_id,subscription_status")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    accountRedirect("No se pudo comprobar el estado de la cuenta.");
  }

  if (profile?.is_super_admin) {
    accountRedirect("La cuenta administradora no se puede borrar desde la aplicacion.");
  }

  const subscribed = profile.stripe_subscription_id && profile.subscription_status !== "canceled";
  if (subscribed && (isBetaMode() || !arePaymentsEnabled() ||
    (!isStripeLiveEnabled() && !process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_")))) {
    accountRedirect("Contacta con soporte para revisar la suscripción antes de cerrar tu cuenta.");
  }
  try {
    const files = await accountFiles(admin, user.id);
    if (profile?.stripe_subscription_id && profile.subscription_status !== "canceled") {
      const subscription = await getStripe().subscriptions.retrieve(profile.stripe_subscription_id);
      const customer = typeof subscription.customer === "string" ? subscription.customer : subscription.customer.id;
      if (!profile.stripe_customer_id || profile.stripe_customer_id !== customer ||
          (subscription.metadata.owner_id && subscription.metadata.owner_id !== user.id)) throw Error("Billing mismatch");
      if (subscription.status !== "canceled") await getStripe().subscriptions.cancel(profile.stripe_subscription_id);
    }

    await clearAccountFiles(files);
    if ((await accountFiles(admin, user.id)).length) throw Error("Incomplete cleanup");

    const { error } = await admin.auth.admin.deleteUser(user.id);

    if (error) {
      throw error;
    }

    await supabase.auth.signOut();
  } catch {
    accountRedirect("No se pudo completar el cierre de la cuenta. Contacta con soporte antes de reintentar.");
  }

  redirect("/login?message=Cuenta eliminada. Hemos cerrado tu sesion.");
}
