import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, within } from '@testing-library/react'
import { createInstance } from 'i18next'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { beforeEach, expect, it, vi } from 'vitest'

import { WalletOrderDetail } from '@/features/wallet/order-detail'
import en from '@/i18n/locales/en.json'
import zh from '@/i18n/locales/zh.json'
import { api } from '@/lib/api'

const TRADE_NO = 'OFF9NO1791897638XJL55d'

// The credited amount differs from the paid amount so the receipt has to read
// both fields from the order instead of echoing one value everywhere.
const orderDetail = {
  order: {
    id: 14,
    user_id: 1,
    amount: 146,
    money: 73,
    trade_no: TRADE_NO,
    payment_method: 'offline_qr',
    payment_provider: 'offline',
    note: '微信流水 12345',
    create_time: 1791897638,
    complete_time: 1791897700,
    status: 'success',
  },
  payer: 'lansuan',
  seller: '湖北省澜算科技有限责任公司',
}

// An offline payment applied to a plan keeps its trade number, carries no wallet
// credit, and owns a subscription order pointing at the plan that was bought.
const PLAN_TRADE_NO = 'OFF17NO1791961740ifaAJZ'
const planPurchaseDetail = {
  order: {
    ...orderDetail.order,
    id: 38,
    user_id: 17,
    amount: 0,
    money: 1000,
    trade_no: PLAN_TRADE_NO,
    create_time: 1791961740,
    complete_time: 1791961899,
  },
  payer: 'zhanwei',
  seller: '湖北省澜算科技有限责任公司',
  plan: {
    id: 1,
    title: '标准包月套餐',
    subtitle: '¥1000 / 月，含 ¥1000 等值用量',
    price_amount: 1000,
    currency: 'CNY',
    duration_unit: 'month',
    duration_value: 1,
    quota_reset_period: 'never',
    enabled: true,
    sort_order: 0,
    max_purchase_per_user: 0,
    total_amount: 500000000,
  },
  subscription: {
    id: 1,
    user_id: 17,
    plan_id: 1,
    status: 'active',
    source: 'order',
    start_time: 1791961899,
    end_time: 1794640299,
    amount_total: 500000000,
    amount_used: 0,
  },
}

// A discounted plan order carries its own receipt breakdown and names the
// entity that sold it, which overrides the platform's default payment receiver.
const discountedPlanPurchaseDetail = {
  ...planPurchaseDetail,
  order: {
    ...planPurchaseDetail.order,
    money: 3350,
  },
  seller: '邯郸辰伟网络科技有限公司',
  platform: '佛山市中宏维纳服务有限公司',
  invoice: {
    original_money: 3375,
    discount_amount: 0,
    voucher_amount: 0,
    points_amount: 25,
    points_used: 25,
  },
}

const i18n = createInstance()

beforeEach(async () => {
  await i18n.use(initReactI18next).init({
    lng: 'zh',
    fallbackLng: false,
    nsSeparator: false,
    resources: { en, zh },
    interpolation: { escapeValue: false },
  })
})

/** The model catalogue returned for the buyer of a plan receipt. */
const AVAILABLE_MODELS = [
  'glm-5.3',
  'kimi-k3',
  'deepseek-v4-pro-ga',
  ...Array.from({ length: 13 }, (_, index) => `model-${index + 1}`),
]

/**
 * Mock the `/api/status` payload, the order endpoint, and the buyer's model
 * catalogue behind one axios spy.
 */
function mockApi(orderResponse: () => Promise<{ data: unknown }>): void {
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
    if (url.startsWith('/api/user/topup/')) {
      return (await orderResponse()) as never
    }
    if (url === '/api/user/models') {
      return { data: { success: true, data: AVAILABLE_MODELS } } as never
    }
    return {
      data: { success: true, data: { system_name: '澜算中转站' } },
    } as never
  })
}

function renderPage() {
  const root = createRootRoute()
  const orderRoute = createRoute({
    getParentRoute: () => root,
    path: '/order/$tradeNo',
    component: () => <WalletOrderDetail tradeNo={TRADE_NO} />,
  })
  const walletRoute = createRoute({
    getParentRoute: () => root,
    path: '/wallet',
    component: () => null,
  })
  const router = createRouter({
    routeTree: root.addChildren([orderRoute, walletRoute]),
    history: createMemoryHistory({
      initialEntries: [`/order/${TRADE_NO}`],
    }),
  })
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <I18nextProvider i18n={i18n}>
        <RouterProvider router={router} />
      </I18nextProvider>
    </QueryClientProvider>
  )
}

