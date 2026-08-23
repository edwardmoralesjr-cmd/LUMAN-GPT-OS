"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const requestSchema = z.object({ email: z.string().email("Enter a valid email address") });
const confirmSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

/**
 * Dual-purpose: requests a reset email, or — when a recovery session is
 * already active (the user arrived via the emailed link, exchanged
 * through /auth/callback) — lets them set a new password directly.
 */
export function ResetPasswordForm() {
  const router = useRouter();
  const [mode, setMode] = useState<"loading" | "request" | "confirm">("loading");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => {
      setMode(data.session ? "confirm" : "request");
    });
  }, []);

  const requestForm = useForm<z.infer<typeof requestSchema>>({ resolver: zodResolver(requestSchema) });
  const confirmForm = useForm<z.infer<typeof confirmSchema>>({ resolver: zodResolver(confirmSchema) });

  async function onRequest(values: z.infer<typeof requestSchema>) {
    setSubmitting(true);
    const supabase = createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
      redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
    });
    setSubmitting(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Check your email for a password reset link.");
  }

  async function onConfirm(values: z.infer<typeof confirmSchema>) {
    setSubmitting(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: values.password });
    setSubmitting(false);

    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Password updated.");
    router.push("/dashboard");
  }

  if (mode === "loading") return null;

  if (mode === "confirm") {
    return (
      <form onSubmit={confirmForm.handleSubmit(onConfirm)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="password">New password</Label>
          <Input id="password" type="password" {...confirmForm.register("password")} />
          {confirmForm.formState.errors.password && (
            <p className="text-sm text-red-600">{confirmForm.formState.errors.password.message}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirmPassword">Confirm new password</Label>
          <Input id="confirmPassword" type="password" {...confirmForm.register("confirmPassword")} />
          {confirmForm.formState.errors.confirmPassword && (
            <p className="text-sm text-red-600">{confirmForm.formState.errors.confirmPassword.message}</p>
          )}
        </div>
        <Button type="submit" className="w-full" size="lg" disabled={submitting}>
          {submitting ? "Updating…" : "Update password"}
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={requestForm.handleSubmit(onRequest)} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" autoComplete="email" {...requestForm.register("email")} />
        {requestForm.formState.errors.email && (
          <p className="text-sm text-red-600">{requestForm.formState.errors.email.message}</p>
        )}
      </div>
      <Button type="submit" className="w-full" size="lg" disabled={submitting}>
        {submitting ? "Sending…" : "Send reset link"}
      </Button>
    </form>
  );
}
