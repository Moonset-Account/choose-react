'use client';

import { useState } from 'react';
import {
  CheckCircle,
  XCircle,
  RotateCcw,
  Loader2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';

type OrderStatus = 'PENDING' | 'PAID' | 'COMPLETED' | 'CANCELLED' | 'REFUNDED';

interface AdminOrderActionsProps {
  orderId: string;
  currentStatus: OrderStatus;
}

const statusConfig: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ['PAID', 'CANCELLED'],
  PAID: ['COMPLETED', 'REFUNDED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
  REFUNDED: [],
};

const transitionLabels: Partial<Record<OrderStatus, string>> = {
  PAID: '确认收款',
  COMPLETED: '标记完成',
  CANCELLED: '取消订单',
  REFUNDED: '退款',
};

const transitionNotes: Partial<Record<OrderStatus, string>> = {
  PAID: '管理员确认收款',
  COMPLETED: '管理员标记订单完成',
  CANCELLED: '管理员取消订单',
  REFUNDED: '管理员执行退款',
};

export function AdminOrderActions({ orderId, currentStatus }: AdminOrderActionsProps) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  const nextStatuses = statusConfig[currentStatus] || [];

  const handleStatusChange = async (nextStatus: OrderStatus) => {
    const confirmMessage =
      nextStatus === 'CANCELLED'
        ? '确定要取消这个订单吗？这将释放所有已预订的座位。'
        : nextStatus === 'REFUNDED'
        ? '确定要对这个订单执行退款操作吗？'
        : `确定要将订单状态变更为"${transitionLabels[nextStatus] || nextStatus}"吗？`;

    if (!confirm(confirmMessage)) {
      return;
    }

    setLoading(nextStatus);
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: nextStatus,
          note: transitionNotes[nextStatus] || `订单状态变更为: ${nextStatus}`,
        }),
      });

      if (response.ok) {
        router.refresh();
      } else {
        const error = await response.json();
        alert(error.error || '操作失败');
      }
    } catch (error) {
      console.error('状态变更失败:', error);
      alert('操作失败，请稍后重试');
    } finally {
      setLoading(null);
    }
  };

  if (nextStatuses.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center space-x-3">
      {nextStatuses.map((nextStatus) => {
        const isDangerous = nextStatus === 'CANCELLED' || nextStatus === 'REFUNDED';
        const isLoading = loading === nextStatus;

        return (
          <button
            key={nextStatus}
            onClick={() => handleStatusChange(nextStatus)}
            disabled={loading !== null}
            className={`inline-flex items-center px-4 py-2.5 font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
              isDangerous
                ? 'border border-red-300 text-red-700 hover:bg-red-50'
                : 'bg-primary-600 text-white hover:bg-primary-700'
            }`}
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
            ) : (
              <>
                {nextStatus === 'PAID' && (
                  <CheckCircle className="w-5 h-5 mr-2" />
                )}
                {nextStatus === 'COMPLETED' && (
                  <CheckCircle className="w-5 h-5 mr-2" />
                )}
                {nextStatus === 'CANCELLED' && (
                  <XCircle className="w-5 h-5 mr-2" />
                )}
                {nextStatus === 'REFUNDED' && (
                  <RotateCcw className="w-5 h-5 mr-2" />
                )}
              </>
            )}
            {transitionLabels[nextStatus] || nextStatus}
          </button>
        );
      })}
    </div>
  );
}
