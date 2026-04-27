import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { format, addDays, addHours } from 'date-fns';

const prisma = new PrismaClient();

async function main() {
  console.log('开始初始化数据库...');

  // 创建角色
  const adminRole = await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: {},
    create: {
      name: 'ADMIN',
      description: '系统管理员',
      permissions: JSON.stringify([
        'event:create', 'event:read', 'event:update', 'event:delete',
        'order:read', 'order:update',
        'user:read', 'user:update',
        'promocode:create', 'promocode:read', 'promocode:update', 'promocode:delete',
      ]),
    },
  });

  const userRole = await prisma.role.upsert({
    where: { name: 'USER' },
    update: {},
    create: {
      name: 'USER',
      description: '普通用户',
      permissions: JSON.stringify([
        'event:read',
        'order:create', 'order:read',
      ]),
    },
  });

  // 创建默认管理员账号
  const hashedPassword = await bcrypt.hash('admin123456', 12);
  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      name: '系统管理员',
      email: 'admin@example.com',
      password: hashedPassword,
      roleId: adminRole.id,
      emailVerified: new Date(),
    },
  });

  console.log('默认管理员账号创建成功: admin@example.com / admin123456');

  // 创建示例活动
  const now = new Date();
  const eventStartDate = addDays(now, 7);
  const eventEndDate = addHours(eventStartDate, 3);

  const event1 = await prisma.event.upsert({
    where: { slug: '2026-tech-conference' },
    update: {},
    create: {
      title: '2026 科技创新大会',
      slug: '2026-tech-conference',
      description: '汇聚全球顶尖科技企业和创新者，探讨人工智能、云计算、区块链等前沿技术的最新进展和应用案例。',
      coverImage: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&q=80&w=800&h=400',
      location: '上海国际会议中心',
      startDate: eventStartDate,
      endDate: eventEndDate,
      isPublished: true,
      totalSeats: 100,
      availableSeats: 100,
    },
  });

  const event2StartDate = addDays(now, 14);
  const event2EndDate = addHours(event2StartDate, 4);

  const event2 = await prisma.event.upsert({
    where: { slug: 'music-festival-summer-2026' },
    update: {},
    create: {
      title: '2026 夏日音乐节',
      slug: 'music-festival-summer-2026',
      description: '一年一度的夏日音乐盛会，邀请国内外知名音乐人，带来一场视听盛宴。',
      coverImage: 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&q=80&w=800&h=400',
      location: '北京奥林匹克公园',
      startDate: event2StartDate,
      endDate: event2EndDate,
      isPublished: true,
      totalSeats: 200,
      availableSeats: 200,
    },
  });

  // 创建座位区域
  const vipSection = await prisma.seatSection.upsert({
    where: { id: 'vip-section-event1' },
    update: {},
    create: {
      id: 'vip-section-event1',
      name: 'VIP 区',
      description: '前排 VIP 座位，近距离观看演出',
      color: '#FFD700',
      price: 599.00,
      totalSeats: 20,
      eventId: event1.id,
    },
  });

  const standardSection = await prisma.seatSection.upsert({
    where: { id: 'standard-section-event1' },
    update: {},
    create: {
      id: 'standard-section-event1',
      name: '标准区',
      description: '普通观演座位',
      color: '#4A90E2',
      price: 299.00,
      totalSeats: 60,
      eventId: event1.id,
    },
  });

  const balconySection = await prisma.seatSection.upsert({
    where: { id: 'balcony-section-event1' },
    update: {},
    create: {
      id: 'balcony-section-event1',
      name: '包厢区',
      description: '二楼包厢，私密空间',
      color: '#9B59B6',
      price: 999.00,
      totalSeats: 20,
      eventId: event1.id,
    },
  });

  // 创建座位
  // VIP 区 - 2 排，每排 10 个座位
  const vipSeats = [];
  for (let row = 1; row <= 2; row++) {
    for (let num = 1; num <= 10; num++) {
      vipSeats.push({
        row: `A${row}`,
        number: num,
        x: 100 + (num - 1) * 60,
        y: 50 + (row - 1) * 60,
        status: 'AVAILABLE',
        sectionId: vipSection.id,
      });
    }
  }

  // 标准区 - 6 排，每排 10 个座位
  const standardSeats = [];
  for (let row = 1; row <= 6; row++) {
    for (let num = 1; num <= 10; num++) {
      standardSeats.push({
        row: `B${row}`,
        number: num,
        x: 100 + (num - 1) * 60,
        y: 200 + (row - 1) * 60,
        status: 'AVAILABLE',
        sectionId: standardSection.id,
      });
    }
  }

  // 包厢区 - 2 排，每排 10 个座位
  const balconySeats = [];
  for (let row = 1; row <= 2; row++) {
    for (let num = 1; num <= 10; num++) {
      balconySeats.push({
        row: `C${row}`,
        number: num,
        x: 100 + (num - 1) * 60,
        y: 620 + (row - 1) * 60,
        status: 'AVAILABLE',
        sectionId: balconySection.id,
      });
    }
  }

  // 批量创建座位
  for (const seat of [...vipSeats, ...standardSeats, ...balconySeats]) {
    await prisma.seat.upsert({
      where: {
        sectionId_row_number: {
          sectionId: seat.sectionId,
          row: seat.row,
          number: seat.number,
        },
      },
      update: {},
      create: seat,
    });
  }

  // 创建优惠码
  const promoCode1 = await prisma.promoCode.upsert({
    where: { code: 'NEWUSER100' },
    update: {},
    create: {
      code: 'NEWUSER100',
      description: '新用户专享优惠',
      discountType: 'FIXED',
      discountValue: 100.00,
      minOrderAmount: 500.00,
      maxUses: 100,
      usedCount: 0,
      isActive: true,
      validFrom: now,
      validUntil: addDays(now, 30),
    },
  });

  const promoCode2 = await prisma.promoCode.upsert({
    where: { code: 'SUMMER20' },
    update: {},
    create: {
      code: 'SUMMER20',
      description: '夏日音乐节限时8折',
      discountType: 'PERCENTAGE',
      discountValue: 20.00,
      minOrderAmount: 0.00,
      maxUses: 50,
      usedCount: 0,
      isActive: true,
      validFrom: now,
      validUntil: addDays(now, 60),
    },
  });

  console.log('示例数据创建成功！');
  console.log('活动 1: 2026 科技创新大会');
  console.log('活动 2: 2026 夏日音乐节');
  console.log('优惠码 1: NEWUSER100 (满500减100)');
  console.log('优惠码 2: SUMMER20 (8折)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
