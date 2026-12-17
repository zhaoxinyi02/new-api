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

import { StatusBadge } from '@/components/status-badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { TitledCard } from '@/components/ui/titled-card'
import { formatDuration } from '@/features/subscriptions/lib'
import type { SubscriptionPlan } from '@/features/subscriptions/types'
import {
  formatCurrencyFromUSD,
  formatLocalCurrencyAmount,
} from '@/lib/currency'
import { formatQuota } from '@/lib/format'

import { getStatusConfig } from '../../lib/billing'
import type { OrderInvoice, TopupRecord } from '../../types'

export function ReceiptItemsCard(props: {
  order: TopupRecord
  plan?: SubscriptionPlan | null
  invoice?: OrderInvoice | null
}) {
  const { t } = useTranslation()
  const statusConfig = getStatusConfig(props.order.status)
  const money = formatLocalCurrencyAmount(props.order.money)
  const noDeduction = `-${formatLocalCurrencyAmount(0)}`
  const credited = formatCurrencyFromUSD(props.order.amount, {
    digitsLarge: 2,
    digitsSmall: 2,
    abbreviate: false,
  })
  const product = props.plan ? props.plan.title : t('Wallet top-up')
  const configuration = props.plan
    ? `${t('Plan purchase')} · ${formatQuota(props.plan.total_amount)} / ${formatDuration(props.plan, t)}`
    : `${t('Credits added')} ${credited}`
  // The line item repeats the stored breakdown, so the row adds up to the
  // amount paid instead of printing the paid amount as the list price.
  const original = formatLocalCurrencyAmount(
    props.invoice?.original_money || props.order.money
  )
  const deduction = (amount: number) =>
    amount > 0 ? `-${formatLocalCurrencyAmount(amount)}` : noDeduction
  const points = t('{{amount}} ({{points}} points)', {
    amount: deduction(props.invoice?.points_amount ?? 0),
    points: props.invoice?.points_used ?? 0,
  })

  return (
    <TitledCard title={t('Order items')} disableHoverEffect>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('Product')}</TableHead>
            <TableHead>{t('Configuration')}</TableHead>
            <TableHead>{t('Payment Method')}</TableHead>
            <TableHead className='text-right'>{t('Quantity')}</TableHead>
            <TableHead>{t('Status')}</TableHead>
            <TableHead className='text-right'>{t('Original amount')}</TableHead>
            <TableHead className='text-right'>{t('Discount amount')}</TableHead>
            <TableHead className='text-right'>
              {t('Voucher deduction')}
            </TableHead>
            <TableHead className='text-right'>
              {t('Points deduction')}
            </TableHead>
            <TableHead className='text-right'>{t('Amount paid')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>{product}</TableCell>
            <TableCell>{configuration}</TableCell>
            <TableCell>{t('Prepaid')}</TableCell>
            <TableCell className='text-right'>1</TableCell>
            <TableCell>
              <StatusBadge
                label={t(statusConfig.label)}
                variant={statusConfig.variant}
                size='sm'
                copyable={false}
              />
            </TableCell>
            <TableCell className='text-right'>{original}</TableCell>
            <TableCell className='text-right'>
              {deduction(props.invoice?.discount_amount ?? 0)}
            </TableCell>
            <TableCell className='text-right'>
              {deduction(props.invoice?.voucher_amount ?? 0)}
            </TableCell>
            <TableCell className='text-right'>{points}</TableCell>
            <TableCell className='text-right'>{money}</TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TitledCard>
  )
}
