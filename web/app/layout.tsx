import "./style.css";
import type { ReactNode } from "react";
export const metadata = {
  title: "Fleettrack | Engineering demo",
  description: "Local portfolio sandbox",
};
export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
