import Link from 'next/link';
import { Ticket, Mail, Phone, MapPin } from 'lucide-react';

export function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* 品牌信息 */}
          <div className="col-span-1 md:col-span-2">
            <div className="flex items-center space-x-2 mb-4">
              <Ticket className="w-8 h-8 text-primary-400" />
              <span className="text-xl font-bold text-white">选座通</span>
            </div>
            <p className="text-sm text-gray-400 mb-4 max-w-md">
              选座通是一个功能完整的活动报名与在线选座平台，为用户提供便捷的活动报名、座位选择和电子票服务。
            </p>
            <div className="space-y-2">
              <div className="flex items-center space-x-2 text-sm">
                <Mail className="w-4 h-4 text-primary-400" />
                <span>support@xuantong.com</span>
              </div>
              <div className="flex items-center space-x-2 text-sm">
                <Phone className="w-4 h-4 text-primary-400" />
                <span>400-123-4567</span>
              </div>
              <div className="flex items-center space-x-2 text-sm">
                <MapPin className="w-4 h-4 text-primary-400" />
                <span>上海市浦东新区</span>
              </div>
            </div>
          </div>

          {/* 快速链接 */}
          <div>
            <h3 className="text-white font-semibold mb-4">快速链接</h3>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/"
                  className="text-sm hover:text-primary-400 transition-colors"
                >
                  活动列表
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="text-sm hover:text-primary-400 transition-colors"
                >
                  登录
                </Link>
              </li>
              <li>
                <Link
                  href="/register"
                  className="text-sm hover:text-primary-400 transition-colors"
                >
                  注册
                </Link>
              </li>
            </ul>
          </div>

          {/* 帮助中心 */}
          <div>
            <h3 className="text-white font-semibold mb-4">帮助中心</h3>
            <ul className="space-y-2">
              <li>
                <Link
                  href="/help"
                  className="text-sm hover:text-primary-400 transition-colors"
                >
                  常见问题
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-sm hover:text-primary-400 transition-colors"
                >
                  联系我们
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="text-sm hover:text-primary-400 transition-colors"
                >
                  服务条款
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="text-sm hover:text-primary-400 transition-colors"
                >
                  隐私政策
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-gray-800 mt-8 pt-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-sm text-gray-500">
              © 2026 选座通. 保留所有权利.
            </p>
            <div className="flex space-x-6 mt-4 md:mt-0">
              <Link
                href="/terms"
                className="text-sm text-gray-500 hover:text-primary-400 transition-colors"
              >
                服务条款
              </Link>
              <Link
                href="/privacy"
                className="text-sm text-gray-500 hover:text-primary-400 transition-colors"
              >
                隐私政策
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
