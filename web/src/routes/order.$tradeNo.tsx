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
import { createFileRoute, redirect } from '@tanstack/react-router'

import { WalletOrderDetail } from '@/features/wallet/order-detail'
import { resolveAuthentication } from '@/lib/auth-session'
import { useAuthStore } from '@/stores/auth-store'

/**
 * Standalone order receipt. It lives outside the console layout so the page
 * prints as a self-contained document that the wallet opens in its own tab.
 */
export const Route = createFileRoute('/order/$tradeNo')({
  beforeLoad: async ({ location }) => {
    // The page renders no console navigation, but the order endpoint is still
    // owner-scoped, so the session is resolved before the receipt loads.
    await resolveAuthentication()

    const { auth } = useAuthStore.getState()

    if (!auth.user || !auth.accessToken) {
      throw redirect({
        to: '/sign-in',
        search: { redirect: location.href },
      })
    }
  },
  component: RouteComponent,
})

function RouteComponent() {
  const { tradeNo } = Route.useParams()
  return <WalletOrderDetail tradeNo={tradeNo} />
}
