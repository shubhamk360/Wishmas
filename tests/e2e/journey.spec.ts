import { test, expect, type Page } from '@playwright/test'

const password = 'test-letters-only'
async function enter(p: Page, name: string, register = true) {
  if (register) {
    await p.getByLabel('First name').fill(name)
    await p.getByLabel('City').fill('Pune')
  }
  await p.getByLabel('Email').fill(name + '@example.org')
  await p.getByLabel('Password').fill(password)
  await p.locator('form .btn').click()
  await expect(p.locator('.signin')).toHaveAccessibleName('My Christmas')
}
test('public pages keep rehearsal tools out of sight', async ({ page }) => {
  for (const path of ['/', '/login', '/register', '/how-it-works', '/explore']) {
    await page.goto(path)
    await expect(page.locator('footer')).toBeVisible()
    await expect(page.locator('body')).not.toContainText(
      /\b(demo|simulat\w*|prototype|mock|development)\b|Sign in as (Rahul|Priya)|Clear browser data/i,
    )
  }
})

async function shot(p: Page, name: string) {
  await p.evaluate(() => document.fonts.ready)
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(p.viewportSize()!.width)
  await p.screenshot({
    path: 'test-results/' + name + '-' + p.viewportSize()!.width + '.png',
    fullPage: true,
    animations: 'disabled',
  })
}
async function post(p: Page, title: string, used = false) {
  const next = () => p.getByText('Continue', { exact: true }).click()
  if (!used) {
    await p.getByLabel('Product URL').fill('http://example.org/coat')
    await next()
    await expect(p.getByRole('alert')).toContainText('HTTPS')
    await p.getByLabel('Product URL').fill('https://www.amazon.in/dp/B012345678')
    await p.getByText('Import product details').click()
    await expect(p.getByRole('status')).toContainText('manually')
    await p.locator('input[type=file]').setInputFiles('src/assets/santa.webp')
    await expect(p.getByText('Remove photo')).toBeVisible()
  }
  await next()
  await p.getByLabel('Product name').fill(title)
  if (!used) await p.getByLabel('Estimated price').fill('1400')
  await next()
  await p.getByLabel('Your story').fill('For my early ride to class on cold mornings.')
  await next()
  if (used) {
    await p.getByLabel('Brand-new gift').uncheck()
    await p.getByLabel('Pre-loved item').check()
  } else await p.getByLabel('Group gifting').check()
  await next()
  await shot(p, 'letter')
  await p.getByText('Publish wish').click()
  await expect(p.getByText('This is your wish.', { exact: false })).toBeVisible()
}
test('three independent users, intent, save, partial, finish, matching and login', async ({
  page: a,
  context,
}) => {
  test.setTimeout(90000)
  const b = await context.newPage(),
    c = await context.newPage()
  for (const p of [a, b, c]) await p.emulateMedia({ reducedMotion: 'reduce' })
  await a.goto('/create')
  await expect(a).toHaveURL(/login/)
  await shot(a, 'login')
  await a.getByText('New here?', { exact: false }).click()
  await enter(a, 'Maya')
  await expect(a).toHaveURL(/create/)
  await post(a, 'Cycling jacket')
  const url = a.url()
  await a.reload()
  await expect(a.getByText('Edit wish')).toBeVisible()
  await b.goto('/explore')
  await b.getByRole('button', { name: 'Save Cycling jacket' }).click()
  await b.getByText('New here?', { exact: false }).click()
  await enter(b, 'Dev')
  await expect(b).toHaveURL(/explore/)
  await b.getByLabel('Search').fill('Cycling')
  await b.getByRole('button', { name: 'Unsave Cycling jacket' }).click()
  await b.getByRole('link', { name: 'Chip In Together' }).click()
  await b.getByLabel('Your pledge').fill('1000')
  await b.getByLabel('Give anonymously').check()
  await b.getByLabel('Christmas message').fill('Stay warm')
  await shot(b, 'pledge')
  await expect(b.getByText(/No money will be collected/)).toBeVisible()
  await b.getByText('Confirm pledge').click()
  await expect(b.getByRole('dialog')).toContainText('Thank you, Santa!')
  await expect(a.locator('.detail')).toContainText('₹400 left')
  await expect(a.getByText('Edit wish')).toHaveCount(0)
  await c.goto('/wish-tree')
  const orb = c.getByRole('button', { name: /Help Cycling jacket/ })
  await orb.hover()
  await expect(orb.locator('.bubble')).toBeVisible()
  await shot(c, 'tree')
  await orb.click()
  await c.getByText('Sign in to give').click()
  await c.getByText('New here?', { exact: false }).click()
  await enter(c, 'Ria')
  await c.getByText('Full gift').click()
  await c.getByText('Confirm pledge').click()
  await expect(c.getByText('Wish fulfilled!')).toBeVisible()
  await c.getByText('Continue browsing').click()
  await expect(orb).toHaveCount(0)
  await expect(a.locator('.detail')).toContainText('Fully pledged')
  await b.goto('/explore?show=Completed')
  await expect(b.getByText('Cycling jacket')).toBeVisible()
  await a.goto('/create')
  await post(a, 'Spare size seven boots', true)
  await b.goto('/pre-loved')
  await b
    .locator('article')
    .filter({ hasText: 'Spare size' })
    .getByText('I Have Something Similar')
    .click()
  await b.getByLabel('Description').fill('Size seven and barely worn')
  await b.locator('input[type=file]').setInputFiles('src/assets/santa.webp')
  await expect(b.getByText('Remove photo')).toBeVisible()
  await b.getByText('Send offer').click()
  await expect(b.getByText('Offer sent!')).toBeVisible()
  await a.goto('/dashboard')
  await expect(a.getByText('Anonymous Santa', { exact: false })).toBeVisible()
  await approve(a)
  await expect(a.getByText('accepted', { exact: true })).toBeVisible()
  await shot(a, 'dashboard')
  await b.goto('/dashboard')
  await expect(b.getByText('accepted', { exact: true })).toBeVisible()
  await b.getByText('Delivery · reserved').click()
  await b.getByText('Mark as shipped').click()
  await a.getByText('Delivery · shipped').click()
  await a.getByText('Confirm receipt').click()
  await expect(a.getByText('Wish fulfilled!')).toBeVisible()
  await b.goto('/dashboard')
  await b.getByText('Sign out').click()
  await expect(b).toHaveURL(/5173\/$/)
  await b.goto('/login')
  await enter(b, 'Dev', false)
  await expect(b.locator('.impact')).toContainText('₹1,000')
  await b.goto(url)
  await expect(b.locator('.detail')).toContainText('Fully pledged')
})
test('two donors race to complete a letter', async ({ page, context }) => {
  test.setTimeout(45000)
  const other = await context.newPage()
  for (const [i, p] of [page, other].entries()) {
    await p.goto('/register')
    await enter(p, i ? 'Sid' : 'Jay')
    await p.goto('/wish/seed1?give=seed1')
    await p.getByText('Full gift').click()
  }
  await Promise.all(
    [page, other].map((p) =>
      p.locator('dialog form').evaluate((form) => (form as HTMLFormElement).requestSubmit()),
    ),
  )
  await expect
    .poll(async () =>
      Promise.all([page, other].map((p) => p.locator('.celebrate').count())).then((a) => a[0]! + a[1]!),
    )
    .toBe(1)
  for (const p of [page, other]) await expect(p.locator('.detail')).toContainText('₹1,200 pledged')
})
test('edit, pagination, decline, resend, profile and saved state', async ({ page, context }) => {
  test.setTimeout(50000)
  await page.goto('/register')
  await enter(page, 'Sam')
  await page.getByText('Edit profile').click()
  await page.getByLabel('City').fill('Leh')
  await page.getByText('Save profile').click()
  await expect(page.getByText('Sam · Leh')).toBeVisible()
  await page.goto('/create')
  await post(page, 'Wool scarf', true)
  await page.getByText('Edit wish').click()
  await page.getByText('Continue', { exact: true }).click()
  await page.getByLabel('Product name').fill('Knitted scarf')
  for (let i = 0; i < 3; i++) await page.getByText('Continue', { exact: true }).click()
  await page.getByText('Save changes').click()
  await expect(page.getByRole('heading', { name: 'Knitted scarf' })).toBeVisible()
  const other = await context.newPage()
  await other.goto('/register')
  await enter(other, 'Aman')
  await other.goto('/explore')
  await other.getByText('Next', { exact: true }).click()
  await expect(other.locator('article')).toHaveCount(6)
  await other.getByLabel('City').selectOption('Leh')
  await expect(other.getByText('Knitted scarf')).toBeVisible()
  await other.getByRole('button', { name: 'Save Knitted scarf' }).click()
  await expect(other.getByRole('button', { name: 'Unsave Knitted scarf' })).toBeVisible()
  await other.reload()
  await expect(other.getByRole('button', { name: 'Unsave Knitted scarf' })).toBeVisible()
  await other.getByText('I Have Something Similar').click()
  await other.getByLabel('Description').fill('Blue')
  await other.getByText('Send offer').click()
  await expect(other.getByText('Offer sent!')).toBeVisible()
  await page.goto('/dashboard')
  await page.getByText('Decline').click()
  await expect(page.getByText('declined', { exact: true })).toBeVisible()
  await other.reload()
  await expect(other.getByText('Send offer')).toBeVisible()
  await other.getByLabel('Description').fill('Red')
  await other.getByText('Send offer').click()
  await approve(page)
  await expect(page.getByText('accepted', { exact: true })).toBeVisible()
})

