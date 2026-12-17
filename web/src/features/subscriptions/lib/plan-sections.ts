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
import type { PlanRecord } from '../types'

/**
 * One rendered block of the plans page: the plans that carry the same
 * `category`, in the order the server returned them. An empty `category`
 * collects every plan without one, which renders as an untitled section.
 */
export interface PlanSection {
  category: string
  /** Index of this section's first plan within the flat plan list. */
  startIndex: number
  plans: PlanRecord[]
}

/**
 * Splits the flat, server-ordered plan list into sections by category. The
 * first plan of a category fixes where that section appears, so the plan list
 * order still decides the layout, and `startIndex` lets the caller keep
 * highlighting the first plan of the whole list.
 */
export function groupPlansByCategory(plans: PlanRecord[]): PlanSection[] {
  const sections: PlanSection[] = []
  const sectionByCategory = new Map<string, number>()
  let nextIndex = 0
  for (const record of plans) {
    const category = (record?.plan?.category || '').trim()
    let sectionIndex = sectionByCategory.get(category)
    if (sectionIndex === undefined) {
      sectionIndex = sections.length
      sectionByCategory.set(category, sectionIndex)
      sections.push({ category, startIndex: nextIndex, plans: [] })
    }
    sections[sectionIndex].plans.push(record)
    nextIndex++
  }
  return sections
}
