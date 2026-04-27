import { Metadata, ResolvingMetadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import {
  Ticket,
  ChevronLeft,
  CheckCircle,
  Clock,
  Calendar,
  MapPin,
  Tag,
  QrCode,
  History,
  User,
  Mail,
  Phone,
} from 'lucide-react';
import prisma from '@/lib/prisma';
import { formatDate, formatPrice, generateQRCode } from '@/lib/utils';
import { OrderActions } from '@/components/OrderActions';

type Props = {
  params: Promise<{ id: string }>;
};

async function getOrderById(id: string) {
  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      event: true,
      seats: {
        include: {
          section: true,
        },
      },
      promoCode: true,
      tickets: true,
      statusLogs: {
        orderBy: {
          createdAt: 'asc',
        },
      },
    },
  });

  return order;
}

export async function generateMetadata(
  { params }: Props,
  parent: ResolvingMetadata
): Promise<Metadata> {
  const resolvedParams = await params;
  const order = await getOrderById(resolvedParams.id);

  if (!order) {
    return {
      title: '订单不存在',
    };
  }

  return {
    title: `订单 ${order.orderNumber} - 选座通`,
    description: `订单详情 - ${order.event?.title || '活动'}`,
  };
}

function getStatusBadge(status: string) {
  const statusMap: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
    PENDING: {
      label: '待支付',
      color: 'bg-yellow-100 text-yellow-800',
      icon: <Clock className="w-3 h-3" />,
    },
    PAID: {
      label: '已支付',
      color: 'bg-green-100 text-green-800',
      icon: <CheckCircle className="w-3 h-3" />,
    },
    COMPLETED: {
      label: '已完成',
      color: 'bg-blue-100 text-blue-800',
      icon: <CheckCircle className="w-3 h-3" />,
    },
    CANCELLED: {
      label: '已取消',
      color: 'bg-gray-100 text-gray-800',
      icon: <Clock className="w-3 h-3" />,
    },
    REFUNDED: {
      label: '已退款',
      color: 'bg-red-100 text-red-800',
      icon: <Clock className="w-3 h-3" />,
    },
  };

  return statusMap[status] || { label: status, color: 'bg-gray-100 text-gray-800', icon: <Clock className="w-3 h-3" /> };
}