it('renders every receipt section from the order returned by the API', async () => {
  mockApi(async () => ({ data: { success: true, data: orderDetail } }))

  renderPage()

  // The order number is shown in the header and again as the transaction id.
  expect((await screen.findAllByText(TRADE_NO)).length).toBeGreaterThan(1)
  // Status appears on the page header and in the line item row.
  expect(screen.getAllByText('成功').length).toBeGreaterThan(1)

  // 应付金额 also labels a line item column, so only presence matters here.
  for (const section of ['应付金额', '基本信息', '支付信息', '订单明细']) {
    expect(screen.getAllByText(section).length).toBeGreaterThan(0)
  }

  // Order identity and ownership.
  expect(screen.getByText('新购')).toBeVisible()
  // The receipt no longer names the sales channel; the brand still shows in
  // the page header, so absence is checked on the receipt field label.
  expect(screen.queryByText('售卖渠道')).not.toBeInTheDocument()
  // The raw user id is never printed; receipts show the derived account code.
  expect(screen.queryByText(/用户 ID/)).not.toBeInTheDocument()
  expect(screen.getAllByText(/^LS[0-9A-Z]{10}$/).length).toBeGreaterThan(0)
  // The hidden PDF rasterization stage repeats receipt content off-screen.
  expect(screen.getAllByText('lansuan').length).toBeGreaterThanOrEqual(2)
  expect(
    screen.getAllByText('湖北省澜算科技有限责任公司').length
  ).toBeGreaterThanOrEqual(2)

  // Payment section.
  expect(screen.getByText('扫码付款')).toBeVisible()
  expect(screen.getByText('消费')).toBeVisible()
  expect(screen.getByText('微信流水 12345')).toBeVisible()

  // Amounts: the paid amount and the credited amount are different values, and
  // the display currency follows the active configuration.
  expect(screen.getAllByText(/[$¥]\s?73(\.\d+)?$/).length).toBeGreaterThan(0)
  expect(screen.getAllByText(/[$¥]\s?146(\.\d+)?$/).length).toBeGreaterThan(0)

  // Line item row.
  expect(screen.getByText('余额充值')).toBeVisible()

  const backToWallet = screen.getByRole('button', { name: /返回钱包/ })
  expect(backToWallet).toHaveAttribute('href', '/wallet')

  // A plain wallet top-up has no plan block, and no trading platform line
  // until an order records one.
  expect(screen.queryByText('套餐信息')).toBeNull()
  expect(screen.queryByText('交易平台')).toBeNull()
})

it('renders a plan purchase instead of a wallet credit', async () => {
  mockApi(async () => ({ data: { success: true, data: planPurchaseDetail } }))

  renderPage()

  expect(await screen.findByText('套餐信息')).toBeVisible()

  // The plan block names the plan and its entitlement.
  expect(screen.getAllByText('标准包月套餐').length).toBeGreaterThan(0)
  expect(screen.getByText('¥1000 / 月，含 ¥1000 等值用量')).toBeVisible()
  // The plan quota is the amount the order credits, printed beside the paid
  // amount.
  expect(screen.getByText('套餐额度:')).toBeVisible()
  expect(screen.getByText('已用额度')).toBeVisible()
  expect(screen.getByText('生效')).toBeVisible()
  const periods = screen.getAllByText(/~ \d{4}-\d{2}-\d{2}/)
  expect(periods.length).toBeGreaterThan(0)
  // A validity period is quoted by day: the receipt, the line item row and the
  // printed documents all stop at the date.
  for (const period of periods) {
    expect(period.textContent).toMatch(
      /^\d{4}-\d{2}-\d{2} ~ \d{4}-\d{2}-\d{2}$/
    )
  }

  // The paid amount is unchanged, while the credited wallet balance is gone.
  expect(screen.getAllByText(/[$¥]\s?1,?000(\.\d+)?/).length).toBeGreaterThan(0)

  // The line item describes the plan purchase, not a top-up.
  expect(screen.getByText(/套餐购买/)).toBeVisible()
  expect(screen.queryByText('余额充值')).toBeNull()
})

it('prints the stored breakdown and the selling entity of a discounted plan order', async () => {
  mockApi(async () => ({
    data: { success: true, data: discountedPlanPurchaseDetail },
  }))

  renderPage()

  expect(await screen.findByText('套餐信息')).toBeVisible()

  // The list price and the deduction are printed as separate amounts, so the
  // discount is visible instead of being folded into the paid amount.
  expect(screen.getAllByText(/3,?375(\.\d+)?/).length).toBeGreaterThan(0)
  expect(screen.getAllByText(/3,?350(\.\d+)?/).length).toBeGreaterThan(0)
  expect(screen.getAllByText(/25（25 积分）/).length).toBeGreaterThan(0)
  // Rows without a deduction stay visible at zero rather than disappearing.
  expect(screen.getAllByText(/^-\s?[$¥]\s?0(\.\d+)?$/).length).toBeGreaterThan(
    0
  )

  // The order names its own selling entity, which replaces the platform default.
  expect(
    screen.getAllByText('邯郸辰伟网络科技有限公司').length
  ).toBeGreaterThanOrEqual(2)
  expect(screen.queryByText('湖北省澜算科技有限责任公司')).toBeNull()

  // The receipt prints the service entity once, under its own label: the
  // trading platform is the page brand, so the receipt no longer repeats it.
  expect(screen.getAllByText('服务主体名称')).toHaveLength(1)
  expect(screen.queryByText('Seller 账号')).toBeNull()
  expect(screen.queryByText('交易平台')).toBeNull()
  // The stamped bill keeps its own 交易平台 row.
  expect(screen.getByText('交易平台：')).toBeVisible()
})

