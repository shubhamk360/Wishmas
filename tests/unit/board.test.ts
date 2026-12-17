import { expect, test } from 'vitest'
import { countdown, featured, money, treeSelection, type Wish } from '../../src/features/home/board'

test('only near-funded open letters appear, in order of remaining budget', () => {
  expect(treeSelection(featured, 0).map((w) => w.title)).toEqual([
    'School backpack',
    'Watercolour set',
    'Winter boots',
    'Woollen blanket',
  ])
  expect(money(350000)).toBe('₹3,500')
})

test('boundaries, cap, fulfilled wishes and non-monetary gifts', () => {
  const make = (targetPaise: number, raisedPaise = 0, state: Wish['state'] = 'open'): Wish => ({
    ...featured[0]!,
    methods: ['group'],
    targetPaise,
    raisedPaise,
    state,
  })
  const eligible = [make(50000), make(400000, 300000)]
  expect(
    treeSelection([
      ...eligible,
      make(50001),
      make(400000, 299999),
      make(0),
      make(100, 100),
      make(100, 0, 'fulfilled'),
      make(0, 0, 'matched'),
    ]),
  ).toEqual(eligible)
  expect(treeSelection(Array(8).fill(eligible[0]))).toHaveLength(5)
})

test('countdown handles Christmas, rollover and singular day', () => {
  expect(countdown(new Date(2026, 11, 24))).toBe('1 day until Christmas')
  expect(countdown(new Date(2026, 11, 25))).toBe('Merry Christmas!')
  expect(countdown(new Date(2026, 11, 26))).toBe('364 days until Christmas')
})
