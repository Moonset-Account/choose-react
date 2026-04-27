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
    const promoCodeId = params.id;

    const promoCode = await prisma.promoCode.findUnique({
      where: { id: promoCodeId },
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });

    if (!promoCode) {
      return NextResponse.json(
        { error: '优惠码不存在' },
        { status: 404 }
      );
    }

    return NextResponse.json(promoCode);
  } catch (error) {
    console.error('获取优惠码详情失败:', error);
    return NextResponse.json(
      { error: '获取优惠码详情失败' },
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
    const promoCodeId = params.id;
    const body = await request.json();

    const existingCode = await prisma.promoCode.findUnique({
      where: { id: promoCodeId },
    });

    if (!existingCode) {
      return NextResponse.json(
        { error: '优惠码不存在' },
        { status: 404 }
      );
    }

    const updateData: any = {};

    if (body.description !== undefined) updateData.description = body.description;
    if (body.discountValue !== undefined) updateData.discountValue = Number(body.discountValue);
    if (body.minOrderAmount !== undefined) updateData.minOrderAmount = Number(body.minOrderAmount);
    if (body.maxUses !== undefined) updateData.maxUses = body.maxUses;
    if (body.validFrom !== undefined) updateData.validFrom = body.validFrom ? new Date(body.validFrom) : null;
    if (body.validUntil !== undefined) updateData.validUntil = body.validUntil ? new Date(body.validUntil) : null;
    if (body.isActive !== undefined) updateData.isActive = body.isActive;

    if (body.code !== undefined && body.code !== existingCode.code) {
      const codeExists = await prisma.promoCode.findUnique({
        where: { code: body.code.toUpperCase() },
      });
      if (codeExists) {
        return NextResponse.json(
          { error: '优惠码已存在' },
          { status: 400 }
        );
      }
      updateData.code = body.code.toUpperCase();
    }

    const promoCode = await prisma.promoCode.update({
      where: { id: promoCodeId },
      data: updateData,
    });

    return NextResponse.json(promoCode);
  } catch (error) {
    console.error('更新优惠码失败:', error);
    return NextResponse.json(
      { error: '更新优惠码失败' },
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
    const promoCodeId = params.id;

    const existingCode = await prisma.promoCode.findUnique({
      where: { id: promoCodeId },
      include: {
        _count: {
          select: { orders: true },
        },
      },
    });

    if (!existingCode) {
      return NextResponse.json(
        { error: '优惠码不存在' },
        { status: 404 }
      );
    }

    if (existingCode._count.orders > 0) {
      return NextResponse.json(
        { error: '该优惠码已有使用记录，无法删除' },
        { status: 400 }
      );
    }

    await prisma.promoCode.delete({
      where: { id: promoCodeId },
    });

    return NextResponse.json(
      { message: '优惠码删除成功' },
      { status: 200 }
    );
  } catch (error) {
    console.error('删除优惠码失败:', error);
    return NextResponse.json(
      { error: '删除优惠码失败' },
      { status: 500 }
    );
  }
}
