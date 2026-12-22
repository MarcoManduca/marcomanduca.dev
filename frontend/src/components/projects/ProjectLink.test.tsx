import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { projectsApi } from '@/services/projectsApi'
import { projectsFixture } from '@/test/mocks/fixtures'
import { renderWithProviders } from '@/test/utils'

import { ProjectLink } from './ProjectLink'

const [project] = projectsFixture

describe('ProjectLink', () => {
  it('leads to the page of the project', () => {
    renderWithProviders(<ProjectLink slug={project.slug}>Open</ProjectLink>)

    expect(screen.getByRole('link', { name: 'Open' })).toHaveAttribute(
      'href',
      `/projects/${project.slug}`,
    )
  })

  it('has the project ready before the click', async () => {
    const { store } = renderWithProviders(
      <ProjectLink slug={project.slug}>Open</ProjectLink>,
    )
    const cached = () =>
      projectsApi.endpoints.getProjectBySlug.select(project.slug)(
        store.getState(),
      ).data
    expect(cached()).toBeUndefined()

    await userEvent.hover(screen.getByRole('link', { name: 'Open' }))

    await waitFor(() => expect(cached()?.slug).toBe(project.slug))
  })
})
