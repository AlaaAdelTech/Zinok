export interface ProjectRunner {
  id: string;
  deviceId: string;
  directoryPath: string;
}

export interface ProjectSite {
  id: string;
  name: string;
  origins: string[];
}

export interface ProjectEnvironmentVariable {
  id: string;
  key: string;
  value: string;
}

export interface WorkspaceProject {
  id: string;
  name: string;
  slug: string;
  identifier: string;
  description: string;
  logoColor: string;
  favorite: boolean;
  mainAgentId: string | null;
  memberAgentIds: string[];
  knowledgeBaseIds: string[];
  repositories: string[];
  setupCommand: string;
  environmentVariables: ProjectEnvironmentVariable[];
  runNotes: string;
  runners: ProjectRunner[];
  sites: ProjectSite[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectDraft {
  name: string;
  mainAgentId: string | null;
  createDedicatedAgent: boolean;
  identifier: string;
  slug: string;
  logoColor: string;
}