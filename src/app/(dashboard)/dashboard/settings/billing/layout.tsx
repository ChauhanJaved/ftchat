import { redirect } from "next/navigation";
import { appMode } from "@/config/app-mode";

export default function BillingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (!appMode.features.billing) {
    redirect("/dashboard");
  }

  return <>{children}</>;
}
