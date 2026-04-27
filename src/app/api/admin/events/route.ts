import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { auth } from '@/auth';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '没有权限访问' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');
    const isPublished = searchParams.get('isPublished');

    const whereClause: any = {};
    if (search) {
      whereClause.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { location: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (isPublished !== null) {
      whereClause.isPublished = isPublished === 'true';
    }

    const events = await prisma.event.findMany({
      where: whereClause,
      orderBy: {
        createdAt: 'desc',
      },
      include: {
        _count: {
          select: {
            seatSections: true,
            orders: true,
          },
        },
      },
    });

    return NextResponse.json(events);
  } catch (error) {
    console.error('获取活动列表失败:', error);
    return NextResponse.json(
      { error: '获取活动列表失败' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session || session.user?.role !== 'ADMIN') {
      return NextResponse.json(
        { error: '没有权限访问' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      title,
      slug,
      description,
      location,
      coverImage,
      startDate,
      endDate,
      isPublished,
      totalSeats,
    } = body;

    if (!title || !slug || !startDate || !endDate) {
      return NextResponse.json(
        { error: '请填写所有必填字段' },
        { status: 400 }
      );
    }

    const existingEvent = await prisma.event.findUnique({
      where: { slug },
    });

    if (existingEvent) {
      return NextResponse.json(
        { error: '活动链接已存在' },
        { status: 400 }
      );
    }

    const event = await prisma.event.create({
      data: {
        title,
        slug,
        description: description || '',
        location: location || '',
        coverImage: coverImage || null,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        isPublished: isPublished || false,
        totalSeats: totalSeats || 0,
        createdBy: session.user?.id,
      },
    });

    return NextResponse.json(event, { status: 201 });
  } catch (error) {
    console.error('创建活动失败:', error);
    return NextResponse.json(
      { error: '创建活动失败' },
      { status: 500 }
    );
  }
}
