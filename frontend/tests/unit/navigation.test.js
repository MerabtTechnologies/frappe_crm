import { getNavigationItems, navigationItems } from '@/utils/navigation'

describe('navigationItems', () => {
  it('uses unique route names', () => {
    const routes = navigationItems.map((item) => item.route)
    expect(new Set(routes).size).toBe(routes.length)
  })

  it('omits desktop-only destinations on mobile', () => {
    const mobileRoutes = getNavigationItems({ mobile: true }).map(
      (item) => item.route,
    )
    expect(mobileRoutes).not.toContain('Home')
    expect(mobileRoutes).not.toContain('Dashboard')
    expect(mobileRoutes).not.toContain('Calendar')
    expect(mobileRoutes).toContain('Leads')
  })

  it('shows Smart Pro pages to project managers only when enabled', () => {
    const routes = (smartPro) =>
      getNavigationItems({ projectManager: true, smartPro }).map(
        (item) => item.route,
      )

    expect(routes(undefined)).toEqual(
      expect.arrayContaining(['Projects', 'Project Tasks', 'Project Dashboard']),
    )
    expect(routes(true)).toEqual(expect.arrayContaining(['Projects']))
    expect(routes(false)).not.toEqual(
      expect.arrayContaining(['Projects', 'Project Tasks', 'Project Dashboard']),
    )
    expect(routes(false)).toContain('Leads')
  })
})
