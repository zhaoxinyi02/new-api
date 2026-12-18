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
import { formatSubscriptionDuration } from '@/features/subscriptions/lib'
import type {
  SubscriptionPlan,
  UserSubscription,
} from '@/features/subscriptions/types'
import {
  formatCurrencyFromUSD,
  formatLocalCurrencyAmount,
} from '@/lib/currency'
import { formatQuota } from '@/lib/format'
import { formatDate } from '@/lib/time'

import { getStatusConfig } from '../../lib/billing'
import type { OrderInvoice, TopupRecord } from '../../types'

/**
 * Line item table of the receipt: what was bought, for how long, when it runs
 * and how much was paid for it. Amounts are resolved from the stored breakdown
 * so the row adds up for historical orders as well.
 */
export function ReceiptItemsCard(props: {
  order: TopupRecord
  plan?: SubscriptionPlan | null
  subscription?: UserSubscription | null
  invoice?: OrderInvoice | null
}) {
  const { t } = useTranslation()
  const statusConfig = getStatusConfig(props.order.status)
  const credited = formatCurrencyFromUSD(props.order.amount, {
    digitsLarge: 2,
    digitsSmall: 2,
    abbreviate: false,
  })
  const product = props.plan ? props.plan.title : t('Wallet top-up')
  const grantQuota =
    props.subscription?.amount_total ?? props.plan?.total_amount ?? 0
  const configuration = props.plan
    ? `${t('Plan purchase')} · ${t('Points included')} ${formatQuota(grantQuota)}`
    : `${t('Credits added')} ${credited}`
  // The plan quotes a monthly unit; the order may well have bought several of
  // them, so the row states the period the subscription runs for.
  const duration = props.plan
    ? formatSubscriptionDuration(props.subscription, props.plan, t)
    : '-'
  const servicePeriod =
    props.subscription && props.subscription.start_time > 0
      ? `${formatDate(props.subscription.start_time)} ~ ${formatDate(props.subscription.end_time)}`
      : '-'
  const instanceId = props.subscription ? `#${props.subscription.id}` : '-'

  return (
    <TitledCard
      title={t('Order items')}
      disableHoverEffect
      className='h-full'
      contentClassName='flex-1'
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('Product')}</TableHead>
            <TableHead>{t('Configuration')}</TableHead>
            <TableHead>{t('Payment Method')}</TableHead>
            <TableHead>{t('Purchase duration')}</TableHead>
            <TableHead>{t('Validity Period')}</TableHead>
            <TableHead>{t('Instance ID')}</TableHead>
            <TableHead className='text-right'>{t('Quantity')}</TableHead>
            <TableHead>{t('Status')}</TableHead>
            <TableHead className='text-right'>{t('Amount paid')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>{product}</TableCell>
            <TableCell>{configuration}</TableCell>
            <TableCell>{t('Prepaid')}</TableCell>
            <TableCell>{duration}</TableCell>
            <TableCell>{servicePeriod}</TableCell>
            <TableCell className='font-mono'>{instanceId}</TableCell>
            <TableCell className='text-right'>1</TableCell>
            <TableCell>
              <StatusBadge
                label={t(statusConfig.label)}
                variant={statusConfig.variant}
                size='sm'
                copyable={false}
              />
            </TableCell>
            <TableCell className='text-right'>
              {formatLocalCurrencyAmount(props.order.money)}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TitledCard>
  )
}
