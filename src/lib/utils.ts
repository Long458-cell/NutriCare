import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format số với separator hàng nghìn */
export function formatNumber(num: number, decimals = 0): string {
  return num.toLocaleString("vi-VN", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** Format ngày theo kiểu Việt Nam */
export function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** Format ngày ngắn gọn cho biểu đồ */
export function formatShortDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
  });
}

/** Lấy ngày hôm nay dạng YYYY-MM-DD */
export function getTodayISO(): string {
  return new Date().toISOString().split("T")[0];
}
