import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { Calendar, MapPin, Users, Ticket, ChevronRight } from 'lucide-react';
import prisma from '@/lib/prisma';
import { formatDate, formatPrice } from '@/lib/utils';

export const metadata: Metadata = {
  title: '活动列表 - 选座通',
  description: '浏览各类精彩活动，在线选座，便捷报名。',
};

async function getPublishedEvents() {
  const events = await prisma.event.findMany({
    where: {
      isPublished: true,
    },
    include: {
      seatSections: true,
    },
    orderBy: {
      startDate: 'asc',
    },
  });
  return events;
}

export default async function HomePage() {
  const events = await getPublishedEvents();

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="bg-gradient-to-r from-primary-600 to-primary-800 text-white py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h1 className="text-3xl md:text-5xl font-bold mb-4">
              发现精彩活动，轻松在线选座
            </h1>
            <p className="text-lg md:text-xl text-primary-100 mb-8 max-w-2xl mx-auto">
              演唱会、展览、会议、赛事，一站式活动报名与选座平台
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="#events"
                className="px-8 py-3 bg-white text-primary-700 font-semibold rounded-lg hover:bg-gray-100 transition-colors"
              >
                浏览活动
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Ticket className="w-8 h-8 text-primary-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                在线选座
              </h3>
              <p className="text-gray-600">
                可视化座位图，轻松选择心仪座位，实时显示座位状态
              </p>
            </div>
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Calendar className="w-8 h-8 text-primary-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                便捷报名
              </h3>
              <p className="text-gray-600">
                简单几步完成活动报名，支持优惠码使用，订单状态实时跟踪
              </p>
            </div>
            <div className="text-center p-6">
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-8 h-8 text-primary-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                电子票券
              </h3>
              <p className="text-gray-600">
                生成唯一电子票二维码，支持核验入场，环保便捷
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Events List */}
      <section id="events" className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              热门活动
            </h2>
            <p className="text-gray-600">精选优质活动，等你来参与</p>
          </div>

          {events.length === 0 ? (
            <div className="text-center py-16">
              <Ticket className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-gray-600 mb-2">
                暂无活动
              </h3>
              <p className="text-gray-500">敬请期待更多精彩活动</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {events.map((event) => (
                <Link
                  key={event.id}
                  href={`/events/${event.slug}`}
                  className="bg-white rounded-xl shadow-sm hover:shadow-lg transition-shadow overflow-hidden group"
                >
                  {/* 活动封面 */}
                  <div className="relative h-48 overflow-hidden">
                    {event.coverImage ? (
                      <Image
                        src={event.coverImage}
                        alt={event.title}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-r from-primary-400 to-primary-600 flex items-center justify-center">
                        <Ticket className="w-12 h-12 text-white opacity-50" />
                      </div>
                    )}
                    {event.availableSeats > 0 && (
                      <div className="absolute top-3 right-3 bg-green-500 text-white text-xs font-medium px-3 py-1 rounded-full">
                        余票 {event.availableSeats} 张
                      </div>
                    )}
                    {event.availableSeats === 0 && (
                      <div className="absolute top-3 right-3 bg-red-500 text-white text-xs font-medium px-3 py-1 rounded-full">
                        已售罄
                      </div>
                    )}
                  </div>

                  {/* 活动信息 */}
                  <div className="p-6">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2 group-hover:text-primary-600 transition-colors">
                      {event.title}
                    </h3>

                    <div className="space-y-2 text-sm text-gray-600 mb-4">
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-primary-500" />
                        <span>{formatDate(event.startDate)}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <MapPin className="w-4 h-4 text-primary-500" />
                        <span className="truncate">{event.location}</span>
                      </div>
                    </div>

                    {/* 价格区间 */}
                    <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                      <div>
                        <span className="text-xs text-gray-500">票价</span>
                        <div className="text-lg font-bold text-primary-600">
                          {event.seatSections.length > 0
                            ? `${formatPrice(
                                Math.min(
                                  ...event.seatSections.map((s) =>
                                    Number(s.price)
                                  )
                                )
                              )} 起`
                            : '待定'}
                        </div>
                      </div>
                      <div className="flex items-center text-primary-600 text-sm font-medium">
                        <span>查看详情</span>
                        <ChevronRight className="w-4 h-4 ml-1" />
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
