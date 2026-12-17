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

import { Separator } from '@/components/ui/separator'
import { TitledCard } from '@/components/ui/titled-card'
import type { SubscriptionPlan } from '@/features/subscriptions/types'
import {
  formatCurrencyFromUSD,
  formatLocalCurrencyAmount,
} from '@/lib/currency'
import { formatQuota } from '@/lib/format'

import type { OrderInvoice, TopupRecord } from '../../types'
import { ReceiptRow } from './receipt-row'

/**
 * Order amount breakdown. Orders that store no breakdown (wallet top-ups, and
 * every order created before breakdowns existed) print the amount paid as the
 * list price with the deduction rows at zero; the rows stay visible either way
 * because the receipt is used as payment proof and the reimbursement form asks
 * for every amount.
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

  return (
    <TitledCard title={t('Amount to pay')} disableHoverEffect>
      <p className='text-3xl font-semibold tracking-tight sm:text-4xl'>
        {money}
      </p>
      <Separator className='my-3' />
      <div className='divide-y'>
        <ReceiptRow label={t('Original amount')} value={original} />
        <ReceiptRow
          label={t('Discount amount')}
          value={deduction(props.invoice?.discount_amount ?? 0)}
        />
        <ReceiptRow
          label={t('Voucher deduction')}
          value={deduction(props.invoice?.voucher_amount ?? 0)}
        />
        <ReceiptRow
          label={t('Points deduction')}
          value={t('{{amount}} ({{points}} points)', {
            amount: deduction(pointsAmount),
            points: props.invoice?.points_used ?? 0,
          })}
        />
        <ReceiptRow label={t('Amount paid')} value={money} />
        <ReceiptRow
          label={props.plan ? t('Plan Quota') : t('Credits added')}
          value={credited}
        />
      </div>
    </TitledCard>
  )
}
