import React from "react";

export const metadata = {
  title: "Danilov Booking MVP",
  description: "Booking requests with SMS approval",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
