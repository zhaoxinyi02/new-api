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
import { describe, expect, it } from 'vitest'

import type { PlanRecord } from '../../types'
import { groupPlansByCategory } from '../plan-sections'

function planRecord(id: number, category?: string): PlanRecord {
  return {
    plan: {
      id,
      title: `Plan ${id}`,
      category,
    } as PlanRecord['plan'],
  }
}

describe('groupPlansByCategory', () => {
  it('returns no sections for an empty plan list', () => {
    expect(groupPlansByCategory([])).toEqual([])
  })

  it('renders uncategorised plans as a single untitled section', () => {
    const sections = groupPlansByCategory([planRecord(1), planRecord(2)])

    expect(sections).toHaveLength(1)
    expect(sections[0].category).toBe('')
    expect(sections[0].plans.map((record) => record.plan.id)).toEqual([1, 2])
  })

  it('renders one section per category, ordered by the first plan of that category', () => {
    const sections = groupPlansByCategory([
      planRecord(3, '超额套餐'),
      planRecord(2, '超值套餐'),
      planRecord(1, '超额套餐'),
    ])

    expect(sections.map((section) => section.category)).toEqual([
      '超额套餐',
      '超值套餐',
    ])
    expect(sections[0].plans.map((record) => record.plan.id)).toEqual([3, 1])
    expect(sections[1].plans.map((record) => record.plan.id)).toEqual([2])
  })

  it('keeps the flat list index of each section so the first plan stays the highlighted one', () => {
    const sections = groupPlansByCategory([
      planRecord(1, '超额套餐'),
      planRecord(2, '超值套餐'),
      planRecord(3, '超值套餐'),
    ])

    expect(sections[0].startIndex).toBe(0)
    expect(sections[1].startIndex).toBe(1)
  })

  it('treats an untrimmed or missing category as the same untitled section', () => {
    const sections = groupPlansByCategory([
      planRecord(1, '   '),
      planRecord(2),
      planRecord(3, '超额套餐'),
    ])

    expect(sections).toHaveLength(2)
    expect(sections[0].category).toBe('')
    expect(sections[0].plans.map((record) => record.plan.id)).toEqual([1, 2])
    expect(sections[1].category).toBe('超额套餐')
  })
})
