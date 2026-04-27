'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  Ticket,
  ChevronLeft,
  X,
  Tag,
  CreditCard,
  ArrowRight,
} from 'lucide-react';
import { formatPrice, calculateDiscount } from '@/lib/utils';
import type { Seat, SeatSection, PromoCode } from '@prisma/client';

type ExtendedSeat = Seat & {
  section: SeatSection;
};

type SeatMapData = {
  event: {
    id: string;
    title: string;
    slug: string;
    location: string | null;
    startDate: string;
  };
  seatSections: (SeatSection & {
    seats: Seat[];
  })[];
};

export default function SeatSelectionPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  const [seatMapData, setSeatMapData] = useState<SeatMapData | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<ExtendedSeat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 优惠码相关状态
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [applyingPromo, setApplyingPromo] = useState(false);

  // 加载座位数据
  useEffect(() => {
    const fetchSeatMap = async () => {
      try {
        const response = await fetch(`/api/events/${slug}/seats`);
        if (!response.ok) {
          throw new Error('获取座位信息失败');
        }
        const data = await response.json();
        setSeatMapData(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : '加载失败');
      } finally {
        setLoading(false);
      }
    };

    fetchSeatMap();
  }, [slug]);

  // 切换座位选择状态
  const toggleSeat = useCallback(
    (seat: Seat, section: SeatSection) => {
      const isAvailable = seat.status === 'AVAILABLE';
      if (!isAvailable) return;

      const extendedSeat: ExtendedSeat = {
        ...seat,
        section,
      };

      setSelectedSeats((prev) => {
        const isSelected = prev.some((s) => s.id === seat.id);
        if (isSelected) {
          return prev.filter((s) => s.id !== seat.id);
        } else {
          return [...prev, extendedSeat];
        }
      });
    },
    []
  );

  // 计算总价
  const totalAmount = selectedSeats.reduce(
    (sum, seat) => sum + Number(seat.section.price),
    0
  );

  // 计算优惠金额
  const discountAmount = appliedPromo
    ? calculateDiscount(totalAmount, {
        discountType: appliedPromo.discountType,
        discountValue: Number(appliedPromo.discountValue),
        minOrderAmount: Number(appliedPromo.minOrderAmount),
      })
    : 0;

  // 最终价格
  const finalAmount = Math.max(0, totalAmount - discountAmount);

  // 应用优惠码
  const applyPromoCode = async () => {
    if (!promoCode.trim()) return;

    setApplyingPromo(true);
    setPromoError(null);

    try {
      const response = await fetch('/api/promo-codes/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code: promoCode.trim().toUpperCase(),
          eventId: seatMapData?.event.id,
          orderAmount: totalAmount,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '优惠码无效');
      }

      setAppliedPromo(data.promoCode);
      setPromoError(null);
    } catch (err) {
      setPromoError(err instanceof Error ? err.message : '优惠码验证失败');
      setAppliedPromo(null);
    } finally {
      setApplyingPromo(false);
    }
  };

  // 移除优惠码
  const removePromoCode = () => {
    setAppliedPromo(null);
    setPromoCode('');
    setPromoError(null);
  };

  // 提交订单
  const handleSubmit = async () => {
    if (selectedSeats.length === 0) return;

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          eventId: seatMapData?.event.id,
          seatIds: selectedSeats.map((s) => s.id),
          promoCodeId: appliedPromo?.id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || '创建订单失败');
      }

      // 跳转到订单确认页
      router.push(`/orders/${data.order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : '创建订单失败');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">加载座位图中...</p>
        </div>
      </div>
    );
  }

  if (error || !seatMapData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Ticket className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            {error || '加载失败'}
          </h2>
          <Link
            href={`/events/${slug}`}
            className="inline-flex items-center text-primary-600 hover:text-primary-700"
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            返回活动详情
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 顶部导航栏 */}
      <div className="bg-white border-b border-gray-200 sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <Link
              href={`/events/${slug}`}
              className="flex items-center text-gray-600 hover:text-primary-600 transition-colors"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              <span>返回活动详情</span>
            </Link>
            <h1 className="text-lg font-semibold text-gray-900">
              选择座位
            </h1>
            <div className="w-24"></div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* 左侧 - 座位图 */}
          <div className="lg:col-span-2 space-y-6">
            {/* 活动信息卡片 */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h2 className="text-xl font-semibold text-gray-900 mb-2">
                {seatMapData.event.title}
              </h2>
              <p className="text-sm text-gray-600">
                {seatMapData.event.location}
              </p>
            </div>

            {/* 座位图图例 */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              <h3 className="text-sm font-medium text-gray-700 mb-4">
                座位图例
              </h3>
              <div className="flex flex-wrap gap-6">
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-blue-500 rounded"></div>
                  <span className="text-sm text-gray-600">可选</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-green-500 rounded"></div>
                  <span className="text-sm text-gray-600">已选</span>
                </div>
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-gray-400 rounded"></div>
                  <span className="text-sm text-gray-600">已售</span>
                </div>
              </div>
            </div>

            {/* 座位图 */}
            <div className="bg-white rounded-xl p-6 shadow-sm">
              {/* 舞台 */}
              <div className="mb-8">
                <div className="bg-gradient-to-r from-gray-200 to-gray-300 rounded-lg py-4 text-center">
                  <span className="text-sm font-medium text-gray-700">
                    舞台
                  </span>
                </div>
              </div>

              {/* 座位区域 */}
              <div className="space-y-8">
                {seatMapData.seatSections.map((section) => {
                  // 按行分组座位
                  const seatsByRow: Record<string, Seat[]> = {};
                  section.seats.forEach((seat) => {
                    if (!seatsByRow[seat.row]) {
                      seatsByRow[seat.row] = [];
                    }
                    seatsByRow[seat.row].push(seat);
                  });

                  // 按行号排序
                  const rows = Object.keys(seatsByRow).sort();

                  return (
                    <div key={section.id} className="space-y-4">
                      {/* 区域标题 */}
                      <div className="flex items-center space-x-3">
                        <div
                          className="w-4 h-4 rounded"
                          style={{
                            backgroundColor: section.color || '#4A90E2',
                          }}
                        />
                        <h4 className="font-medium text-gray-900">
                          {section.name}
                        </h4>
                        <span className="text-sm text-gray-500">
                          {formatPrice(section.price)}/座
                        </span>
                      </div>

                      {/* 座位网格 */}
                      <div className="overflow-x-auto">
                        <div className="min-w-max space-y-2">
                          {rows.map((row) => (
                            <div
                              key={row}
                              className="flex items-center space-x-4"
                            >
                              {/* 行号 */}
                              <div className="w-12 text-sm text-gray-500 text-right">
                                {row}
                              </div>
                              {/* 座位 */}
                              <div className="flex gap-1">
                                {seatsByRow[row]
                                  .sort((a, b) => a.number - b.number)
                                  .map((seat) => {
                                    const isSelected = selectedSeats.some(
                                      (s) => s.id === seat.id
                                    );
                                    const isAvailable =
                                      seat.status === 'AVAILABLE';

                                    return (
                                      <button
                                        key={seat.id}
                                        onClick={() =>
                                          toggleSeat(seat, section)
                                        }
                                        disabled={!isAvailable}
                                        className={`
                                          w-10 h-10 rounded text-xs font-medium transition-all
                                          ${isSelected
                                            ? 'bg-green-500 text-white hover:bg-green-600 scale-105'
                                            : isAvailable
                                            ? 'bg-blue-500 text-white hover:bg-blue-600 hover:scale-105'
                                            : 'bg-gray-400 text-gray-600 cursor-not-allowed'
                                          }
                                        `}
                                        title={`${seat.row}排${seat.number}座`}
                                      >
                                        {seat.number}
                                      </button>
                                    );
                                  })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 右侧 - 订单摘要 */}
          <div className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm sticky top-32">
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-lg font-semibold text-gray-900">
                  订单摘要
                </h2>
              </div>

              <div className="p-6 space-y-6">
                {/* 已选座位 */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-gray-700">
                      已选座位 ({selectedSeats.length})
                    </span>
                    {selectedSeats.length > 0 && (
                      <button
                        onClick={() => setSelectedSeats([])}
                        className="text-xs text-red-600 hover:text-red-700"
                      >
                        清空选择
                      </button>
                    )}
                  </div>

                  {selectedSeats.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <Ticket className="w-12 h-12 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">请在座位图中选择座位</p>
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto">
                      {selectedSeats.map((seat) => (
                        <div
                          key={seat.id}
                          className="flex items-center justify-between text-sm py-2 border-b border-gray-100 last:border-0"
                        >
                          <div className="flex items-center space-x-2">
                            <div
                              className="w-3 h-3 rounded"
                              style={{
                                backgroundColor:
                                  seat.section.color || '#4A90E2',
                              }}
                            />
                            <span className="text-gray-700">
                              {seat.section.name} {seat.row}排
                              {seat.number}座
                            </span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="font-medium text-gray-900">
                              {formatPrice(seat.section.price)}
                            </span>
                            <button
                              onClick={() =>
                                setSelectedSeats((prev) =>
                                  prev.filter((s) => s.id !== seat.id)
                                )
                              }
                              className="text-gray-400 hover:text-red-500"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* 优惠码 */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    优惠码
                  </label>
                  {appliedPromo ? (
                    <div className="flex items-center justify-between bg-green-50 rounded-lg px-4 py-3">
                      <div className="flex items-center space-x-2">
                        <Tag className="w-4 h-4 text-green-600" />
                        <span className="text-sm font-medium text-green-700">
                          {appliedPromo.code}
                        </span>
                      </div>
                      <button
                        onClick={removePromoCode}
                        className="text-gray-400 hover:text-red-500"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex space-x-2">
                      <input
                        type="text"
                        value={promoCode}
                        onChange={(e) => setPromoCode(e.target.value)}
                        onKeyDown={(e) =>
                          e.key === 'Enter' && applyPromoCode()
                        }
                        placeholder="输入优惠码"
                        className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      />
                      <button
                        onClick={applyPromoCode}
                        disabled={applyingPromo || !promoCode.trim()}
                        className="px-4 py-2 bg-primary-600 text-white text-sm font-medium rounded-lg hover:bg-primary-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                      >
                        {applyingPromo ? '验证中' : '使用'}
                      </button>
                    </div>
                  )}
                  {promoError && (
                    <p className="text-xs text-red-600 mt-2">{promoError}</p>
                  )}
                </div>

                {/* 价格汇总 */}
                <div className="border-t border-gray-100 pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">票价合计</span>
                    <span className="text-gray-900">{formatPrice(totalAmount)}</span>
                  </div>
                  {appliedPromo && discountAmount > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">
                        优惠折扣 ({appliedPromo.code})
                      </span>
                      <span className="text-green-600">
                        -{formatPrice(discountAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-gray-100">
                    <span className="font-medium text-gray-900">应付金额</span>
                    <span className="text-xl font-bold text-primary-600">
                      {formatPrice(finalAmount)}
                    </span>
                  </div>
                </div>

                {/* 提交按钮 */}
                <button
                  onClick={handleSubmit}
                  disabled={selectedSeats.length === 0}
                  className={`
                    w-full py-3 px-4 rounded-lg font-semibold transition-all flex items-center justify-center space-x-2
                    ${selectedSeats.length > 0
                      ? 'bg-primary-600 text-white hover:bg-primary-700'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    }
                  `}
                >
                  <CreditCard className="w-5 h-5" />
                  <span>
                    {selectedSeats.length > 0
                      ? `确认选座并支付 ${formatPrice(finalAmount)}`
                      : '请先选择座位'}
                  </span>
                </button>

                {/* 提示信息 */}
                <div className="text-xs text-gray-500 space-y-1">
                  <p>• 座位选择后请尽快完成支付</p>
                  <p>• 支付成功后将生成电子票</p>
                  <p>• 支持活动开始前24小时申请退款</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
