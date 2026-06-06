import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TONIGHT | Hamburg Event Agent",
  description:
    "A voice-first AI event assistant for finding relevant Hamburg events.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
