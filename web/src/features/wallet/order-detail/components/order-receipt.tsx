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
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'

import { CopyButton } from '@/components/copy-button'
import { StatusBadge } from '@/components/status-badge'
import { getUserModels } from '@/lib/api'

import { formatTimestamp, getStatusConfig } from '../../lib/billing'
import type { TopupOrderDetail } from '../../types'
import { deriveAccountCode } from '../pdf/account-code'
import { ReceiptAmountCard } from './receipt-amount-card'
import { ReceiptInfoCard, type ReceiptField } from './receipt-info-card'
import { ReceiptItemsCard } from './receipt-items-card'
import { ReceiptPaymentCard } from './receipt-payment-card'
import { ReceiptPlanCard } from './receipt-plan-card'

/**
 * Full order receipt: order number and status, the amount breakdown, what the
 * order bought, the order and payment details, and the line item table. Every
 * value comes from the stored order, so the page can be screenshotted as
 * payment proof.
 */
export function OrderReceipt(props: { detail: TopupOrderDetail }) {
  const { t } = useTranslation()

  const order = props.detail.order
  const statusConfig = getStatusConfig(order.status)
  const accountCode =
    props.detail.account_code ?? deriveAccountCode(order.user_id)
  const payer = props.detail.payer || `${t('Account code')}: ${accountCode}`
  const seller = props.detail.seller

  // Plan receipts name the models the granted points can call. The list is the
  // buyer's current entitlement, so a plan purchase is only queried for it.
  const modelsQuery = useQuery({
    queryKey: ['order-receipt', 'available-models'],
    queryFn: async () => {
      const result = await getUserModels()
      return Array.isArray(result.data) ? result.data : []
    },
    enabled: Boolean(props.detail.plan),
    staleTime: 5 * 60 * 1000,
  })

  const orderFields: ReceiptField[] = [
    { label: t('Order type'), value: t('New purchase') },
    { label: t('Order ID'), value: order.id, mono: true },
    { label: t('Created at'), value: formatTimestamp(order.create_time) },
    { label: t('Payment Method'), value: t('Prepaid') },
    { label: t('Order account'), value: accountCode },
    { label: t('Buyer account'), value: payer },
    { label: t('Payer account'), value: payer },
  ]
  // The receipt carries the service entity and nothing else about who sold the
  // order: the trading platform is already the page brand above, so repeating
  // it here only competed with the entity a reimbursement form asks for.
  if (seller) {
    orderFields.push({ label: t('Service entity'), value: seller })
  }

  return (
    <>
      <div className='flex flex-wrap items-center gap-2'>
        <h2 className='text-lg font-semibold tracking-tight'>
          {t('Order details')}
        </h2>
        <code className='font-mono text-sm font-medium'>{order.trade_no}</code>
        <CopyButton value={order.trade_no} />
        <StatusBadge
          label={t(statusConfig.label)}
          variant={statusConfig.variant}
          copyable={false}
        />
      </div>

      <ReceiptAmountCard
        order={order}
        plan={props.detail.plan}
        subscription={props.detail.subscription}
        invoice={props.detail.invoice}
      />

      {/* Two cards per row once the window is wide enough to hold both
          comfortably: the whole receipt then stays on one screen instead of
          needing a scroll per section. Narrower windows keep the single column
          the way the receipt has always stacked. */}
      <div className='flex flex-col gap-4 xl:gap-5'>
        <div className='grid grid-cols-1 gap-4 min-[1800px]:grid-cols-12 min-[1800px]:gap-5'>
          {props.detail.plan && (
            <div className='min-w-0 min-[1800px]:col-span-7'>
              <ReceiptPlanCard
                plan={props.detail.plan}
                subscription={props.detail.subscription}
                models={modelsQuery.data}
              />
            </div>
          )}
          <div
            className={
              props.detail.plan
                ? 'min-w-0 min-[1800px]:col-span-5'
                : 'min-w-0 min-[1800px]:col-span-12'
            }
          >
            <ReceiptInfoCard
              title={t('Basic information')}
              fields={orderFields}
            />
          </div>
        </div>

        <div className='grid grid-cols-1 gap-4 min-[1800px]:grid-cols-12 min-[1800px]:gap-5'>
          <div className='min-w-0 min-[1800px]:col-span-7'>
            <ReceiptItemsCard
              order={order}
              plan={props.detail.plan}
              subscription={props.detail.subscription}
              invoice={props.detail.invoice}
            />
          </div>
          <div className='min-w-0 min-[1800px]:col-span-5'>
            <ReceiptPaymentCard order={order} />
          </div>
        </div>
      </div>
    </>
  )
}
