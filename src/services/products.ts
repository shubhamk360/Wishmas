const retailers = [
  {
    name: 'Amazon India',
    host: 'amazon.in',
    path: /^\/(?:[^/]+\/)?(?:dp|gp\/product)\/([A-Z0-9]{10})(?:\/|$)/i,
  },
  { name: 'Flipkart', host: 'flipkart.com', path: /^\/[^/]+\/p\/([\w-]+)/ },
  { name: 'Myntra', host: 'myntra.com', path: /^\/[^?#]*\/(\d+)\/buy\/?$/ },
]
export function product(url: string) {
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return
    for (const r of retailers) {
      const match = u.pathname.match(r.path)
      if (match && [r.host, 'www.' + r.host].includes(u.hostname)) {
        const pid = u.searchParams.get('pid')
        if (r.name === 'Amazon India') u.pathname = '/dp/' + match[1]
        if (r.name === 'Flipkart' && !/^\/[a-z0-9-]+\/p\/[a-z0-9_-]+$/i.test(u.pathname)) return
        if (r.name === 'Myntra' && !/^\/[a-z0-9_/-]+$/i.test(u.pathname)) return
        u.search = ''
        u.hash = ''
        if (r.name === 'Flipkart' && pid && /^[A-Z0-9]+$/.test(pid)) u.searchParams.set('pid', pid)
        return { name: r.name, id: u.searchParams.get('pid') || match[1], url: u.href }
      }
    }
  } catch {
    return
  }
}
export function safeTracking(value: string) {
  try {
    const u = new URL(value)
    return (
      u.protocol === 'https:' &&
      !u.username &&
      !u.password &&
      !u.port &&
      ['www.delhivery.com', 'www.bluedart.com', 'www.indiapost.gov.in', 'www.dhl.com'].includes(
        u.hostname,
      ) &&
      !u.search &&
      !u.hash &&
      /^\/(track|tracking|track-order|track-consignment)(\/[\w-]*)*$/i.test(u.pathname)
    )
  } catch {
    return false
  }
}
