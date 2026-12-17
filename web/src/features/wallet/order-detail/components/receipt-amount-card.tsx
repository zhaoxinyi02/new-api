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
import { useTranslation } from 'react-i18next'

import { TitledCard } from '@/components/ui/titled-card'
import type { SubscriptionPlan } from '@/features/subscriptions/types'
import {
  formatCurrencyFromUSD,
  formatLocalCurrencyAmount,
} from '@/lib/currency'
import { formatQuota } from '@/lib/format'

import type { OrderInvoice, TopupRecord } from '../../types'

/**
 * Order amount breakdown, laid out as a horizontal strip: the amount paid stays
 * the headline figure and every deduction row sits beside it on one line.
 * Orders that store no breakdown (wallet top-ups, and every order created
 * before breakdowns existed) print the amount paid as the list price with the
 * deduction rows at zero; the rows stay visible either way because the receipt
 * is used as payment proof and the reimbursement form asks for every amount.
 */
export function ReceiptAmountCard(props: {
  order: TopupRecord
  plan?: SubscriptionPlan | null
  invoice?: OrderInvoice | null
}) {
  const { t } = useTranslation()
  const money = formatLocalCurrencyAmount(props.order.money)
  const noDeduction = `-${formatLocalCurrencyAmount(0)}`
  const original = formatLocalCurrencyAmount(
    props.invoice?.original_money || props.order.money
  )
  const pointsAmount = props.invoice?.points_amount ?? 0
  // A plan purchase credits plan quota instead of wallet balance.
  const credited = props.plan
    ? formatQuota(props.plan.total_amount)
    : formatCurrencyFromUSD(props.order.amount, {
        digitsLarge: 2,
        digitsSmall: 2,
        abbreviate: false,
      })
  const deduction = (amount: number) =>
    amount > 0 ? `-${formatLocalCurrencyAmount(amount)}` : noDeduction

  const breakdown = [
    { label: t('Original amount'), value: original },
    {
      label: t('Discount amount'),
      value: deduction(props.invoice?.discount_amount ?? 0),
    },
    {
      label: t('Voucher deduction'),
      value: deduction(props.invoice?.voucher_amount ?? 0),
    },
    {
      label: t('Points deduction'),
      value: t('{{amount}} ({{points}} points)', {
        amount: deduction(pointsAmount),
        points: props.invoice?.points_used ?? 0,
      }),
    },
    {
      label: props.plan ? t('Plan Quota') : t('Credits added'),
      value: credited,
    },
  ]

  return (
    <TitledCard title={t('Amount to pay')} disableHoverEffect>
      <div className='flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-8'>
        <div className='flex shrink-0 items-baseline gap-3'>
          <span className='text-3xl font-semibold tracking-tight sm:text-4xl'>
            {money}
          </span>
          <span className='text-muted-foreground text-sm'>
            {t('Amount paid')}
          </span>
        </div>
        <div className='grid flex-1 grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3 xl:grid-cols-5'>
          {breakdown.map((item) => (
            <div key={item.label} className='min-w-0'>
              <div className='text-muted-foreground text-xs'>{item.label}</div>
              <div className='text-sm font-medium break-all'>{item.value}</div>
            </div>
          ))}
        </div>
      </div>
    </TitledCard>
  )
}
