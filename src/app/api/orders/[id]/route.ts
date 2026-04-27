import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/auth';

type Params = {
  params: Promise<{ id: string }>;
};

// 获取单个订单详情
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const session = await auth();
    const resolvedParams = await params;
    const orderId = resolvedParams.id;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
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
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: '订单不存在' },
        { status: 404 }
      );
    }

    // 权限检查：管理员可以查看所有订单，普通用户只能查看自己的订单
    const isAdmin = session?.user?.role === 'ADMIN';
    const isOwner = session?.user?.id === order.userId;

    if (!isAdmin && !isOwner) {
      return NextResponse.json(
        { error: '无权访问此订单' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      order: {
        ...order,
        totalAmount: Number(order.totalAmount),
        discountAmount: Number(order.discountAmount),
        finalAmount: Number(order.finalAmount),
      },
    });
  } catch (error) {
    console.error('获取订单详情失败:', error);
    return NextResponse.json(
      { error: '获取订单详情失败' },
      { status: 500 }
    );
  }
}

// 更新订单状态
export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const session = await auth();
    const resolvedParams = await params;
    const orderId = resolvedParams.id;

    if (!session) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { status, note, remark } = body;

    // 验证状态
    const validStatuses = [
      'PENDING',
      'PAID',
      'COMPLETED',
      'CANCELLED',
      'REFUNDED',
    ];
    if (!status || !validStatuses.includes(status)) {
      return NextResponse.json(
        { error: '无效的订单状态' },
        { status: 400 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      return NextResponse.json(
        { error: '订单不存在' },
        { status: 404 }
      );
    }

    // 权限检查
    const isAdmin = session.user?.role === 'ADMIN';
    const isOwner = session.user?.id === order.userId;

    // 管理员可以执行所有操作
    // 普通用户只能取消自己的待支付订单
    if (!isAdmin) {
      if (!isOwner) {
        return NextResponse.json(
          { error: '无权执行此操作' },
          { status: 403 }
        );
      }
      // 普通用户只能取消待支付的订单
      if (status !== 'CANCELLED' || order.status !== 'PENDING') {
        return NextResponse.json(
          { error: '无权执行此操作' },
          { status: 403 }
        );
      }
    }

    // 使用事务更新订单
    const updatedOrder = await prisma.$transaction(async (tx) => {
      // 1. 更新订单状态
      const newOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          status,
          updatedAt: new Date(),
          ...(status === 'PAID' && { paidAt: new Date() }),
          ...(status === 'CANCELLED' && { cancelledAt: new Date() }),
          ...(status === 'REFUNDED' && { refundedAt: new Date() }),
        },
        include: {
          seats: true,
        },
      });

      // 2. 创建状态日志
      await tx.orderStatusLog.create({
        data: {
          orderId,
          status,
          note: note || `订单状态变更为: ${status}`,
          remark: remark || null,
          operatorId: session.user?.id || null,
        },
      });

      // 3. 如果订单取消或退款，释放座位
      if (status === 'CANCELLED' || status === 'REFUNDED') {
        await tx.seat.updateMany({
          where: {
            orderId,
          },
          data: {
            status: 'AVAILABLE',
            orderId: null,
          },
        });

        // 更新活动可用座位数
        await tx.event.update({
          where: { id: newOrder.eventId },
          data: {
            availableSeats: {
              increment: newOrder.seats.length,
            },
          },
        });
      }

      return newOrder;
    });

    return NextResponse.json({
      success: true,
      order: {
        ...updatedOrder,
        totalAmount: Number(updatedOrder.totalAmount),
        discountAmount: Number(updatedOrder.discountAmount),
        finalAmount: Number(updatedOrder.finalAmount),
      },
    });
  } catch (error) {
    console.error('更新订单状态失败:', error);
    return NextResponse.json(
      { error: '更新订单状态失败' },
      { status: 500 }
    );
  }
}

// 支付订单
export async function POST(request: NextRequest, { params }: Params) {
  try {
    const session = await auth();
    const resolvedParams = await params;
    const orderId = resolvedParams.id;

    if (!session) {
      return NextResponse.json(
        { error: '请先登录' },
        { status: 401 }
      );
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        seats: true,
      },
    });

    if (!order) {
      return NextResponse.json(
        { error: '订单不存在' },
        { status: 404 }
      );
    }

    // 权限检查：管理员可以支付所有订单，普通用户只能支付自己的订单
    const isAdmin = session.user?.role === 'ADMIN';
    const isOwner = session.user?.id === order.userId;

    if (!isAdmin && !isOwner) {
      return NextResponse.json(
        { error: '无权执行此操作' },
        { status: 403 }
      );
    }

    if (order.status !== 'PENDING') {
      return NextResponse.json(
        { error: '订单状态不允许支付' },
        { status: 400 }
      );
    }

    // 模拟支付流程
    const updatedOrder = await prisma.$transaction(async (tx) => {
      // 1. 更新订单状态
      const newOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'PAID',
          paidAt: new Date(),
          paymentMethod: 'ONLINE',
          updatedAt: new Date(),
        },
        include: {
          event: true,
        },
      });

      // 2. 创建状态日志
      await tx.orderStatusLog.create({
        data: {
          orderId,
          status: 'PAID',
          note: '支付成功',
        },
      });

      // 3. 更新座位状态
      await tx.seat.updateMany({
        where: {
          id: { in: order.seats.map((s) => s.id) },
        },
        data: {
          status: 'SOLD',
        },
      });

      // 4. 更新活动可用座位数
      await tx.event.update({
        where: { id: newOrder.eventId },
        data: {
          availableSeats: {
            decrement: order.seats.length,
          },
        },
      });

      return newOrder;
    });

    return NextResponse.json({
      success: true,
      message: '支付成功',
      order: {
        ...updatedOrder,
        totalAmount: Number(updatedOrder.totalAmount),
        discountAmount: Number(updatedOrder.discountAmount),
        finalAmount: Number(updatedOrder.finalAmount),
      },
    });
  } catch (error) {
    console.error('支付订单失败:', error);
    return NextResponse.json(
      { error: '支付订单失败' },
      { status: 500 }
    );
  }
}
