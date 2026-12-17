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
import {
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { render, screen } from '@testing-library/react'
import { createInstance } from 'i18next'
import { I18nextProvider } from 'react-i18next'
import { describe, expect, test } from 'vitest'

import en from '@/i18n/locales/en.json'
import zh from '@/i18n/locales/zh.json'

import type { PlanRecord } from '../../types'
import { useSubscriptionsColumns } from '../subscriptions-columns'

function planRecord(category?: string): PlanRecord {
  return {
    plan: {
      id: 7,
      title: 'Plus',
      category,
      price_amount: 120,
      currency: 'CNY',
      duration_unit: 'month',
      duration_value: 1,
      quota_reset_period: 'never',
      enabled: true,
      allow_balance_pay: true,
      allow_wallet_overflow: true,
      sort_order: 8,
      max_purchase_per_user: 0,
      total_amount: 90000000,
    },
  }
}

function CategoryCell(props: { plan: PlanRecord }) {
  const table = useReactTable({
    data: [props.plan],
    columns: useSubscriptionsColumns(),
    getCoreRowModel: getCoreRowModel(),
  })
  const cell = table
    .getRowModel()
    .rows[0].getAllCells()
    .find((item) => item.column.id === 'category')
  if (!cell) throw new Error('The plan list must have a category column')

  return <>{flexRender(cell.column.columnDef.cell, cell.getContext())}</>
}

function renderCategoryCell(plan: PlanRecord, language: 'en' | 'zh') {
  const i18n = createInstance()
  i18n.init({
    lng: language,
    fallbackLng: 'en',
    resources: { en, zh },
  })
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <CategoryCell plan={plan} />
      </I18nextProvider>
    </QueryClientProvider>
  )
}

describe('admin plan list category column', () => {
  test('shows the category of a grouped plan', () => {
    renderCategoryCell(planRecord('超值套餐'), 'en')

    expect(screen.getByText('超值套餐')).toBeInTheDocument()
  })

  test('shows the ungrouped label when the plan has no category', () => {
    renderCategoryCell(planRecord(), 'en')

    expect(screen.getByText(en.translation.Ungrouped)).toBeInTheDocument()
  })

  test('shows the ungrouped label in the active interface language', () => {
    renderCategoryCell(planRecord(), 'zh')

    expect(screen.getByText(zh.translation.Ungrouped)).toBeInTheDocument()
  })
})