export default async function OrderDetailPage({ params }: Props) {
  const resolvedParams = await params;
  const order = await getOrderById(resolvedParams.id);

  if (!order) {
    notFound();
  }

  const statusBadge = getStatusBadge(order.status);

  // 生成二维码
  const qrCodeDataUrl = await generateQRCode(
    JSON.stringify({
      orderId: order.id,
      orderNumber: order.orderNumber,
      eventId: order.eventId,
      ticketNumbers: order.tickets.map((t) => t.ticketNumber),
    })
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航栏 */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Link
              href="/orders"
              className="flex items-center text-gray-600 hover:text-primary-600 transition-colors"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              <span>返回订单列表</span>
            </Link>
            <h1 className="text-lg font-semibold text-gray-900">
              订单详情
            </h1>
            <div className="w-24"></div>
          </div>
        </div>
      </div>

      {/* 订单状态横幅 */}
      <div className={`${
        order.status === 'PAID' || order.status === 'COMPLETED'
          ? 'bg-green-50'
          : order.status === 'PENDING'
          ? 'bg-yellow-50'
          : 'bg-gray-50'
      } border-b border-gray-200`}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row items-center justify-between">
            <div className="flex items-center space-x-4 mb-4 md:mb-0">
              <div className={`w-16 h-16 rounded-full flex items-center justify-center ${
                order.status === 'PAID' || order.status === 'COMPLETED'
                  ? 'bg-green-100'
                  : order.status === 'PENDING'
                  ? 'bg-yellow-100'
                  : 'bg-gray-100'
              }`}>
                {order.status === 'PAID' || order.status === 'COMPLETED' ? (
                  <CheckCircle className={`w-8 h-8 ${
                    order.status === 'PAID' || order.status === 'COMPLETED'
                      ? 'text-green-600'
                      : 'text-gray-600'
                  }`} />
                ) : (
                  <Ticket className={`w-8 h-8 ${
                    order.status === 'PENDING' ? 'text-yellow-600' : 'text-gray-600'
                  }`} />
                )}
              </div>
              <div>
                <div className="flex items-center space-x-2 mb-1">
                  <h2 className="text-xl font-semibold text-gray-900">
                    订单 {order.orderNumber}
                  </h2>
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge.color}`}>
                    {statusBadge.icon}
                    <span className="ml-1">{statusBadge.label}</span>
                  </span>
                </div>
                <p className="text-sm text-gray-500">
                  创建于 {formatDate(order.createdAt)}
                </p>
              </div>
            </div>

            {/* 待支付操作按钮 */}
            <OrderActions orderId={order.id} status={order.status} />
          </div>
        </div>
      </div>

      {/* 订单详情内容 */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 左侧 - 订单信息 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 活动信息 */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                活动信息
              </h3>
              {order.event && (
                <div className="flex items-start space-x-4">
                  <div className="relative w-32 h-20 rounded-lg overflow-hidden flex-shrink-0">
                    {order.event.coverImage ? (
                      <Image
                        src={order.event.coverImage}
                        alt={order.event.title}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-r from-primary-400 to-primary-600 flex items-center justify-center">
                        <Ticket className="w-8 h-8 text-white opacity-50" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-gray-900 mb-2">
                      {order.event.title}
                    </h4>
                    <div className="space-y-1 text-sm text-gray-600">
                      <div className="flex items-center space-x-2">
                        <Calendar className="w-4 h-4 text-primary-500" />
                        <span>{formatDate(order.event.startDate)}</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <MapPin className="w-4 h-4 text-primary-500" />
                        <span>{order.event.location}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 座位信息 */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                座位信息 ({order.seats.length} 座)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {order.seats.map((seat) => (
                  <div
                    key={seat.id}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex items-center space-x-2">
                      <div
                        className="w-3 h-3 rounded"
                        style={{
                          backgroundColor: seat.section.color || '#4A90E2',
                        }}
                      />
                      <span className="text-sm text-gray-700">
                        {seat.section.name} {seat.row}排{seat.number}座
                      </span>
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      {formatPrice(seat.section.price)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 购票人信息 */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                购票人信息
              </h3>
              <div className="space-y-3">
                <div className="flex items-center space-x-3">
                  <User className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600">姓名:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {order.buyerName || '未填写'}
                  </span>
                </div>
                <div className="flex items-center space-x-3">
                  <Mail className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600">邮箱:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {order.buyerEmail || '未填写'}
                  </span>
                </div>
                <div className="flex items-center space-x-3">
                  <Phone className="w-4 h-4 text-gray-400" />
                  <span className="text-sm text-gray-600">手机号:</span>
                  <span className="text-sm font-medium text-gray-900">
                    {order.buyerPhone || '未填写'}
                  </span>
                </div>
              </div>
            </div>

            {/* 状态流转日志 */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                <History className="w-5 h-5 mr-2 text-primary-500" />
                订单状态
              </h3>
              <div className="space-y-4">
                {order.statusLogs.map((log, index) => (
                  <div key={log.id} className="flex">
                    <div className="flex flex-col items-center mr-4">
                      <div className={`w-3 h-3 rounded-full ${
                        index === order.statusLogs.length - 1
                          ? 'bg-primary-600'
                          : 'bg-gray-300'
                      }`} />
                      {index < order.statusLogs.length - 1 && (
                        <div className="w-0.5 h-full bg-gray-200 mt-1" />
                      )}
                    </div>
                    <div className="flex-1 pb-4">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                          log.status === 'PAID'
                            ? 'bg-green-100 text-green-800'
                            : log.status === 'PENDING'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}>
                          {getStatusBadge(log.status).label}
                        </span>
                        <span className="text-xs text-gray-500">
                          {formatDate(log.createdAt)}
                        </span>
                      </div>
                      {log.note && (
                        <p className="text-sm text-gray-600">{log.note}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 右侧 - 价格和电子票 */}
          <div className="space-y-6">
            {/* 价格汇总 */}
            <div className="bg-white rounded-xl shadow-sm">
              <div className="p-6 border-b border-gray-100">
                <h3 className="text-lg font-semibold text-gray-900">
                  价格明细
                </h3>
              </div>
              <div className="p-6 space-y-4">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">
                    票价 ({order.seats.length} 座)
                  </span>
                  <span className="text-gray-900">{formatPrice(order.totalAmount)}</span>
                </div>
                {order.promoCode && (
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 flex items-center">
                      <Tag className="w-4 h-4 mr-1 text-green-600" />
                      优惠 ({order.promoCode.code})
                    </span>
                    <span className="text-green-600">
                      -{formatPrice(order.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between pt-4 border-t border-gray-100">
                  <span className="font-medium text-gray-900">应付金额</span>
                  <span className="text-xl font-bold text-primary-600">
                    {formatPrice(order.finalAmount)}
                  </span>
                </div>

                {/* 支付信息 */}
                {order.paymentMethod && (
                  <div className="pt-4 border-t border-gray-100">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">支付方式</span>
                      <span className="text-gray-900">{order.paymentMethod}</span>
                    </div>
                    {order.paidAt && (
                      <div className="flex justify-between text-sm mt-1">
                        <span className="text-gray-600">支付时间</span>
                        <span className="text-gray-900">
                          {formatDate(order.paidAt)}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* 电子票 */}
            {(order.status === 'PAID' || order.status === 'COMPLETED') && (
              <div className="bg-white rounded-xl shadow-sm">
                <div className="p-6 border-b border-gray-100">
                  <h3 className="text-lg font-semibold text-gray-900 flex items-center">
                    <QrCode className="w-5 h-5 mr-2 text-primary-500" />
                    电子票
                  </h3>
                </div>
                <div className="p-6">
                  {/* 二维码 */}
                  {qrCodeDataUrl && (
                    <div className="flex justify-center mb-4">
                      <div className="p-4 bg-white border-2 border-gray-200 rounded-lg">
                        <img
                          src={qrCodeDataUrl}
                          alt="电子票二维码"
                          className="w-48 h-48"
                        />
                      </div>
                    </div>
                  )}

                  {/* 票号列表 */}
                  <div className="space-y-2">
                    <p className="text-sm text-gray-600 text-center mb-3">
                      入场时请出示以下电子票
                    </p>
                    {order.tickets.map((ticket) => (
                      <div
                        key={ticket.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex items-center space-x-2">
                          <Ticket className="w-4 h-4 text-primary-500" />
                          <span className="text-sm text-gray-600">
                            {ticket.ticketNumber}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                            ticket.isValid
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {ticket.isValid ? '有效' : '已使用'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
