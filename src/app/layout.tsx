import type { Metadata } from "next";
import Link from "next/link";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { SignOutButton } from "@/shared/actor/components/sign-out-button";
import { auth } from "@/auth";

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Evolui Finance",
  description: "Gestão financeira estratégica para escritórios de advocacia.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  return (
    <html lang="pt-BR" className={`${inter.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <header className="flex items-center justify-between border-b bg-primary px-4 py-2 text-primary-foreground">
          <span className="font-semibold tracking-tight">Evolui Finance</span>
          {session?.user && (
            <div className="flex items-center gap-3 text-sm">
              <Link href="/account" className="hover:underline">
                {session.user.name}
              </Link>
              <SignOutButton />
            </div>
          )}
        </header>
        <div className="flex-1">{children}</div>
        <Toaster />
      </body>
    </html>
  );
}
