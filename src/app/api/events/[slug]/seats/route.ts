import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const resolvedParams = await params;
    const { slug } = resolvedParams;

    const event = await prisma.event.findUnique({
      where: {
        slug,
        isPublished: true,
      },
      select: {
        id: true,
        title: true,
        slug: true,
        location: true,
        startDate: true,
        seatSections: {
          include: {
            seats: {
              orderBy: [
                { row: 'asc' },
                { number: 'asc' },
              ],
            },
          },
        },
      },
    });

    if (!event) {
      return NextResponse.json(
        { error: '活动不存在或未发布' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      event: {
        ...event,
        startDate: event.startDate.toISOString(),
      },
      seatSections: event.seatSections,
    });
  } catch (error) {
    console.error('获取座位信息失败:', error);
    return NextResponse.json(
      { error: '获取座位信息失败' },
      { status: 500 }
    );
  }
}
