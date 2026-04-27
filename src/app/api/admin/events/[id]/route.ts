import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/auth';

interface Props {
  params: Promise<{
    id: string;
  }>;
}

export async function GET(request: NextRequest, props: Props) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '没有权限访问' },
        { status: 403 }
      );
    }

    const params = await props.params;
    const eventId = params.id;

    const event = await prisma.event.findUnique({
      where: { id: eventId },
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
      return NextResponse.json(
        { error: '活动不存在' },
        { status: 404 }
      );
    }

    return NextResponse.json(event);
  } catch (error) {
    console.error('获取活动详情失败:', error);
    return NextResponse.json(
      { error: '获取活动详情失败' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest, props: Props) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '没有权限访问' },
        { status: 403 }
      );
    }

    const params = await props.params;
    const eventId = params.id;
    const body = await request.json();

    const existingEvent = await prisma.event.findUnique({
      where: { id: eventId },
    });

    if (!existingEvent) {
      return NextResponse.json(
        { error: '活动不存在' },
        { status: 404 }
      );
    }

    const updateData: any = {};

    if (body.title !== undefined) updateData.title = body.title;
    if (body.description !== undefined) updateData.description = body.description;
    if (body.location !== undefined) updateData.location = body.location;
    if (body.coverImage !== undefined) updateData.coverImage = body.coverImage;
    if (body.startDate !== undefined) updateData.startDate = new Date(body.startDate);
    if (body.endDate !== undefined) updateData.endDate = new Date(body.endDate);
    if (body.isPublished !== undefined) updateData.isPublished = body.isPublished;
    if (body.totalSeats !== undefined) updateData.totalSeats = body.totalSeats;

    if (body.slug !== undefined && body.slug !== existingEvent.slug) {
      const slugExists = await prisma.event.findUnique({
        where: { slug: body.slug },
      });
      if (slugExists) {
        return NextResponse.json(
          { error: '活动链接已存在' },
          { status: 400 }
        );
      }
      updateData.slug = body.slug;
    }

    const event = await prisma.event.update({
      where: { id: eventId },
      data: updateData,
    });

    return NextResponse.json(event);
  } catch (error) {
    console.error('更新活动失败:', error);
    return NextResponse.json(
      { error: '更新活动失败' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, props: Props) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '没有权限访问' },
        { status: 403 }
      );
    }

    const params = await props.params;
    const eventId = params.id;

    const existingEvent = await prisma.event.findUnique({
      where: { id: eventId },
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });

    if (!existingEvent) {
      return NextResponse.json(
        { error: '活动不存在' },
        { status: 404 }
      );
    }

    if (existingEvent._count.orders > 0) {
      return NextResponse.json(
        { error: '该活动已有订单，无法删除' },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.seat.deleteMany({
        where: { section: { eventId } },
      });
      await tx.seatSection.deleteMany({
        where: { eventId },
      });
      await tx.event.delete({
        where: { id: eventId },
      });
    });

    return NextResponse.json(
      { message: '活动删除成功' },
      { status: 200 }
    );
  } catch (error) {
    console.error('删除活动失败:', error);
    return NextResponse.json(
      { error: '删除活动失败' },
      { status: 500 }
    );
  }
}
