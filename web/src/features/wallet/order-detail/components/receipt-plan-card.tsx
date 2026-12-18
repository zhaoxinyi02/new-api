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
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { TitledCard } from '@/components/ui/titled-card'
import { formatDuration, formatResetPeriod } from '@/features/subscriptions/lib'
import type {
  SubscriptionPlan,
  UserSubscription,
} from '@/features/subscriptions/types'
import { formatLocalCurrencyAmount } from '@/lib/currency'
import {
  formatNumber,
  formatQuota,
  quotaUnitsToEditableAmount,
} from '@/lib/format'
import { formatDate } from '@/lib/time'

import { ReceiptFieldGrid, type ReceiptField } from './receipt-info-card'

/** Models shown before the card offers to expand the rest of the list. */
const VISIBLE_MODELS = 12

/**
 * Plan purchase block. An offline payment can be applied to a plan instead of a
 * wallet credit; the receipt then shows what the customer bought: how many
 * points the plan grants, which models those points can call, and how long the
 * plan runs.
 */
export function ReceiptPlanCard(props: {
  plan: SubscriptionPlan
  subscription?: UserSubscription | null
  models?: string[]
}) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState(false)
  const plan = props.plan
  const subscription = props.subscription
  const models = props.models ?? []

  // The granted points are the subscription snapshot when the order created
  // one, so a multi-month plan reports everything the customer received.
  const grantQuota = subscription?.amount_total ?? plan.total_amount
  const usedQuota = subscription?.amount_used ?? 0
  const points = quotaUnitsToEditableAmount(grantQuota)
  const remaining = grantQuota - usedQuota
  const visibleModels = expanded ? models : models.slice(0, VISIBLE_MODELS)

  const fields: ReceiptField[] = [{ label: t('Plan Name'), value: plan.title }]
  fields.push({
    label: t('Plan Price'),
    value: formatLocalCurrencyAmount(plan.price_amount),
  })
  fields.push({
    label: t('Reset Period'),
    value: formatResetPeriod(plan, t),
  })
  if (subscription) {
    fields.push({
      label: t('Quota used'),
      value: formatQuota(usedQuota),
    })
    fields.push({
      label: t('Remaining quota'),
      value: formatQuota(remaining > 0 ? remaining : 0),
    })
    fields.push({
      label: t('Validity Period'),
      // A plan is sold by the day, so the period is quoted as dates only.
      value: `${formatDate(subscription.start_time)} ~ ${formatDate(subscription.end_time)}`,
      wide: true,
    })
  } else {
    fields.push({ label: t('Validity Period'), value: formatDuration(plan, t) })
  }

  return (
    <TitledCard
      title={t('Plan information')}
      description={plan.subtitle || undefined}
      disableHoverEffect
      className='h-full'
      contentClassName='flex-1'
      action={
        subscription ? (
          <Badge
            variant={subscription.status === 'active' ? 'default' : 'secondary'}
          >
            {t(subscription.status === 'active' ? 'Active' : 'Expired')}
          </Badge>
        ) : undefined
      }
    >
      <div className='flex flex-col gap-5'>
        <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
          <div className='bg-muted/40 flex min-w-0 flex-col gap-2 rounded-lg border p-4'>
            <span className='text-muted-foreground text-xs'>
              {t('Points included')}
            </span>
            <div className='flex flex-wrap items-baseline gap-x-2'>
              <span className='text-3xl font-semibold tracking-tight'>
                {formatNumber(points)}
              </span>
              <span className='text-muted-foreground text-sm'>
                {t('Points')}
              </span>
            </div>
            <span className='text-muted-foreground text-xs'>
              {t('Worth {{amount}} of model usage credit', {
                amount: formatQuota(grantQuota),
              })}
            </span>
            <div className='text-muted-foreground flex flex-wrap items-baseline gap-x-1 text-xs'>
              <span>{t('Billing units')}:</span>
              <span className='text-foreground font-medium'>
                {formatNumber(grantQuota)}
              </span>
            </div>
          </div>
          <div className='bg-muted/40 flex min-w-0 flex-col gap-2 rounded-lg border p-4'>
            <span className='text-muted-foreground text-xs'>
              {t('Available models')}
              {models.length > 0 ? ` · ${models.length}` : ''}
            </span>
            <div className='flex flex-wrap gap-1.5'>
              {visibleModels.map((model) => (
                <Badge
                  key={model}
                  variant='secondary'
                  className='font-mono text-xs'
                >
                  {model}
                </Badge>
              ))}
            </div>
            {models.length === 0 && (
              <span className='text-muted-foreground text-xs'>
                {t('No models available')}
              </span>
            )}
            {models.length > VISIBLE_MODELS && (
              <Button
                type='button'
                variant='link'
                size='sm'
                className='h-auto self-start p-0'
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
              >
                {expanded
                  ? t('Show less')
                  : t('Show all {{count}} models', { count: models.length })}
              </Button>
            )}
          </div>
        </div>
        <ReceiptFieldGrid fields={fields} />
      </div>
    </TitledCard>
  )
}
