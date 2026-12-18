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
import { Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'

import { ErrorState } from '@/components/error-state'
import { LoadingState } from '@/components/loading-state'
import { Button } from '@/components/ui/button'
import { useStatus } from '@/hooks/use-status'

import { useOrderDetail } from '../hooks/use-order-detail'
import zhLogo from './assets/zh-logo.png'
import { OrderReceipt } from './components/order-receipt'
import { OrderPdfButton } from './pdf/order-pdf-button'

/**
 * Standalone order detail page. It replaces the old dialog so an order receipt
 * is a full page that can be linked to, refreshed, screenshotted, and opened in
 * its own tab from the wallet. The page carries its own header instead of the
 * console shell: the brand on the left is the trading platform the order was
 * settled through, so a customer opening the link sees who issued the order.
 */
export function WalletOrderDetail(props: { tradeNo: string }) {
  const { t } = useTranslation()
  const { status } = useStatus()
  const orderQuery = useOrderDetail(props.tradeNo)
  const detail = orderQuery.data
  const brand =
    detail?.platform?.trim() ||
    detail?.seller?.trim() ||
    status?.system_name ||
    t('Order details')

  let body = <LoadingState message={t('Loading...')} />
  if (orderQuery.isError) {
    body = (
      <ErrorState
        title={t('Order not found')}
        description={t(
          'The order does not exist, or you do not have permission to view it'
        )}
        onRetry={() => void orderQuery.refetch()}
      />
    )
  } else if (detail) {
    body = <OrderReceipt detail={detail} />
  }

  return (
    <div className='bg-muted/30 flex min-h-svh flex-col'>
      <header className='bg-background border-b'>
        <div className='flex w-full flex-wrap items-center gap-3 px-4 py-3 sm:px-6 lg:px-8'>
          <img
            src={zhLogo}
            alt=''
            className='ring-border/60 size-9 shrink-0 rounded-lg bg-white object-contain ring-1'
          />
          <span className='min-w-0 flex-1 truncate text-sm font-semibold sm:text-base'>
            {brand}
          </span>
          <div className='flex shrink-0 items-center gap-2'>
            <Button variant='outline' size='sm' render={<Link to='/wallet' />}>
              <ArrowLeft aria-hidden='true' />
              {t('Back to wallet')}
            </Button>
            {detail && <OrderPdfButton detail={detail} />}
          </div>
        </div>
      </header>
      {/* The receipt spans the window: a billing page is read left to right,
          so the cards fill the viewport instead of a centred column. */}
      <main className='flex w-full flex-1 flex-col gap-4 px-4 py-5 sm:gap-5 sm:px-6 sm:py-6 lg:px-8'>
        {body}
      </main>
    </div>
  )
}
