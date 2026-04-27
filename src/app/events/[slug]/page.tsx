import { Metadata, ResolvingMetadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import {
  Calendar,
  MapPin,
  Clock,
  Ticket,
  ChevronLeft,
  ArrowRight,
} from 'lucide-react';
import prisma from '@/lib/prisma';
import { formatDate, formatPrice } from '@/lib/utils';

type Props = {
  params: Promise<{ slug: string }>;
};

async function getEventBySlug(slug: string) {
  const event = await prisma.event.findUnique({
    where: {
      slug,
      isPublished: true,
    },
    include: {
      seatSections: {
        include: {
          _count: {
            select: {
              seats: true,
            },
          },
          seats: {
            where: {
              status: 'AVAILABLE',
            },
          },
        },
      },
    },
  });

  return event;
}

export async function generateMetadata(
  { params }: Props,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const resolvedParams = await params;
  const event = await getEventBySlug(resolvedParams.slug);

  if (!event) {
    return {
      title: '活动未找到',
    };
  }

  return {
    title: `${event.title} - 选座通`,
    description: event.description || '活动详情',
    openGraph: {
      title: event.title,
      description: event.description || undefined,
      images: event.coverImage ? [event.coverImage] : [],
    },
  };
}

export default async function EventDetailPage({ params }: Props) {
  const resolvedParams = await params;
  const event = await getEventBySlug(resolvedParams.slug);

  if (!event) {
    notFound();
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 返回按钮 */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link
            href="/"
            className="flex items-center text-gray-600 hover:text-primary-600 transition-colors"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            <span>返回活动列表</span>
          </Link>
        </div>
      </div>

      {/* 活动详情 */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 左侧 - 活动信息 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 活动封面 */}
            <div className="relative rounded-xl overflow-hidden aspect-video">
              {event.coverImage ? (
                <Image
                  src={event.coverImage}
                  alt={event.title}
                  fill
                  className="object-cover"
                  priority
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-r from-primary-400 to-primary-600 flex items-center justify-center">
                  <Ticket className="w-16 h-16 text-white opacity-50" />
                </div>
              )}
            </div>

            {/* 活动标题和描述 */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h1 className="text-2xl md:text-3xl font-bold text-gray-900 mb-4">
                {event.title}
              </h1>

              {/* 活动信息标签 */}
              <div className="flex flex-wrap gap-4 mb-6 text-sm text-gray-600">
                <div className="flex items-center space-x-2">
                  <Calendar className="w-4 h-4 text-primary-500" />
                  <span>{formatDate(event.startDate)}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-primary-500" />
                  <span>约 {Math.floor(
                    (event.endDate.getTime() - event.startDate.getTime()) /
                      (1000 * 60 * 60)
                  )} 小时</span>
                </div>
                <div className="flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-primary-500" />
                  <span>{event.location}</span>
                </div>
              </div>

              {/* 活动描述 */}
              {event.description && (
                <div className="prose prose-gray max-w-none">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">
                    活动介绍
                  </h3>
                  <p className="text-gray-600 leading-relaxed whitespace-pre-line">
                    {event.description}
                  </p>
                </div>
              )}
            </div>

            {/* 座位区域信息 */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">
                座位区域
              </h2>
              <div className="space-y-4">
                {event.seatSections.map((section) => {
                  const availableSeats = section.seats.length;
                  const totalSeats = section._count.seats;
                  const occupancyRate =
                    totalSeats > 0
                      ? ((totalSeats - availableSeats) / totalSeats) * 100
                      : 0;

                  return (
                    <div
                      key={section.id}
                      className="border border-gray-200 rounded-lg p-4 hover:border-primary-300 transition-colors"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center space-x-3">
                          <div
                            className="w-4 h-4 rounded"
                            style={{ backgroundColor: section.color || '#4A90E2' }}
                          />
                          <span className="font-medium text-gray-900">
                            {section.name}
                          </span>
                        </div>
                        <span className="text-lg font-bold text-primary-600">
                          {formatPrice(section.price)}
                        </span>
                      </div>
                      {section.description && (
                        <p className="text-sm text-gray-600 mb-3">
                          {section.description}
                        </p>
                      )}
                      {/* 进度条 */}
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>
                            剩余 {availableSeats} 座 / 共 {totalSeats} 座
                          </span>
                          <span>{Math.round(100 - occupancyRate)}% 可选</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className="bg-green-500 h-2 rounded-full transition-all"
                            style={{ width: `${100 - occupancyRate}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 右侧 - 购票卡片 */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm sticky top-24">
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900 mb-2">
                  立即报名
                </h2>
                <div className="flex items-baseline space-x-2">
                  <span className="text-xs text-gray-500">票价</span>
                  <span className="text-2xl font-bold text-primary-600">
                    {event.seatSections.length > 0
                      ? `${formatPrice(
                          Math.min(
                            ...event.seatSections.map((s) =>
                              Number(s.price)
                            )
                          )
                        )} 起`
                      : '待定'}
                  </span>
                </div>
              </div>

              <div className="p-6 space-y-4">
                {/* 余票信息 */}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">剩余座位</span>
                  <span className="font-medium text-green-600">
                    {event.availableSeats} 座
                  </span>
                </div>

                {/* 状态标签 */}
                <div className="flex items-center space-x-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      event.availableSeats > 0
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {event.availableSeats > 0 ? '售票中' : '已售罄'}
                  </span>
                </div>

                {/* 购票按钮 */}
                {event.availableSeats > 0 ? (
                  <Link
                    href={`/events/${event.slug}/seats`}
                    className="block w-full py-3 px-4 bg-primary-600 text-white font-semibold rounded-lg hover:bg-primary-700 transition-colors text-center flex items-center justify-center space-x-2"
                  >
                    <span>选择座位</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <button
                    disabled
                    className="w-full py-3 px-4 bg-gray-300 text-gray-500 font-semibold rounded-lg cursor-not-allowed"
                  >
                    暂无可选座位
                  </button>
                )}

                {/* 提示信息 */}
                <div className="text-xs text-gray-500 space-y-1 pt-2">
                  <p>• 购票成功后将生成电子票</p>
                  <p>• 支持申请退款（活动开始前24小时）</p>
                  <p>• 如有问题请联系客服</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
