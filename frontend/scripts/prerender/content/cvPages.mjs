/** Text of the pages that tell the CV: Home and About me. */
import { createElement as h } from 'react'

import { SKILL_GROUPS } from '../../../src/types/stat.ts'
import { yearsSince } from '../../../src/utils/yearsSince.ts'

import { list, profileLinks } from './elements.mjs'
import { projectList } from './projectPages.mjs'

export const home = (context) => {
  const { home: copy, about, projects } = context.copy
  return [
    h('h1', null, copy.heroName),
    h('p', null, copy.heroRole),
    h('p', null, copy.heroTagline),
    h('h2', null, about.experienceTitle),
    list(
      about.experience.map(
        ({ role, company, period }) => `${role} · ${company} (${period})`,
      ),
    ),
    h('h2', null, about.educationTitle),
    list(
      about.education.map(
        ({ degree, school, period }) => `${degree} · ${school} (${period})`,
      ),
    ),
    h('h2', null, projects.title),
    projectList(context),
    profileLinks(),
  ]
}

const experienceEntry = (entry) => [
  h('h3', null, `${entry.role} · ${entry.company}`),
  h('p', null, entry.period),
  entry.description && h('p', null, entry.description),
  ...entry.groups.flatMap(({ title, highlights }) => [
    title && h('h4', null, title),
    list(highlights),
  ]),
]

const certificate = ({ name, url }) => h('p', null, h('a', { href: url }, name))

const educationEntry = (entry) => [
  h('h3', null, entry.degree),
  h('p', null, `${entry.school} · ${entry.department} · ${entry.period}`),
  h('p', null, entry.summary),
  h('p', null, entry.areas.join(' · ')),
  list(entry.plan),
  entry.certificate && certificate(entry.certificate),
]

export const aboutMe = ({ copy: { about }, today }) => {
  const years = yearsSince(
    about.experience.map(({ start }) => start),
    today,
  )
  return [
    h('h1', null, about.title),
    h('p', null, about.subtitle),
    h('p', null, about.bio.replace('{{years}}', String(years))),
    h('h2', null, about.experienceTitle),
    ...about.experience.flatMap(experienceEntry),
    h('h2', null, about.educationTitle),
    ...about.education.flatMap(educationEntry),
    h('h2', null, about.skillsTitle),
    list([
      ...SKILL_GROUPS.map(
        (group) =>
          `${about.skillGroups[group]}: ${about.skills[group].join(', ')}`,
      ),
      `${about.languagesTitle}: ${about.languages.join(', ')}`,
    ]),
  ]
}
