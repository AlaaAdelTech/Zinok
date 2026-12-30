import type { WorkspaceProject } from './types';

export function createProjectSlug(name: string, projects: Pick<WorkspaceProject, 'slug'>[]): string {
  const base = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'project';

  let slug = base;
  let suffix = 2;
  while (projects.some((project) => project.slug === slug)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}

export function createProjectIdentifier(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '')
    .slice(0, 6)
    .toUpperCase();
}

export function getProjectProgress(projectId: string, tasks: { projectId: string | null; status: string }[]) {
  const projectTasks = tasks.filter((task) => task.projectId === projectId);
  const completed = projectTasks.filter((task) => task.status === 'completed').length;
  return { completed, total: projectTasks.length };
}