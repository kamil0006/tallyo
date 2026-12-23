import { describe, expect, it } from 'vitest'
import { matchesSearch, searchRank } from './searchText'

describe('matchesSearch', () => {
  it('ignores accents, including ł', () => {
    expect(matchesSearch('Zapłacić rachunki', 'zaplacic')).toBe(true)
  })

  it('needs every word, in any order', () => {
    expect(matchesSearch('Zapłacić rachunki', 'rach zapł')).toBe(true)
    expect(matchesSearch('Zapłacić rachunki', 'rach dom')).toBe(false)
  })
})

describe('searchRank', () => {
  it('puts a matching name before a match in keywords', () => {
    const names = ['Finanse', 'Ostatnie transakcje', 'Transakcje']
    expect(names.sort((a, b) => searchRank(a, 'trans') - searchRank(b, 'trans'))).toEqual([
      'Transakcje',
      'Ostatnie transakcje',
      'Finanse',
    ])
  })
})