it('flows receipt fields across columns instead of one stacked list', async () => {
  mockApi(async () => ({
    data: { success: true, data: discountedPlanPurchaseDetail },
  }))

  renderPage()

  // A field stacks its label over its value inside one column cell…
  const orderType = await screen.findByText('新购')
  const row = orderType.parentElement
  expect(row).toHaveClass('flex', 'flex-col')
  // …and four of those cells share a row instead of forming a vertical list.
  const grid = row?.parentElement
  expect(grid).toHaveClass('grid', 'lg:grid-cols-4')
  expect(grid).not.toHaveClass('divide-y')
})

it('names the trading platform as the page brand outside the console shell', async () => {
  mockApi(async () => ({
    data: { success: true, data: discountedPlanPurchaseDetail },
  }))

  renderPage()

  const banner = await screen.findByRole('banner')
  expect(
    await within(banner).findAllByText('佛山市中宏维纳服务有限公司')
  ).not.toHaveLength(0)
  // The header carries the platform logo beside its name.
  expect(banner.querySelector('img')?.getAttribute('src')).toContain('zh-logo')
  expect(within(banner).getByRole('button', { name: /返回钱包/ })).toBeVisible()
  // The receipt is its own page: no console navigation is rendered.
  expect(screen.queryByRole('navigation')).toBeNull()
})

it('states the points a plan grants and the models those points can call', async () => {
  mockApi(async () => ({
    data: { success: true, data: discountedPlanPurchaseDetail },
  }))

  renderPage()

  // The granted points come from the subscription snapshot, not the price.
  expect(await screen.findByText('包含点数')).toBeVisible()
  expect(screen.getByText('1,000')).toBeVisible()
  expect(screen.getByText('点数')).toBeVisible()
  expect(
    screen.getByText(/等值 [$¥]\s?1,000(\.\d+)? 模型调用额度/)
  ).toBeVisible()
  expect(screen.getByText('计费单位:')).toBeVisible()
  expect(screen.getByText('500,000,000')).toBeVisible()

  // The model catalogue is folded to the first twelve entries.
  expect(await screen.findByText('可用模型 · 16')).toBeVisible()
  expect(screen.getByText('glm-5.3')).toBeVisible()
  expect(screen.queryByText('model-13')).toBeNull()
  expect(
    screen.getByRole('button', { name: '查看全部 16 个模型' })
  ).toBeVisible()
})

it('fills the window instead of a centred column and pairs the cards', async () => {
  mockApi(async () => ({
    data: { success: true, data: discountedPlanPurchaseDetail },
  }))

  renderPage()

  // The receipt is read across the page: no max-width column centres it.
  const main = await screen.findByRole('main')
  expect(main.className).not.toMatch(/\bmax-w-/)
  expect(main.className).not.toMatch(/\bmx-auto\b/)
  const bannerRow = screen.getByRole('banner').firstElementChild
  expect(bannerRow?.className).not.toMatch(/\bmax-w-/)

  // The plan block and the basic information share one card row, so a wide
  // window reads them side by side rather than stacking every section.
  expect(await screen.findByText('套餐信息')).toBeVisible()
  const planCard = screen.getByText('套餐信息').closest('[data-slot="card"]')
  const infoCard = screen.getByText('基本信息').closest('[data-slot="card"]')
  const planRow = planCard?.parentElement?.parentElement
  expect(planRow).not.toBeNull()
  expect(planRow).toBe(infoCard?.parentElement?.parentElement)
  expect(planRow?.className).toContain('min-[1800px]:grid-cols-12')
  // Both cards stretch to the tallest one, so the pair lines up edge to edge.
  expect(planRow).not.toHaveClass('items-start')
  expect(planCard).toHaveClass('h-full')
  expect(infoCard).toHaveClass('h-full')
})

it('shows the not-found state when the order cannot be loaded', async () => {
  mockApi(async () => {
    throw new Error('Request failed with status code 404')
  })

  renderPage()

  expect(await screen.findByText('订单不存在')).toBeVisible()
  expect(screen.getByRole('button', { name: '重试' })).toBeVisible()
})

it('quotes the purchased period a multi-period subscription runs for', async () => {
  // The plan sells one month at a time; this order bought twelve of them, so
  // 购买时长 has to follow the subscription instead of the plan unit.
  const start = 1796806613
  mockApi(async () => ({
    data: {
      success: true,
      data: {
        ...planPurchaseDetail,
        subscription: {
          ...planPurchaseDetail.subscription,
          start_time: start,
          end_time: start + 365 * 86400,
        },
      },
    },
  }))

  renderPage()

  expect(await screen.findAllByText('12 个月')).not.toHaveLength(0)
  expect(screen.queryByText('1 个月')).not.toBeInTheDocument()
})
