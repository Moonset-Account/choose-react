import { Metadata } from 'next';
import Link from 'next/link';
import {
  Tag,
  ChevronRight,
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  DollarSign,
  Percent,
  Calendar,
  Users,
} from 'lucide-react';
import prisma from '@/lib/prisma';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { formatDate, formatPrice } from '@/lib/utils';

export const metadata: Metadata = {
  title: '优惠码管理 - 管理后台',
  description: '管理系统优惠码',
};

export default async function AdminPromoCodesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>;
}) {
  const session = await auth();

  if (!session || session.user?.role !== 'ADMIN') {
    redirect('/login');
  }

  const params = await searchParams;
  const searchQuery = params.search;

  const whereClause: any = {};
  if (searchQuery) {
    whereClause.OR = [
      { code: { contains: searchQuery, mode: 'insensitive' } },
      { description: { contains: searchQuery, mode: 'insensitive' } },
    ];
  }

  const promoCodes = await prisma.promoCode.findMany({
    where: whereClause,
    orderBy: {
      createdAt: 'desc',
    },
    include: {
      _count: {
        select: {
          orders: true,
        },
      },
    },
  });

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 页面头部 */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Tag className="w-8 h-8 text-primary-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">优惠码管理</h1>
                <p className="text-sm text-gray-500 mt-1">
                  管理系统中的所有优惠码
                </p>
              </div>
            </div>
            <button className="inline-flex items-center px-4 py-2 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 transition-colors">
              <Plus className="w-5 h-5 mr-2" />
              新建优惠码
            </button>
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
          <span className="text-gray-900 font-medium">优惠码管理</span>
        </div>
      </div>

      {/* 搜索 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6">
        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="搜索优惠码..."
                defaultValue={searchQuery}
                className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 优惠码列表 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        {promoCodes.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center">
            <Tag className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              暂无优惠码
            </h3>
            <p className="text-gray-500 mb-6">
              {searchQuery
                ? '没有找到符合条件的优惠码'
                : '点击"新建优惠码"创建第一个优惠码'}
            </p>
            <button className="inline-flex items-center px-4 py-2 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 transition-colors">
              <Plus className="w-5 h-5 mr-2" />
              新建优惠码
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {promoCodes.map((promoCode) => (
              <div
                key={promoCode.id}
                className="bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow"
              >
                {/* 优惠码头部 */}
                <div
                  className={`px-6 py-4 ${
                    promoCode.isActive
                      ? 'bg-gradient-to-r from-primary-500 to-primary-600'
                      : 'bg-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Tag className="w-5 h-5 text-white" />
                      <span className="text-white font-mono text-lg font-bold tracking-wide">
                        {promoCode.code}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        promoCode.isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-gray-500'
                      }`}
                    >
                      {promoCode.isActive ? '有效' : '已停用'}
                    </span>
                  </div>
                </div>

                {/* 优惠码内容 */}
                <div className="p-6">
                  {promoCode.description && (
                    <p className="text-sm text-gray-600 mb-4">
                      {promoCode.description}
                    </p>
                  )}

                  {/* 优惠信息 */}
                  <div className="flex items-center space-x-4 mb-4">
                    <div className="flex items-center space-x-2">
                      {promoCode.discountType === 'PERCENTAGE' ? (
                        <Percent className="w-5 h-5 text-primary-600" />
                      ) : (
                        <DollarSign className="w-5 h-5 text-primary-600" />
                      )}
                      <span className="text-xl font-bold text-gray-900">
                        {promoCode.discountType === 'PERCENTAGE'
                          ? `${promoCode.discountValue}% 折扣`
                          : formatPrice(promoCode.discountValue)}
                      </span>
                    </div>
                  </div>

                  {/* 使用限制 */}
                  <div className="space-y-2 text-sm">
                    {promoCode.minOrderAmount &&
                      Number(promoCode.minOrderAmount) > 0 && (
                        <div className="flex items-center space-x-2 text-gray-500">
                          <DollarSign className="w-4 h-4" />
                          <span>
                            最低消费 {formatPrice(promoCode.minOrderAmount)}
                          </span>
                        </div>
                      )}

                    {promoCode.maxUses !== null && (
                      <div className="flex items-center space-x-2 text-gray-500">
                        <Users className="w-4 h-4" />
                        <span>
                          已使用 {promoCode._count.orders} /{' '}
                          {promoCode.maxUses === -1
                            ? '无限'
                            : promoCode.maxUses}
                        </span>
                      </div>
                    )}

                    {promoCode.validFrom && (
                      <div className="flex items-center space-x-2 text-gray-500">
                        <Calendar className="w-4 h-4" />
                        <span>
                          有效期：{formatDate(promoCode.validFrom)}
                          {promoCode.validUntil &&
                            ` 至 ${formatDate(promoCode.validUntil)}`}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* 操作按钮 */}
                  <div className="flex items-center justify-end space-x-2 mt-6 pt-4 border-t border-gray-100">
                    <button
                      className="p-2 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                      title="查看详情"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      title="编辑"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      className={`p-2 rounded-lg transition-colors ${
                        promoCode.isActive
                          ? 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                          : 'text-gray-400 hover:text-green-600 hover:bg-green-50'
                      }`}
                      title={promoCode.isActive ? '停用' : '启用'}
                    >
                      {promoCode.isActive ? (
                        <Trash2 className="w-4 h-4" />
                      ) : (
                        <Plus className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
