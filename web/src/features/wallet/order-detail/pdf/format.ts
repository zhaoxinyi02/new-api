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
import { formatTimestampToDate } from '@/lib/format'
import { formatDate } from '@/lib/time'

/**
 * Format a unix-seconds timestamp for the printed PDF documents. Returns an
 * empty string for unset timestamps so contract clauses stay clean.
 */
export function formatDateTime(timestamp: number): string {
  if (!timestamp || timestamp <= 0) {
    return ''
  }
  return formatTimestampToDate(timestamp)
}

/**
 * Format a unix-seconds timestamp as a plain date. A plan's service period is
 * quoted by the day, so printing the hour and second it was bought at only adds
 * noise to the contract.
 */
export function formatDateOnly(timestamp: number): string {
  if (!timestamp || timestamp <= 0) {
    return ''
  }
  return formatDate(timestamp)
}
