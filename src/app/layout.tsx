import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin", "vietnamese"] });

export const metadata: Metadata = {
  title: "NutriCare - Hệ thống Hỗ trợ Dinh dưỡng & Theo dõi Chỉ số Cơ thể",
  description:
    "Ứng dụng giúp bạn theo dõi chỉ số cơ thể, tính toán BMI/BMR/TDEE, gợi ý thực đơn dinh dưỡng phù hợp mục tiêu sức khỏe.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <body className={`${inter.className} antialiased`}>{children}</body>
    </html>
  );
}
