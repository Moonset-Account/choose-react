'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Ticket,
  Calendar,
  MapPin,
  Clock,
  CheckCircle,
  ChevronRight,
  History,
  Tag,
} from 'lucide-react';
import { formatDate, formatPrice } from '@/lib/utils';

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  totalAmount: number;
  discountAmount: number;
  finalAmount: number;
  createdAt: string;
  event: {
    id: string;
    title: string;
    slug: string;
    coverImage: string | null;
    location: string | null;
    startDate: string;
  } | null;
  seats: {
    id: string;
    row: string;
    number: number;
    section: {
      id: string;
      name: string;
      price: number;
    };
  }[];
  promoCode: {
    id: string;
    code: string;
  } | null;
};

function getStatusBadge(status: string) {
  const statusMap: Record<string, { label: string; color: string }> = {
    PENDING: {
      label: '待支付',
      color: 'bg-yellow-100 text-yellow-800',
    },
    PAID: {
      label: '已支付',
      color: 'bg-green-100 text-green-800',
    },
    COMPLETED: {
      label: '已完成',
      color: 'bg-blue-100 text-blue-800',
    },
    CANCELLED: {
      label: '已取消',
      color: 'bg-gray-100 text-gray-800',
    },
    REFUNDED: {
      label: '已退款',
      color: 'bg-red-100 text-red-800',
    },
  };

  return statusMap[status] || { label: status, color: 'bg-gray-100 text-gray-800' };
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const params = new URLSearchParams();
        if (filter !== 'all') {
          params.append('status', filter);
        }

        const response = await fetch(`/api/orders?${params.toString()}`);
        const data = await response.json();

        if (response.ok) {
          setOrders(data.orders || []);
        } else {
          console.error('获取订单失败:', data.error);
        }
      } catch (error) {
        console.error('获取订单失败:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, [filter]);

  const filters = [
    { value: 'all', label: '全部' },
    { value: 'PENDING', label: '待支付' },
    { value: 'PAID', label: '已支付' },
    { value: 'COMPLETED', label: '已完成' },
    { value: 'CANCELLED', label: '已取消' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 页面标题 */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex items-center space-x-3">
            <History className="w-8 h-8 text-primary-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">我的订单</h1>
              <p className="text-sm text-gray-500 mt-1">
                查看您的所有活动订单
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 筛选器 */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-1 overflow-x-auto py-4">
            {filters.map((f) => (
              <button
                key={f.value}
                onClick={() => setFilter(f.value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                  filter === f.value
                    ? 'bg-primary-100 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 订单列表 */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="text-center py-16">
            <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">加载订单中...</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="text-center py-16">
            <Ticket className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              暂无订单
            </h3>
            <p className="text-gray-500 mb-6">
              {filter !== 'all'
                ? '该筛选条件下没有订单'
                : '您还没有任何订单记录'}
            </p>
            <Link
              href="/"
              className="inline-flex items-center px-6 py-3 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 transition-colors"
            >
              浏览活动
              <ChevronRight className="w-4 h-4 ml-1" />
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const statusBadge = getStatusBadge(order.status);
              return (
                <Link
                  key={order.id}
                  href={`/orders/${order.id}`}
                  className="block bg-white rounded-xl shadow-sm hover:shadow-md transition-shadow"
                >
                  {/* 订单头部 */}
                  <div className="p-6 border-b border-gray-100">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-3">
                        <span className="text-sm text-gray-500">
                          订单号: {order.orderNumber}
                        </span>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge.color}`}
                        >
                          {statusBadge.label}
                        </span>
                      </div>
                      <div className="flex items-center text-primary-600">
                        <span className="text-sm font-medium">查看详情</span>
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </div>
                    </div>
                    <p className="text-xs text-gray-400">
                      创建于 {formatDate(order.createdAt)}
                    </p>
                  </div>

                  {/* 活动信息 */}
                  <div className="p-6">
                    <div className="flex items-start space-x-4">
                      {/* 活动封面 */}
                      <div className="relative w-24 h-16 rounded-lg overflow-hidden flex-shrink-0">
                        {order.event?.coverImage ? (
                          <Image
                            src={order.event.coverImage}
                            alt={order.event.title}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full bg-gradient-to-r from-primary-400 to-primary-600 flex items-center justify-center">
                            <Ticket className="w-6 h-6 text-white opacity-50" />
                          </div>
                        )}
                      </div>

                      {/* 活动信息 */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-gray-900 mb-2 truncate">
                          {order.event?.title || '活动已下架'}
                        </h3>
                        <div className="space-y-1 text-sm text-gray-600">
                          {order.event?.startDate && (
                            <div className="flex items-center space-x-2">
                              <Calendar className="w-4 h-4 text-primary-500 flex-shrink-0" />
                              <span className="truncate">
                                {formatDate(order.event.startDate)}
                              </span>
                            </div>
                          )}
                          {order.event?.location && (
                            <div className="flex items-center space-x-2">
                              <MapPin className="w-4 h-4 text-primary-500 flex-shrink-0" />
                              <span className="truncate">
                                {order.event.location}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* 座位信息 */}
                    {order.seats.length > 0 && (
                      <div className="mt-4 pt-4 border-t border-gray-100">
                        <div className="flex items-center space-x-2 mb-2">
                          <Ticket className="w-4 h-4 text-primary-500" />
                          <span className="text-sm text-gray-600">
                            座位 ({order.seats.length} 座)
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {order.seats.map((seat) => (
                            <span
                              key={seat.id}
                              className="inline-flex items-center px-2 py-1 bg-gray-100 rounded text-xs text-gray-700"
                            >
                              {seat.section.name} {seat.row}排{seat.number}座
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 价格信息 */}
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          {order.promoCode && (
                            <div className="flex items-center space-x-1 text-sm text-green-600">
                              <Tag className="w-4 h-4" />
                              <span>优惠码: {order.promoCode.code}</span>
                            </div>
                          )}
                        </div>
                        <div className="text-right">
                          {order.discountAmount > 0 && (
                            <div className="text-sm text-gray-500">
                              原价 {formatPrice(order.totalAmount)} - 优惠{' '}
                              {formatPrice(order.discountAmount)}
                            </div>
                          )}
                          <div className="text-lg font-bold text-primary-600">
                            {formatPrice(order.finalAmount)}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
