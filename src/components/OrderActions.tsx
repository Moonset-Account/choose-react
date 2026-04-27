'use client';

import { useState } from 'react';
import { CreditCard, XCircle, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface OrderActionsProps {
  orderId: string;
  status: string;
}

export function OrderActions({ orderId, status }: OrderActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  if (status !== 'PENDING') {
    return null;
  }

  const handlePayment = async () => {
    setLoading('payment');
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        router.refresh();
      } else {
        const error = await response.json();
        alert(error.error || '支付失败');
      }
    } catch (error) {
      console.error('支付失败:', error);
      alert('支付失败，请稍后重试');
    } finally {
      setLoading(null);
    }
  };

  const handleCancel = async () => {
    if (!confirm('确定要取消这个订单吗？')) {
      return;
    }

    setLoading('cancel');
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'CANCELLED',
          note: '用户取消订单',
        }),
      });

      if (response.ok) {
        router.refresh();
      } else {
        const error = await response.json();
        alert(error.error || '取消订单失败');
      }
    } catch (error) {
      console.error('取消订单失败:', error);
      alert('取消订单失败，请稍后重试');
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex items-center space-x-3">
      <button
        onClick={handlePayment}
        disabled={loading !== null}
        className="px-6 py-2 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading === 'payment' ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <CreditCard className="w-4 h-4" />
        )}
        <span>立即支付</span>
      </button>
      <button
        onClick={handleCancel}
        disabled={loading !== null}
        className="px-6 py-2 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors flex items-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading === 'cancel' ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <XCircle className="w-4 h-4" />
        )}
        <span>取消订单</span>
      </button>
    </div>
  );
}
