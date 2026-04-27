import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ShoppingCart,
  ArrowLeft,
  ChevronRight,
  Ticket,
  User,
  Calendar,
  DollarSign,
  MapPin,
  CheckCircle,
  XCircle,
  RotateCcw,
  Edit2,
} from 'lucide-react';
import prisma from '@/lib/prisma';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { formatDate, formatPrice } from '@/lib/utils';
import { AdminOrderActions } from '@/components/AdminOrderActions';

interface Props {
  params: Promise<{
    id: string;
  }>;
}

export const metadata: Metadata = {
  title: '订单详情 - 管理后台',
  description: '查看订单详情',
};

type OrderStatus = 'PENDING' | 'PAID' | 'COMPLETED' | 'CANCELLED' | 'REFUNDED';

const statusConfig: Record<OrderStatus, { label: string; className: string }> = {
  PENDING: { label: '待支付', className: 'bg-yellow-100 text-yellow-800' },
  PAID: { label: '已支付', className: 'bg-green-100 text-green-800' },
  COMPLETED: { label: '已完成', className: 'bg-blue-100 text-blue-800' },
  CANCELLED: { label: '已取消', className: 'bg-gray-100 text-gray-800' },
  REFUNDED: { label: '已退款', className: 'bg-red-100 text-red-800' },
};



