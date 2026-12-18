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

import { Card, CardContent } from '@/components/ui/card'
import type {
  SubscriptionPlan,
  UserSubscription,
} from '@/features/subscriptions/types'
import {
  formatCurrencyFromUSD,
  formatLocalCurrencyAmount,
} from '@/lib/currency'
import { formatQuota } from '@/lib/format'

import type { OrderInvoice, TopupRecord } from '../../types'

/**
 * Order amount summary, printed the way a billing console shows it: the list
 * price with every deduction on the left, the amount actually paid on the
 * right. Orders that store no breakdown (wallet top-ups, and every order
 * created before breakdowns existed) print the amount paid as the list price
 * with the deduction rows at zero; the rows stay visible either way because the
 * receipt is used as payment proof and the reimbursement form asks for every
 * amount.
 */
export function ReceiptAmountCard(props: {
  order: TopupRecord
  plan?: SubscriptionPlan | null
  subscription?: UserSubscription | null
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
    ? formatQuota(props.subscription?.amount_total ?? props.plan.total_amount)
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
  ]

  return (
    <Card data-card-hover='false' className='gap-0 overflow-hidden py-0'>
      <CardContent className='grid grid-cols-1 gap-5 p-4 sm:p-6 lg:grid-cols-2 lg:gap-10'>
        <div className='flex min-w-0 flex-col gap-2'>
          <span className='text-muted-foreground text-sm'>
            {t('Amount to pay')}
          </span>
          <span className='text-3xl font-semibold tracking-tight sm:text-4xl'>
            {original}
          </span>
          <dl className='text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs'>
            {breakdown.map((item, index) => (
              <div key={item.label} className='flex items-center gap-x-2'>
                {index > 0 && <span aria-hidden='true'>·</span>}
                <span>
                  {item.label}:{' '}
                  <span className='text-foreground font-medium'>
                    {item.value}
                  </span>
                </span>
              </div>
            ))}
          </dl>
        </div>
        <div className='flex min-w-0 flex-col gap-2 lg:border-l lg:pl-10'>
          <span className='text-muted-foreground text-sm'>
            {t('Amount paid')}
          </span>
          <span className='text-3xl font-semibold tracking-tight sm:text-4xl'>
            {money}
          </span>
          <div className='text-muted-foreground flex flex-wrap items-baseline gap-x-1 text-xs'>
            <span>{props.plan ? t('Plan Quota') : t('Credits added')}:</span>
            <span className='text-foreground font-medium'>{credited}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