async function approve(p: Page) {
  await p.getByText('Accept', { exact: true }).click()
  await p.getByText('Add address').click()
  await p.getByLabel('I agree').check()
  await p.getByText('Approve and reserve').click()
}
test('direct gift, consent, shipment, receipt and private card', async ({ page: a, context }) => {
  test.setTimeout(70000)
  const b = await context.newPage()
  for (const [p, name] of [
    [a, 'Maya'],
    [b, 'Dev'],
  ] as const) {
    await p.goto('/register')
    await enter(p, name)
  }
  await a.goto('/create')
  await post(a, 'Coat')
  await b.goto(a.url())
  await b.getByText('Gift This', { exact: true }).first().click()
  await b.getByLabel('Appear as Secret Santa').check()
  await b.getByText('Send offer').click()
  await expect(b.getByText('Offer sent!')).toBeVisible()
  await a.goto('/dashboard')
  await approve(a)
  await b.goto('/dashboard')
  await b.getByText('Delivery · reserved').click()
  await b.getByText('View delivery details').click()
  await expect(b.getByText('Copy Address')).toBeVisible()
  await shot(b, 'delivery')
  await b.getByText('Mark as ordered').click()
  await b.getByText('Mark as shipped').click()
  await a.getByText('Delivery · shipped').click()
  await a.getByText('Confirm receipt').click()
  await a.getByText('Write thank-you postcard').click()
  await a.getByLabel('Thank-you message').fill('So warm!')
  await a.getByText('Send postcard').click()
  await b.getByText('Open postcard').click()
  await b.getByText('Unseal your letter').click()
  await expect(b.locator('.thanks')).toContainText('So warm!')
  await shot(b, 'thank-you')
})

test('competing approvals from separate tabs leave one reservation', async ({ page, context }) => {
  const other = await context.newPage()
  for (const [i, p] of [page, other].entries()) {
    await p.goto('/login?tools=1')
    await p.getByText('Sign in as Rahul').click()
    const hats = p
      .locator('.entry')
      .filter({ hasText: 'Winter hat' })
      .filter({ hasText: 'pending' })
    await expect(hats).toHaveCount(2)
    await hats.nth(i).getByText('Accept', { exact: true }).click()
    await p.getByLabel('I agree').check()
  }
  await Promise.all(
    [page, other].map((p) =>
      p.getByText('Approve and reserve').evaluate((button) => (button as HTMLButtonElement).click()),
    ),
  )
  for (const p of [page, other]) {
    const hats = p.locator('.entry').filter({ hasText: 'Winter hat' })
    await expect(hats.filter({ hasText: 'accepted' })).toHaveCount(1)
    await expect(hats.filter({ hasText: 'declined' })).toHaveCount(1)
  }
  await page.getByRole('link', { name: 'Notifications' }).first().click()
  await page.getByText('Mark all as read').click()
  await expect(page.getByText('Mark as read', { exact: true })).toHaveCount(0)
})
