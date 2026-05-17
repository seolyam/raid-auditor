import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Roster Collision Auditor — WotLK Raid Manager",
  description:
    "Cross-reference Raid-Helper sign-ups across multiple WotLK 3.3.5a events to detect roster collisions before raid time.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full flex flex-col bg-background text-foreground" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
