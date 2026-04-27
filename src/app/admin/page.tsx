import { Metadata } from 'next';
import Link from 'next/link';
import {
  LayoutDashboard,
  Calendar,
  Users,
  Ticket,
  Tag,
  Settings,
  ChevronRight,
  TrendingUp,
  DollarSign,
  Clock,
  Activity,
} from 'lucide-react';
import prisma from '@/lib/prisma';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: '管理后台 - 选座通',
  description: '活动报名与在线选座系统管理后台',
};

const menuItems = [
  {
    href: '/admin',
    label: '仪表盘',
    icon: LayoutDashboard,
    description: '查看系统概览和统计数据',
  },
  {
    href: '/admin/events',
    label: '活动管理',
    icon: Calendar,
    description: '创建和管理活动信息',
  },
  {
    href: '/admin/orders',
    label: '订单管理',
    icon: Ticket,
    description: '查看和管理所有订单',
  },
  {
    href: '/admin/users',
    label: '用户管理',
    icon: Users,
    description: '管理系统用户',
  },
  {
    href: '/admin/promo-codes',
    label: '优惠码管理',
    icon: Tag,
    description: '创建和管理优惠码',
  },
  {
    href: '/admin/settings',
    label: '系统设置',
    icon: Settings,
    description: '配置系统参数',
  },
];

export default async function AdminDashboardPage() {
  const session = await auth();

  if (!session || session.user?.role !== 'ADMIN') {
    redirect('/login');
  }

  // 获取统计数据
  const [totalEvents, totalOrders, totalUsers, totalRevenue] =
    await Promise.all([
      prisma.event.count(),
      prisma.order.count({
        where: {
          status: { in: ['PAID', 'COMPLETED'] },
        },
      }),
      prisma.user.count(),
      prisma.order.aggregate({
        where: {
          status: { in: ['PAID', 'COMPLETED'] },
        },
        _sum: {
          finalAmount: true,
        },
      }),
    ]);

  // 获取最近订单
  const recentOrders = await prisma.order.findMany({
    take: 5,
    orderBy: {
      createdAt: 'desc',
    },
    include: {
      event: {
        select: {
          id: true,
          title: true,
        },
      },
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  // 获取即将开始的活动
  const upcomingEvents = await prisma.event.findMany({
    take: 5,
    where: {
      startDate: {
        gte: new Date(),
      },
      isPublished: true,
    },
    orderBy: {
      startDate: 'asc',
    },
  });

  const stats = [
    {
      label: '总活动数',
      value: totalEvents,
      icon: Calendar,
      color: 'bg-blue-500',
      trend: '+2 本月',
    },
    {
      label: '已完成订单',
      value: totalOrders,
      icon: Ticket,
      color: 'bg-green-500',
      trend: '+15 本月',
    },
    {
      label: '总用户数',
      value: totalUsers,
      icon: Users,
      color: 'bg-purple-500',
      trend: '+8 本月',
    },
    {
      label: '总收入',
      value: `¥${(totalRevenue._sum.finalAmount || 0).toFixed(2)}`,
      icon: DollarSign,
      color: 'bg-orange-500',
      trend: '+25% 本月',
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 页面头部 */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center space-x-3">
            <LayoutDashboard className="w-8 h-8 text-primary-600" />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">管理后台</h1>
              <p className="text-sm text-gray-500 mt-1">
                欢迎回来，{session.user?.name || session.user?.email}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* 统计卡片 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="bg-white rounded-xl shadow-sm p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500 mb-1">{stat.label}</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {stat.value}
                  </p>
                  <p className="text-xs text-green-600 mt-1 flex items-center">
                    <TrendingUp className="w-3 h-3 mr-1" />
                    {stat.trend}
                  </p>
                </div>
                <div className={`p-3 rounded-lg ${stat.color}`}>
                  <stat.icon className="w-6 h-6 text-white" />
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* 快捷入口 */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            快捷功能
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {menuItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="bg-white rounded-xl shadow-sm p-5 hover:shadow-md hover:border-primary-200 border border-transparent transition-all group"
              >
                <div className="flex items-start space-x-4">
                  <div className="p-2 bg-primary-50 rounded-lg group-hover:bg-primary-100 transition-colors">
                    <item.icon className="w-6 h-6 text-primary-600" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h3 className="font-medium text-gray-900 group-hover:text-primary-600 transition-colors">
                        {item.label}
                      </h3>
                      <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-primary-500 transition-colors" />
                    </div>
                    <p className="text-sm text-gray-500 mt-1">
                      {item.description}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* 最近订单和即将开始的活动 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* 最近订单 */}
          <div className="bg-white rounded-xl shadow-sm">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Ticket className="w-5 h-5 text-primary-600" />
                  <h2 className="text-lg font-semibold text-gray-900">
                    最近订单
                  </h2>
                </div>
                <Link
                  href="/admin/orders"
                  className="text-sm text-primary-600 hover:text-primary-700 flex items-center"
                >
                  查看全部
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Link>
              </div>
            </div>
            <div className="p-6">
              {recentOrders.length === 0 ? (
                <div className="text-center py-8">
                  <Ticket className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">暂无订单记录</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {recentOrders.map((order) => (
                    <Link
                      key={order.id}
                      href={`/orders/${order.id}`}
                      className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
                          <Ticket className="w-5 h-5 text-primary-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {order.orderNumber}
                          </p>
                          <p className="text-xs text-gray-500">
                            {order.event?.title || '活动已下架'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">
                          ¥{Number(order.finalAmount).toFixed(2)}
                        </p>
                        <p className="text-xs text-gray-500">
                          {order.status === 'PENDING'
                            ? '待支付'
                            : order.status === 'PAID'
                            ? '已支付'
                            : order.status === 'COMPLETED'
                            ? '已完成'
                            : order.status}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 即将开始的活动 */}
          <div className="bg-white rounded-xl shadow-sm">
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Calendar className="w-5 h-5 text-primary-600" />
                  <h2 className="text-lg font-semibold text-gray-900">
                    即将开始的活动
                  </h2>
                </div>
                <Link
                  href="/admin/events"
                  className="text-sm text-primary-600 hover:text-primary-700 flex items-center"
                >
                  管理活动
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Link>
              </div>
            </div>
            <div className="p-6">
              {upcomingEvents.length === 0 ? (
                <div className="text-center py-8">
                  <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500">暂无即将开始的活动</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {upcomingEvents.map((event) => (
                    <Link
                      key={event.id}
                      href={`/admin/events/${event.id}`}
                      className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-primary-50 rounded-lg flex items-center justify-center">
                          <Clock className="w-5 h-5 text-primary-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {event.title}
                          </p>
                          <p className="text-xs text-gray-500 flex items-center">
                            <Activity className="w-3 h-3 mr-1" />
                            {event.location || '待定'}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">开始时间</p>
                        <p className="text-sm font-medium text-gray-900">
                          {new Date(event.startDate).toLocaleDateString('zh-CN')}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
