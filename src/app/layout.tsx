import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Fishing school (site in progress)",
  description: "Fishing and boating classes on Tampa Bay.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
