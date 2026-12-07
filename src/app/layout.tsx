import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Forge — Build with intelligence",
  description: "A focused AI development workspace. Bring your own model, build, and ship.",
  applicationName: "Forge",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}