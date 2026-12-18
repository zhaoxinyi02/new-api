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

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { TitledCard } from '@/components/ui/titled-card'
import { formatLocalCurrencyAmount } from '@/lib/currency'

import { formatTimestamp, getPaymentMethodName } from '../../lib/billing'
import type { TopupRecord } from '../../types'

/**
 * Payment section of the receipt. One row per payment attempt, printed as a
 * table so a reviewer can read the settlement figures across instead of
 * scanning a stack of label/value pairs.
 */
export function ReceiptPaymentCard(props: { order: TopupRecord }) {
  const { t } = useTranslation()

  return (
    <TitledCard
      title={t('Payment information')}
      disableHoverEffect
      className='h-full'
      contentClassName='flex-1'
    >
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t('Transaction ID')}</TableHead>
            <TableHead>{t('Payment channel')}</TableHead>
            <TableHead>{t('Transaction type')}</TableHead>
            <TableHead className='text-right'>{t('Payment fee')}</TableHead>
            <TableHead>{t('Paid at')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell className='font-mono break-all'>
              {props.order.trade_no}
            </TableCell>
            <TableCell>
              {getPaymentMethodName(props.order.payment_method, t)}
            </TableCell>
            <TableCell>{t('Consumption')}</TableCell>
            <TableCell className='text-right'>
              {formatLocalCurrencyAmount(props.order.money)}
            </TableCell>
            <TableCell>
              {formatTimestamp(props.order.complete_time ?? 0)}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
      {props.order.note && (
        <div className='text-muted-foreground mt-3 flex flex-wrap items-baseline gap-x-1 text-xs'>
          <span>{t('Payment note')}:</span>
          <span className='break-all'>{props.order.note}</span>
        </div>
      )}
    </TitledCard>
  )
}
