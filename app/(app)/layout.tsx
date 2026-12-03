"use client";

import AuthGate from "@/components/AuthGate";
import { DataProvider } from "@/components/DataProvider";
import Shell from "@/components/Shell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <DataProvider>
        <Shell>{children}</Shell>
      </DataProvider>
    </AuthGate>
  );
}
