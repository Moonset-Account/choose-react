import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  generateOrderNumber,
  generateTicketNumber,
  calculateDiscount,
} from '@/lib/utils';
import { auth } from '@/auth';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    const body = await request.json();
    const { eventId, seatIds, promoCodeId, buyerName, buyerEmail, buyerPhone } = body;

    if (!eventId || !seatIds || seatIds.length === 0) {
      return NextResponse.json(
        { error: '请选择座位' },
        { status: 400 }
      );
    }

    // 获取活动和座位信息
    const event = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        seatSections: {
          include: {
            seats: {
              where: {
                id: { in: seatIds },
              },
            },
          },
        },
      },
    });

    if (!event) {
      return NextResponse.json(
        { error: '活动不存在' },
        { status: 404 }
      );
    }

    // 检查座位是否可用
    const availableSeats: {
      id: string;
      sectionId: string;
      price: number;
    }[] = [];

    for (const section of event.seatSections) {
      for (const seat of section.seats) {
        if (seat.status !== 'AVAILABLE') {
          return NextResponse.json(
            { error: `座位 ${seat.row}排${seat.number}座 已被占用` },
            { status: 400 }
          );
        }
        availableSeats.push({
          id: seat.id,
          sectionId: section.id,
          price: Number(section.price),
        });
      }
    }

    if (availableSeats.length !== seatIds.length) {
      return NextResponse.json(
        { error: '部分座位不存在' },
        { status: 404 }
      );
    }

    // 计算总价
    const totalAmount = availableSeats.reduce(
      (sum, seat) => sum + seat.price,
      0
    );

    // 处理优惠码
    let discountAmount = 0;
    let finalPromoCodeId: string | null = null;

    if (promoCodeId) {
      const promoCode = await prisma.promoCode.findUnique({
        where: { id: promoCodeId },
      });

      if (promoCode) {
        // 验证优惠码是否可用
        const now = new Date();
        const isValid =
          promoCode.isActive &&
          (promoCode.validFrom ? now >= promoCode.validFrom : true) &&
          (promoCode.validUntil ? now <= promoCode.validUntil : true) &&
          (promoCode.maxUses === null ||
            promoCode.usedCount < promoCode.maxUses) &&
          (promoCode.eventId === null || promoCode.eventId === eventId) &&
          totalAmount >= Number(promoCode.minOrderAmount);

        if (isValid) {
          discountAmount = calculateDiscount(totalAmount, {
            discountType: promoCode.discountType,
            discountValue: Number(promoCode.discountValue),
            minOrderAmount: Number(promoCode.minOrderAmount),
          });
          finalPromoCodeId = promoCodeId;
        }
      }
    }

    const finalAmount = Math.max(0, totalAmount - discountAmount);

    // 创建订单
    const orderNumber = generateOrderNumber();

    const order = await prisma.$transaction(async (tx) => {
      // 1. 更新座位状态
      await tx.seat.updateMany({
        where: {
          id: { in: seatIds },
        },
        data: {
          status: 'LOCKED',
        },
      });

      // 2. 创建订单
      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          status: 'PENDING',
          totalAmount,
          discountAmount,
          finalAmount,
          eventId,
          promoCodeId: finalPromoCodeId,
          userId: session?.user?.id || null,
          buyerName: buyerName || session?.user?.name || null,
          buyerEmail: buyerEmail || session?.user?.email || null,
          buyerPhone: buyerPhone || null,
          seats: {
            connect: seatIds.map((id: string) => ({ id })),
          },
          statusLogs: {
            create: {
              status: 'PENDING',
              note: '订单创建成功，等待支付',
            },
          },
        },
        include: {
          event: true,
          seats: {
            include: {
              section: true,
            },
          },
          promoCode: true,
          statusLogs: true,
        },
      });

      // 3. 创建电子票
      const tickets = [];
      for (const seat of availableSeats) {
        tickets.push({
          ticketNumber: generateTicketNumber(),
          orderId: newOrder.id,
          seatId: seat.id,
        });
      }

      await tx.ticket.createMany({
        data: tickets,
      });

      // 4. 更新优惠码使用次数
      if (finalPromoCodeId) {
        await tx.promoCode.update({
          where: { id: finalPromoCodeId },
          data: {
            usedCount: {
              increment: 1,
            },
          },
        });
      }

      return newOrder;
    });

    return NextResponse.json({
      success: true,
      order: {
        ...order,
        totalAmount: Number(order.totalAmount),
        discountAmount: Number(order.discountAmount),
        finalAmount: Number(order.finalAmount),
      },
    });
  } catch (error) {
    console.error('创建订单失败:', error);
    return NextResponse.json(
      { error: '创建订单失败' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      );
    }

    const orders = await prisma.order.findMany({
      where: {
        userId: session.user.id,
        ...(status ? { status } : {}),
      },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            slug: true,
            coverImage: true,
            location: true,
            startDate: true,
          },
        },
        seats: {
          include: {
            section: true,
          },
        },
        promoCode: true,
        statusLogs: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json({
      orders: orders.map((order) => ({
        ...order,
        totalAmount: Number(order.totalAmount),
        discountAmount: Number(order.discountAmount),
        finalAmount: Number(order.finalAmount),
        event: order.event
          ? {
              ...order.event,
              startDate: order.event.startDate.toISOString(),
            }
          : null,
      })),
    });
  } catch (error) {
    console.error('获取订单列表失败:', error);
    return NextResponse.json(
      { error: '获取订单列表失败' },
      { status: 500 }
    );
  }
}
