import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import {
  Calendar,
  Edit,
  Save,
  ArrowLeft,
  MapPin,
  Clock,
  Image as ImageIcon,
  FileText,
  ChevronRight,
  Users,
  Ticket,
  Plus,
  Trash2,
  DollarSign,
  Settings,
} from 'lucide-react';
import prisma from '@/lib/prisma';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { formatDate, formatPrice } from '@/lib/utils';

interface Props {
  params: Promise<{
    id: string;
  }>;
}

export const metadata: Metadata = {
  title: '活动编辑 - 管理后台',
  description: '编辑活动信息',
};

export default async function AdminEventEditPage(props: Props) {
  const params = await props.params;
  const session = await auth();

  if (!session || session.user?.role !== 'ADMIN') {
    redirect('/login');
  }

  const event = await prisma.event.findUnique({
    where: {
      id: params.id,
    },
    include: {
      seatSections: {
        include: {
          _count: {
            select: { seats: true },
          },
        },
        orderBy: {
          price: 'asc',
        },
      },
      _count: {
        select: {
          orders: true,
        },
      },
    },
  });

  if (!event) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 页面头部 */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Calendar className="w-8 h-8 text-primary-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">编辑活动</h1>
                <p className="text-sm text-gray-500 mt-1">
                  {event.title}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Link
                href={`/events/${event.slug}`}
                target="_blank"
                className="inline-flex items-center px-4 py-2 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
              >
                <ImageIcon className="w-5 h-5 mr-2" />
                预览
              </Link>
              <span
                className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium ${
                  event.isPublished
                    ? 'bg-green-100 text-green-800'
                    : 'bg-yellow-100 text-yellow-800'
                }`}
              >
                {event.isPublished ? '已发布' : '草稿'}
              </span>
            </div>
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
          <Link href="/admin/events" className="text-gray-500 hover:text-gray-700">
            活动管理
          </Link>
          <ChevronRight className="w-4 h-4 text-gray-400" />
          <span className="text-gray-900 font-medium truncate max-w-xs">
            {event.title}
          </span>
        </div>
      </div>

      {/* 统计卡片 */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl shadow-sm p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">总座位数</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {event.totalSeats}
                </p>
              </div>
              <div className="w-12 h-12 bg-primary-100 rounded-full flex items-center justify-center">
                <Users className="w-6 h-6 text-primary-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">订单数量</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {event._count.orders}
                </p>
              </div>
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                <Ticket className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">总座位数</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">
                  {event.totalSeats}
                </p>
              </div>
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 表单区域 */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-8 space-y-6">
        {/* 基本信息 */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-2">
              <FileText className="w-5 h-5 text-primary-600" />
              <h2 className="text-lg font-semibold text-gray-900">基本信息</h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                活动名称
              </label>
              <div className="px-4 py-3 bg-gray-50 rounded-lg text-gray-900">
                {event.title}
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                活动链接
              </label>
              <div className="flex items-center">
                <span className="px-3 py-3 bg-gray-50 border border-r-0 border-gray-200 rounded-l-lg text-gray-500 text-sm">
                  /events/
                </span>
                <div className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-r-lg text-gray-900">
                  {event.slug}
                </div>
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                活动描述
              </label>
              <div className="px-4 py-3 bg-gray-50 rounded-lg text-gray-700 min-h-24 whitespace-pre-wrap">
                {event.description || '暂无描述'}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                开始时间
              </label>
              <div className="px-4 py-3 bg-gray-50 rounded-lg text-gray-900">
                {formatDate(event.startDate)}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                结束时间
              </label>
              <div className="px-4 py-3 bg-gray-50 rounded-lg text-gray-900">
                {formatDate(event.endDate)}
              </div>
            </div>

            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                活动地点
              </label>
              <div className="flex items-center px-4 py-3 bg-gray-50 rounded-lg">
                <MapPin className="w-5 h-5 text-gray-400 mr-2" />
                <span className="text-gray-900">{event.location || '待定'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* 座位区域 */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center space-x-2">
              <Settings className="w-5 h-5 text-primary-600" />
              <h2 className="text-lg font-semibold text-gray-900">座位区域</h2>
            </div>
            <button className="inline-flex items-center px-3 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 transition-colors">
              <Plus className="w-4 h-4 mr-1.5" />
              添加区域
            </button>
          </div>

          {event.seatSections.length === 0 ? (
            <div className="text-center py-12">
              <Settings className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">暂无座位区域</p>
              <p className="text-sm text-gray-400 mt-1">
                点击"添加区域"创建第一个座位区域
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {event.seatSections.map((section) => (
                <div
                  key={section.id}
                  className="border border-gray-200 rounded-xl p-5 hover:border-primary-300 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start space-x-4">
                      <div
                        className="w-12 h-12 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: section.color || '#e5e7eb' }}
                      >
                        <Users className="w-6 h-6" style={{ color: section.color ? '#ffffff' : '#6b7280' }} />
                      </div>
                      <div>
                        <div className="flex items-center space-x-3">
                          <h3 className="font-medium text-gray-900">
                            {section.name}
                          </h3>
                          <span className="text-lg font-bold text-primary-600">
                            {formatPrice(section.price)}
                          </span>
                        </div>
                        {section.description && (
                          <p className="text-sm text-gray-500 mt-1">
                            {section.description}
                          </p>
                        )}
                        <div className="flex items-center space-x-4 mt-3 text-sm">
                          <span className="text-gray-500">
                            总座位数：{section.totalSeats} 座
                          </span>
                          <span className="text-gray-500">
                            已创建座位：{section._count.seats} 个
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 操作按钮 */}
        <div className="flex items-center justify-between">
          <Link
            href="/admin/events"
            className="inline-flex items-center px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            返回列表
          </Link>

          <div className="flex items-center space-x-3">
            <button className="inline-flex items-center px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors">
              <Edit className="w-5 h-5 mr-2" />
              编辑活动
            </button>
            <button className="inline-flex items-center px-6 py-2.5 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 transition-colors">
              {event.isPublished ? '取消发布' : '发布活动'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
