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
import type { TFunction } from 'i18next'
import { describe, expect, it } from 'vitest'

import type { SubscriptionPlan, UserSubscription } from '../../types'
import { formatSubscriptionDuration } from '../format'

/** Minimal translator: the unit names the helper asks for. */
const t = ((key: string) => key) as unknown as TFunction

const monthlyPlan = {
  duration_unit: 'month',
  duration_value: 1,
} as Partial<SubscriptionPlan>

function subscription(days: number): Partial<UserSubscription> {
  const start = 1796806613
  return { start_time: start, end_time: start + days * 86400 }
}

describe('formatSubscriptionDuration', () => {
  it('quotes a twelve-month subscription in months rather than the plan unit', () => {
    expect(formatSubscriptionDuration(subscription(365), monthlyPlan, t)).toBe(
      '12 months'
    )
  })

  it('keeps a single-period subscription at the plan unit', () => {
    // December 7 to January 7 is one calendar month.
    expect(
      formatSubscriptionDuration(
        { start_time: 1796625305, end_time: 1796625305 + 31 * 86400 },
        monthlyPlan,
        t
      )
    ).toBe('1 months')
  })

  it('quotes a two-period subscription as two months', () => {
    expect(formatSubscriptionDuration(subscription(62), monthlyPlan, t)).toBe(
      '2 months'
    )
  })

  it('falls back to days when the period is not whole months', () => {
    expect(formatSubscriptionDuration(subscription(10), monthlyPlan, t)).toBe(
      '10 days'
    )
  })

  it('uses the plan duration when no subscription is on file', () => {
    expect(formatSubscriptionDuration(null, monthlyPlan, t)).toBe('1 months')
  })
})
