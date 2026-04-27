import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format } from 'date-fns';
import QRCode from 'qrcode';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string) {
  return format(new Date(date), 'yyyy年MM月dd日 HH:mm');
}

export function formatPrice(price: number | bigint | string | { toString: () => string }) {
  return `¥${Number(price).toFixed(2)}`;
}

export function generateOrderNumber() {
  const timestamp = Date.now().toString();
  const random = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, '0');
  return `ORD${timestamp}${random}`;
}

export function generateTicketNumber() {
  const timestamp = Date.now().toString();
  const random = Math.floor(Math.random() * 1000000)
    .toString()
    .padStart(6, '0');
  return `TKT${timestamp}${random}`;
}

export async function generateQRCode(data: string) {
  try {
    return await QRCode.toDataURL(data, {
      width: 256,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#ffffff',
      },
    });
  } catch (error) {
    console.error('生成二维码失败:', error);
    return null;
  }
}

export function calculateDiscount(
  orderAmount: number,
  promoCode: {
    discountType: string;
    discountValue: number;
    minOrderAmount: number;
  }
) {
  if (orderAmount < promoCode.minOrderAmount) {
    return 0;
  }

  if (promoCode.discountType === 'FIXED') {
    return Math.min(promoCode.discountValue, orderAmount);
  } else if (promoCode.discountType === 'PERCENTAGE') {
    return (orderAmount * promoCode.discountValue) / 100;
  }

  return 0;
}