export default async function AdminOrderDetailPage(props: Props) {
  const params = await props.params;
  const session = await auth();

  if (!session || session.user?.role !== 'ADMIN') {
    redirect('/login');
  }

  const order = await prisma.order.findUnique({
    where: {
      id: params.id,
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
        },
      },
      event: {
        select: {
          id: true,
          title: true,
          slug: true,
          startDate: true,
          endDate: true,
          location: true,
          coverImage: true,
        },
      },
      tickets: {
        include: {
          seat: {
            include: {
              section: true,
            },
          },
        },
      },
      statusLogs: {
        orderBy: {
          createdAt: 'asc',
        },
        include: {
          operator: {
            select: {
              name: true,
            },
          },
        },
      },
      promoCode: {
        select: {
          code: true,
          discountType: true,
          discountValue: true,
        },
      },
    },
  });

  if (!order) {
    notFound();
  }

  const currentStatus = order.status as OrderStatus;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 页面头部 */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <ShoppingCart className="w-8 h-8 text-primary-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">订单详情</h1>
                <p className="text-sm text-gray-500 mt-1">
                  {order.orderNumber}
                </p>
              </div>
            </div>
            <span
              className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium ${
                statusConfig[currentStatus]?.className
              }`}
            >
              {statusConfig[currentStatus]?.label}
            </span>
          </div>
        </div>
      </div>

      {/* 面包屑导航 */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center space-x-2 text-sm">
          <Link href="/admin" className="text-gray-500 hover:text-gray-700">
            仪表盘
          </Link>
          <ChevronRight className="w-4 h-4 text-gray-400" />
          <Link href="/admin/orders" className="text-gray-500 hover:text-gray-700">
            订单管理
          </Link>
          <ChevronRight className="w-4 h-4 text-gray-400" />
          <span className="text-gray-900 font-medium">
            {order.orderNumber}
          </span>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 space-y-6">
        {/* 订单信息卡片 */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">订单信息</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">
                订单号
              </label>
              <p className="text-gray-900 font-mono">{order.orderNumber}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500 mb-1">
                下单时间
              </label>
              <p className="text-gray-900">{formatDate(order.createdAt)}</p>
            </div>
            {order.promoCode && (
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-500 mb-1">
                  优惠码
                </label>
                <div className="flex items-center space-x-2">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded bg-primary-100 text-primary-800 text-sm font-mono">
                    {order.promoCode.code}
                  </span>
                  <span className="text-sm text-gray-500">
                    ({order.promoCode.discountType === 'PERCENTAGE'
                      ? `${order.promoCode.discountValue}% 折扣`
                      : `减 ¥${order.promoCode.discountValue}`})
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 用户信息 */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">用户信息</h2>
          <div className="flex items-start space-x-4">
            <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
              <User className="w-6 h-6 text-gray-400" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">
                  姓名
                </label>
                <p className="text-gray-900">
                  {order.user?.name || '未命名用户'}
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">
                  邮箱
                </label>
                <p className="text-gray-900">{order.user?.email}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-500 mb-1">
                  手机号
                </label>
                <p className="text-gray-900">
                  {order.user?.phone || '未填写'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 活动信息 */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">活动信息</h2>
          {order.event && (
            <div>
              <Link
                href={`/events/${order.event.slug}`}
                className="text-lg font-medium text-gray-900 hover:text-primary-600 transition-colors"
              >
                {order.event.title}
              </Link>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <Calendar className="w-4 h-4 text-gray-400" />
                  <span>{formatDate(order.event.startDate)}</span>
                </div>
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <MapPin className="w-4 h-4 text-gray-400" />
                  <span>{order.event.location || '待定'}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 票信息 */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            票信息 ({order.tickets.length} 张)
          </h2>
          <div className="space-y-3">
            {order.tickets.map((ticket) => (
              <div
                key={ticket.id}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
              >
                <div className="flex items-center space-x-4">
                  <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center">
                    <Ticket className="w-5 h-5 text-primary-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">
                      {ticket.ticketNumber}
                    </p>
                    <p className="text-sm text-gray-500">
                      {ticket.seat?.section?.name} - {ticket.seat?.row}排{' '}
                      {ticket.seat?.number}座
                    </p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                    ticket.isUsed
                      ? 'bg-gray-100 text-gray-600'
                      : 'bg-green-100 text-green-800'
                  }`}
                >
                  {ticket.isUsed ? '已使用' : '未使用'}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 金额信息 */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">金额信息</h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">座位总价</span>
              <span className="text-gray-900">
                {formatPrice(order.totalAmount)}
              </span>
            </div>
            {order.discountAmount && Number(order.discountAmount) > 0 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-green-600">优惠金额</span>
                <span className="text-green-600">
                  - {formatPrice(order.discountAmount)}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between pt-3 border-t border-gray-200">
              <span className="font-medium text-gray-900">实付金额</span>
              <span className="text-xl font-bold text-primary-600">
                {formatPrice(order.finalAmount)}
              </span>
            </div>
          </div>
        </div>

        {/* 状态流转 */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">状态流转</h2>
          <div className="space-y-4">
            {order.statusLogs.map((log, index) => (
              <div key={log.id} className="flex items-start space-x-4">
                <div className="relative">
                  <div
                    className={`w-3 h-3 rounded-full ${
                      index === order.statusLogs.length - 1
                        ? 'bg-primary-500 ring-2 ring-primary-200'
                        : 'bg-gray-300'
                    }`}
                  />
                  {index < order.statusLogs.length - 1 && (
                    <div className="absolute top-3 left-1.5 w-0.5 h-8 bg-gray-200" />
                  )}
                </div>
                <div className="flex-1 pb-4">
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        statusConfig[log.status as OrderStatus]?.className
                      }`}
                    >
                      {statusConfig[log.status as OrderStatus]?.label}
                    </span>
                    <span className="text-sm text-gray-500">
                      {formatDate(log.createdAt)}
                    </span>
                  </div>
                  {log.operator && (
                    <p className="text-sm text-gray-500 mt-1">
                      操作人：{log.operator.name}
                    </p>
                  )}
                  {log.remark && (
                    <p className="text-sm text-gray-500 mt-1">
                      备注：{log.remark}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 操作按钮 */}
        <div className="flex items-center justify-between">
          <Link
            href="/admin/orders"
            className="inline-flex items-center px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            返回列表
          </Link>

          <AdminOrderActions
            orderId={order.id}
            currentStatus={currentStatus}
          />
        </div>
      </div>
    </div>
  );
}
