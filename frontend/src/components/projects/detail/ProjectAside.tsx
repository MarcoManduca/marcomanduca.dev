import type { Project } from '@/types'

import { ProjectResources } from './ProjectResources'
import { ProjectStack } from './ProjectStack'
import { ProjectTopics } from './ProjectTopics'
import { QuestOrigin } from './QuestOrigin'

interface ProjectAsideProps {
  project: Project
}

/** Side column: stack, topics, resources and the quest of origin. */
export const ProjectAside = ({ project }: ProjectAsideProps) => (
  <aside className="flex flex-col gap-4">
    <ProjectStack technologies={project.technologies} />
    <ProjectTopics topics={project.topics} />
    <ProjectResources links={project.links} />
    <QuestOrigin anchor={project.quest} />
  </aside>
)
