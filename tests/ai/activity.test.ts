import { describe, expect, it } from 'vitest'
import data from '../../lib/activity.json'
import { calendar, say, total, until, weeks, year } from '../../lib/activity'

describe('the contribution calendar', () => {
  const days = calendar.flat().filter(d => d !== null)
  it('has every day of the year once, in order', () => { expect(days.length).toBe(year % 4 ? 365 : 366); expect(say(days[0].date)).toBe('1 January'); expect(say(days.at(-1)!.date)).toBe('31 December'); days.slice(1).forEach((d, i) => expect(+d.date - +days[i].date).toBe(864e5)) })
  it('starts each week on Sunday', () => calendar.forEach(w => { expect(w.length).toBe(7); w.forEach((d, i) => { if (d) expect(d.date.getUTCDay()).toBe(i) }) }))
  it('keeps every number', () => { expect(days.filter(d => d.count !== null).map(d => d.count)).toEqual(data.counts); expect(weeks.reduce((a, b) => a + b, 0)).toBe(total); expect(weeks.length).toBeLessThanOrEqual(calendar.length); expect(+days.filter(d => d.count !== null).at(-1)!.date).toBe(+until) })
  it('gives work a tone and an empty day none', () => days.forEach(d => { expect(d.tone > 0).toBe(!!d.count); expect(d.tone).toBeLessThanOrEqual(4) }))
})
