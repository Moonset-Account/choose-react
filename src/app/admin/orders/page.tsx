import { Metadata } from 'next';
import Link from 'next/link';
import {
  ShoppingCart,
  Eye,
  Edit,
  ChevronRight,
  Search,
  Filter,
  Ticket,
  User,
  Calendar,
  DollarSign,
  MoreHorizontal,
} from 'lucide-react';
import prisma from '@/lib/prisma';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { formatDate, formatPrice } from '@/lib/utils';

export const metadata: Metadata = {
  title: '订单管理 - 管理后台',
  description: '管理系统订单',
};

type OrderStatus = 'PENDING' | 'PAID' | 'COMPLETED' | 'CANCELLED' | 'REFUNDED';

const statusConfig: Record<OrderStatus, { label: string; className: string }> = {
  PENDING: { label: '待支付', className: 'bg-yellow-100 text-yellow-800' },
  PAID: { label: '已支付', className: 'bg-green-100 text-green-800' },
  COMPLETED: { label: '已完成', className: 'bg-blue-100 text-blue-800' },
  CANCELLED: { label: '已取消', className: 'bg-gray-100 text-gray-800' },
  REFUNDED: { label: '已退款', className: 'bg-red-100 text-red-800' },
};

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; search?: string }>;
}) {
  const session = await auth();

  if (!session || session.user?.role !== 'ADMIN') {
    redirect('/login');
  }

  const params = await searchParams;
  const statusFilter = params.status as OrderStatus | undefined;
  const searchQuery = params.search;

  const whereClause: any = {};
  if (statusFilter) {
    whereClause.status = statusFilter;
  }
  if (searchQuery) {
    whereClause.OR = [
      { orderNumber: { contains: searchQuery, mode: 'insensitive' } },
      { user: { name: { contains: searchQuery, mode: 'insensitive' } } },
      { user: { email: { contains: searchQuery, mode: 'insensitive' } } },
      { event: { title: { contains: searchQuery, mode: 'insensitive' } } },
    ];
  }

  const orders = await prisma.order.findMany({
    where: whereClause,
    orderBy: {
      createdAt: 'desc',
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      event: {
        select: {
          id: true,
          title: true,
          slug: true,
          startDate: true,
          location: true,
        },
      },
      _count: {
        select: {
          tickets: true,
        },
      },
    },
    take: 50,
  });

  const stats = await prisma.order.groupBy({
    by: ['status'],
    _count: {
      id: true,
    },
  });

  const statsMap = stats.reduce((acc, stat) => {
    acc[stat.status as OrderStatus] = stat._count.id;
    return acc;
  }, {} as Partial<Record<OrderStatus, number>>);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 页面头部 */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center space-x-3">
            <ShoppingCart className="w-8 h-8 text-primary-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">订单管理</h1>
              <p className="text-sm text-gray-500 mt-1">
                管理系统中的所有订单
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 面包屑导航 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center space-x-2 text-sm">
          <Link href="/admin" className="text-gray-500 hover:text-gray-700">
            仪表盘
          </Link>
          <ChevronRight className="w-4 h-4 text-gray-400" />
          <span className="text-gray-900 font-medium">订单管理</span>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {Object.entries(statusConfig).map(([status, config]) => (
            <Link
              key={status}
              href={`/admin/orders?status=${status}`}
              className={`bg-white rounded-xl shadow-sm p-4 hover:shadow-md transition-shadow ${
                statusFilter === status
                  ? 'ring-2 ring-primary-500'
                  : ''
              }`}
            >
              <p className="text-sm text-gray-500">{config.label}</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {statsMap[status as OrderStatus] || 0}
              </p>
            </Link>
          ))}
        </div>
      </div>

      {/* 搜索和筛选 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="搜索订单号、用户、活动..."
                defaultValue={searchQuery}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
              />
            </div>
            {statusFilter && (
              <Link
                href="/admin/orders"
                className="inline-flex items-center px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
              >
                清除筛选
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* 订单列表 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        {orders.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              暂无订单
            </h3>
            <p className="text-gray-500">
              {searchQuery || statusFilter
                ? '没有找到符合条件的订单'
                : '系统中暂无订单记录'}
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      订单信息
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      用户
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      活动
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      金额
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      状态
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      创建时间
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      操作
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div>
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="font-medium text-gray-900 hover:text-primary-600 transition-colors"
                          >
                            {order.orderNumber}
                          </Link>
                          <div className="flex items-center space-x-4 mt-1 text-sm text-gray-500">
                            <span className="flex items-center space-x-1">
                              <Ticket className="w-4 h-4" />
                              <span>{order._count.tickets} 张票</span>
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center space-x-3">
                          <div className="w-9 h-9 bg-gray-200 rounded-full flex items-center justify-center flex-shrink-0">
                            <User className="w-5 h-5 text-gray-400" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {order.user?.name || '未命名用户'}
                            </p>
                            <p className="text-xs text-gray-500">
                              {order.user?.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="max-w-xs">
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {order.event?.title}
                          </p>
                          <div className="flex items-center space-x-2 mt-1">
                            <Calendar className="w-3.5 h-3.5 text-gray-400" />
                            <span className="text-xs text-gray-500">
                              {order.event?.startDate
                                ? formatDate(order.event.startDate)
                                : '待定'}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-bold text-gray-900">
                          {formatPrice(order.totalAmount)}
                        </div>
                        {order.discountAmount && Number(order.discountAmount) > 0 && (
                          <div className="text-xs text-green-600">
                            优惠 {formatPrice(order.discountAmount)}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            statusConfig[order.status as OrderStatus]?.className
                          }`}
                        >
                          {statusConfig[order.status as OrderStatus]?.label}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {formatDate(order.createdAt)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end space-x-2">
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                            title="查看详情"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="编辑状态"
                          >
                            <Edit className="w-4 h-4" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
