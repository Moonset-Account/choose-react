import { Metadata } from 'next';
import Link from 'next/link';
import {
  Settings,
  ChevronRight,
  Save,
  Bell,
  Lock,
  CreditCard,
  Mail,
  Globe,
  Database,
  Users,
  Ticket,
  Tag,
  Maximize2,
} from 'lucide-react';
import { auth } from '@/auth';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: '系统设置 - 管理后台',
  description: '系统设置管理',
};

const settingSections = [
  {
    id: 'general',
    title: '基本设置',
    icon: Globe,
    description: '网站名称、描述、Logo 等基础信息',
    fields: [
      { name: 'siteName', label: '网站名称', type: 'text', placeholder: '活动报名与在线选座系统' },
      { name: 'siteDescription', label: '网站描述', type: 'textarea', placeholder: '一个功能完整的活动报名与在线选座平台' },
      { name: 'siteEmail', label: '联系邮箱', type: 'email', placeholder: 'contact@example.com' },
    ],
  },
  {
    id: 'booking',
    title: '预订设置',
    icon: Ticket,
    description: '订单、座位、取消规则等预订相关设置',
    fields: [
      { name: 'paymentTimeout', label: '支付超时时间（分钟）', type: 'number', placeholder: '30' },
      { name: 'maxSeatsPerOrder', label: '每单最大座位数', type: 'number', placeholder: '10' },
      { name: 'allowCancellation', label: '允许取消订单', type: 'checkbox' },
      { name: 'cancellationHours', label: '取消截止时间（活动前小时）', type: 'number', placeholder: '24' },
    ],
  },
  {
    id: 'promotion',
    title: '促销设置',
    icon: Tag,
    description: '优惠码、折扣策略等促销相关设置',
    fields: [
      { name: 'allowStackPromotions', label: '允许叠加优惠', type: 'checkbox' },
      { name: 'maxDiscountAmount', label: '最大优惠金额', type: 'number', placeholder: '1000' },
      { name: 'autoApplyPromotions', label: '自动应用最优优惠', type: 'checkbox' },
    ],
  },
  {
    id: 'notification',
    title: '通知设置',
    icon: Bell,
    description: '邮件、短信等通知相关设置',
    fields: [
      { name: 'sendOrderConfirmation', label: '发送订单确认邮件', type: 'checkbox' },
      { name: 'sendPaymentReminder', label: '发送支付提醒', type: 'checkbox' },
      { name: 'sendEventReminder', label: '发送活动提醒', type: 'checkbox' },
      { name: 'eventReminderHours', label: '活动提醒时间（活动前小时）', type: 'number', placeholder: '24' },
    ],
  },
  {
    id: 'security',
    title: '安全设置',
    icon: Lock,
    description: '安全相关的系统设置',
    fields: [
      { name: 'sessionTimeout', label: '会话超时时间（分钟）', type: 'number', placeholder: '60' },
      { name: 'maxLoginAttempts', label: '最大登录尝试次数', type: 'number', placeholder: '5' },
      { name: 'enableTwoFactor', label: '启用双因素认证', type: 'checkbox' },
      { name: 'requireEmailVerification', label: '要求邮箱验证', type: 'checkbox' },
    ],
  },
  {
    id: 'payment',
    title: '支付设置',
    icon: CreditCard,
    description: '支付方式、货币、税费等设置',
    fields: [
      { name: 'currency', label: '货币符号', type: 'text', placeholder: '¥' },
      { name: 'taxRate', label: '税率（%）', type: 'number', placeholder: '0' },
      { name: 'enableTestMode', label: '测试模式', type: 'checkbox' },
    ],
  },
];

export default async function AdminSettingsPage() {
  const session = await auth();

  if (!session || session.user?.role !== 'ADMIN') {
    redirect('/login');
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* 页面头部 */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Settings className="w-8 h-8 text-primary-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">系统设置</h1>
                <p className="text-sm text-gray-500 mt-1">
                  配置系统各项参数
                </p>
              </div>
            </div>
            <button className="inline-flex items-center px-4 py-2 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 transition-colors">
              <Save className="w-5 h-5 mr-2" />
              保存设置
            </button>
          </div>
        </div>
      </div>

      {/* 面包屑导航 */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center space-x-2 text-sm">
          <Link href="/admin" className="text-gray-500 hover:text-gray-700">
            仪表盘
          </Link>
          <ChevronRight className="w-4 h-4 text-gray-400" />
          <span className="text-gray-900 font-medium">系统设置</span>
        </div>
      </div>

      {/* 设置表单 */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="space-y-6">
          {settingSections.map((section) => (
            <div key={section.id} className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-start space-x-3 mb-6">
                <div className="w-10 h-10 bg-primary-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <section.icon className="w-5 h-5 text-primary-600" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    {section.title}
                  </h2>
                  <p className="text-sm text-gray-500 mt-1">
                    {section.description}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {section.fields.map((field) => (
                  <div key={field.name} className={field.type === 'textarea' ? 'md:col-span-2' : ''}>
                    {field.type === 'checkbox' ? (
                      <label className="flex items-center space-x-3 cursor-pointer">
                        <input
                          type="checkbox"
                          name={field.name}
                          className="w-5 h-5 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
                        />
                        <span className="text-sm font-medium text-gray-700">
                          {field.label}
                        </span>
                      </label>
                    ) : field.type === 'textarea' ? (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {field.label}
                        </label>
                        <textarea
                          name={field.name}
                          rows={3}
                          placeholder={field.placeholder}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors resize-none"
                        />
                      </div>
                    ) : (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          {field.label}
                        </label>
                        <input
                          type={field.type}
                          name={field.name}
                          placeholder={field.placeholder}
                          className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}

          {/* 系统信息 */}
          <div className="bg-white rounded-xl shadow-sm p-6">
            <div className="flex items-start space-x-3 mb-6">
              <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                <Database className="w-5 h-5 text-gray-600" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">
                  系统信息
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  查看系统状态和版本信息
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">系统版本</p>
                <p className="text-lg font-semibold text-gray-900 mt-1">v1.0.0</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">Next.js 版本</p>
                <p className="text-lg font-semibold text-gray-900 mt-1">v15.0.0</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">Prisma 版本</p>
                <p className="text-lg font-semibold text-gray-900 mt-1">v5.0.0</p>
              </div>
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-500">数据库状态</p>
                <div className="flex items-center space-x-2 mt-1">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse" />
                  <span className="text-lg font-semibold text-gray-900">正常</span>
                </div>
              </div>
            </div>
          </div>

          {/* 底部操作按钮 */}
          <div className="flex items-center justify-between pt-4">
            <Link
              href="/admin"
              className="inline-flex items-center px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors"
            >
              返回仪表盘
            </Link>

            <div className="flex items-center space-x-3">
              <button className="inline-flex items-center px-4 py-2.5 border border-gray-300 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors">
                重置默认
              </button>
              <button className="inline-flex items-center px-6 py-2.5 bg-primary-600 text-white font-medium rounded-lg hover:bg-primary-700 transition-colors">
                <Save className="w-5 h-5 mr-2" />
                保存设置
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
