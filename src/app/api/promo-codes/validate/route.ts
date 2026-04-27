import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { calculateDiscount } from '@/lib/utils';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { code, eventId, orderAmount } = body;

    if (!code) {
      return NextResponse.json(
        { error: '请输入优惠码' },
        { status: 400 }
      );
    }

    const promoCode = await prisma.promoCode.findUnique({
      where: {
        code: code.toUpperCase(),
      },
    });

    if (!promoCode) {
      return NextResponse.json(
        { error: '优惠码不存在' },
        { status: 404 }
      );
    }

    // 检查是否激活
    if (!promoCode.isActive) {
      return NextResponse.json(
        { error: '优惠码已失效' },
        { status: 400 }
      );
    }

    // 检查使用次数限制
    if (promoCode.maxUses !== null && promoCode.usedCount >= promoCode.maxUses) {
      return NextResponse.json(
        { error: '优惠码已使用完毕' },
        { status: 400 }
      );
    }

    // 检查有效期
    const now = new Date();
    if (promoCode.validFrom && now < promoCode.validFrom) {
      return NextResponse.json(
        { error: '优惠码还未生效' },
        { status: 400 }
      );
    }
    if (promoCode.validUntil && now > promoCode.validUntil) {
      return NextResponse.json(
        { error: '优惠码已过期' },
        { status: 400 }
      );
    }

    // 检查是否适用于当前活动
    if (promoCode.eventId && promoCode.eventId !== eventId) {
      return NextResponse.json(
        { error: '该优惠码不适用于此活动' },
        { status: 400 }
      );
    }

    // 检查最低消费金额
    if (orderAmount < Number(promoCode.minOrderAmount)) {
      return NextResponse.json(
        {
          error: `订单金额需满 ${Number(promoCode.minOrderAmount).toFixed(
            2
          )} 元才能使用该优惠码`,
        },
        { status: 400 }
      );
    }

    return NextResponse.json({
      promoCode: {
        ...promoCode,
        discountValue: Number(promoCode.discountValue),
        minOrderAmount: Number(promoCode.minOrderAmount),
      },
      discount: calculateDiscount(orderAmount, {
        discountType: promoCode.discountType,
        discountValue: Number(promoCode.discountValue),
        minOrderAmount: Number(promoCode.minOrderAmount),
      }),
    });
  } catch (error) {
    console.error('验证优惠码失败:', error);
    return NextResponse.json(
      { error: '验证优惠码失败' },
      { status: 500 }
    );
  }
}
