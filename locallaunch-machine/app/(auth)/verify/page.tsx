import type { Metadata } from "next";
import { MailCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export const metadata: Metadata = { title: "Check your email" };

export default function VerifyPage() {
  return (
    <Card>
      <CardHeader className="items-center text-center">
        <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-brand-100 text-brand-700">
          <MailCheck className="h-6 w-6" />
        </div>
        <CardTitle className="text-xl">Check your email</CardTitle>
        <CardDescription>
          We sent you a confirmation link. Click it to finish creating your account.
        </CardDescription>
      </CardHeader>
      <CardContent className="text-center text-sm text-slate-500">
        Didn&apos;t get it? Check spam, or try registering again in a minute.
      </CardContent>
    </Card>
  );
}
