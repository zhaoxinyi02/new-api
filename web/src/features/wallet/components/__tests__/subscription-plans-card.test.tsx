/*
Copyright (C) 2023-2026 QuantumNous

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as
published by the Free Software Foundation, either version 3 of the
License, or (at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program. If not, see <https://www.gnu.org/licenses/>.

For commercial licensing, please contact support@quantumnous.com
*/
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createInstance } from 'i18next'
import { I18nextProvider, initReactI18next } from 'react-i18next'
import { beforeEach, expect, it, vi } from 'vitest'

import { SubscriptionPlansCard } from '@/features/wallet/components/subscription-plans-card'
import en from '@/i18n/locales/en.json'
import zh from '@/i18n/locales/zh.json'
import { api } from '@/lib/api'

const i18n = createInstance()

const NOW = Math.floor(Date.now() / 1000)
const DAY = 86400

/** 16 models, enough to force the preview to fold and offer the full list. */
const AVAILABLE_MODELS = Array.from(
  { length: 16 },
  (_, index) => `glm-${index + 1}`
)

function planRecord(
  id: number,
  title: string,
  category: string,
  price: number
): { plan: Record<string, unknown> } {
  return {
    plan: {
      id,
      title,
      subtitle: `¥${price} / 月，含 ¥${price} 等值用量（金额的 150%）`,
      category,
      price_amount: price,
      currency: 'CNY',
      duration_unit: 'month',
      duration_value: 1,
      quota_reset_period: 'never',
      enabled: true,
      sort_order: id,
      max_purchase_per_user: 0,
      total_amount: price * 1500,
      upgrade_group: '',
      downgrade_group: '',
    },
  }
}

const PLAN_RECORDS = [
  planRecord(7, 'Pro 250', '超值套餐', 250),
  planRecord(8, 'Pro 500', '超值套餐', 500),
  planRecord(2, '入门包月套餐', '超额套餐', 50),
  planRecord(3, '标准包月套餐', '超额套餐', 200),
]

const ACTIVE_SUBSCRIPTION = {
  subscription: {
    id: 16,
    user_id: 89,
    plan_id: 7,
    status: 'active',
    source: 'admin',
    start_time: NOW - 10 * DAY,
    end_time: NOW + 300 * DAY,
    amount_total: 375000,
    amount_used: 1000,
    next_reset_time: 0,
  },
}

const EXPIRED_SUBSCRIPTION = {
  subscription: {
    id: 1,
    user_id: 89,
    plan_id: 8,
    status: 'active',
    source: 'admin',
    start_time: NOW - 400 * DAY,
    end_time: NOW - 30 * DAY,
    amount_total: 750000,
    amount_used: 750000,
    next_reset_time: 0,
  },
}

function mockApi(options?: { expiredOnly?: boolean }): void {
  vi.spyOn(api, 'get').mockImplementation(async (url: string) => {
    if (url === '/api/subscription/plans') {
      return { data: { success: true, data: PLAN_RECORDS } } as never
    }
    if (url === '/api/subscription/self') {
      const subscriptions = options?.expiredOnly ? [] : [ACTIVE_SUBSCRIPTION]
      return {
        data: {
          success: true,
          data: {
            billing_preference: 'subscription_first',
            subscriptions,
            all_subscriptions: options?.expiredOnly
              ? [EXPIRED_SUBSCRIPTION]
              : [ACTIVE_SUBSCRIPTION, EXPIRED_SUBSCRIPTION],
          },
        },
      } as never
    }
    if (url === '/api/user/models') {
      return {
        data: { success: true, data: AVAILABLE_MODELS },
      } as never
    }
    return { data: { success: true, data: {} } } as never
  })
}

function renderCard() {
  // The purchase dialog reads the system config, so the tree needs a client.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <SubscriptionPlansCard topupInfo={null} />
      </I18nextProvider>
    </QueryClientProvider>
  )
}

beforeEach(async () => {
  await i18n.use(initReactI18next).init({
    lng: 'zh',
    fallbackLng: false,
    nsSeparator: false,
    resources: { en, zh },
    interpolation: { escapeValue: false },
  })
})

it('splits the catalogue into one tab per category and shows only the selected one', async () => {
  const user = userEvent.setup()
  mockApi()
  renderCard()

  const tabList = await screen.findByRole('tablist')
  expect(within(tabList).getAllByRole('tab')).toHaveLength(2)
  // The server's plan order decides which category opens first.
  expect(
    within(tabList).getByRole('tab', { name: '超值套餐' })
  ).toHaveAttribute('data-active')
  expect(screen.getByText('Pro 250')).toBeVisible()
  expect(screen.getByText('Pro 500')).toBeVisible()
  expect(screen.queryByText('入门包月套餐')).toBeNull()

  await user.click(within(tabList).getByRole('tab', { name: '超额套餐' }))

  expect(await screen.findByText('入门包月套餐')).toBeVisible()
  expect(screen.getByText('标准包月套餐')).toBeVisible()
  expect(screen.queryByText('Pro 250')).toBeNull()
})

it('lists the active subscription and drops the expired one', async () => {
  mockApi()
  renderCard()

  expect(await screen.findByText('Pro 250 · 订阅 #16')).toBeVisible()
  expect(screen.getByText('1 活跃')).toBeVisible()
  expect(screen.queryByText('1 已过期')).toBeNull()
  expect(screen.queryByText('Pro 500 · 订阅 #1')).toBeNull()
})

it('shows the models a plan can call and moves the rest into a dialog', async () => {
  const user = userEvent.setup()
  mockApi()
  renderCard()

  // Each plan card previews the first four models of the catalogue.
  expect(await screen.findAllByText('可用模型 · 16')).toHaveLength(2)
  expect(screen.getAllByText('glm-1').length).toBeGreaterThan(0)
  expect(screen.queryByText('glm-16')).toBeNull()

  await user.click(
    screen.getAllByRole('button', { name: '查看全部 16 个模型' })[0]
  )

  const dialog = await screen.findByRole('dialog')
  expect(within(dialog).getByText('glm-16')).toBeVisible()
  expect(within(dialog).getByText('可用模型 · Pro 250')).toBeVisible()
})

it('keeps the plans reachable when every subscription has expired', async () => {
  mockApi({ expiredOnly: true })
  renderCard()

  expect(await screen.findByText('Pro 250')).toBeVisible()
  expect(screen.getByText('无生效')).toBeVisible()
  expect(screen.queryByText('Pro 500 · 订阅 #1')).toBeNull()
})
