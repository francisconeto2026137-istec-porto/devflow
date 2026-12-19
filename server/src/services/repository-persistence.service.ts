
import { prisma } from "../config/database.js";

export interface RepositoryPersistenceInput {
  id: number;
  name: string;
  fullName: string;
  description: string | null;
  htmlUrl: string;
  private: boolean;
  fork: boolean;
  language: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  defaultBranch: string;
  createdAt: string;
  updatedAt: string;
  pushedAt: string | null;
  owner: {
    login: string;
    avatarUrl: string;
  };
}

export async function saveRepository(
  repository: RepositoryPersistenceInput
) {
  const data = {
    name: repository.name,
    fullName: repository.fullName,
    description: repository.description,
    htmlUrl: repository.htmlUrl,
    isPrivate: repository.private,
    isFork: repository.fork,
    language: repository.language,
    stars: repository.stars,
    forks: repository.forks,
    openIssues: repository.openIssues,
    defaultBranch: repository.defaultBranch,
    ownerLogin: repository.owner.login,
    ownerAvatarUrl: repository.owner.avatarUrl,
    githubCreatedAt: new Date(repository.createdAt),
    githubUpdatedAt: new Date(repository.updatedAt),
    pushedAt: repository.pushedAt
      ? new Date(repository.pushedAt)
      : null
  };

  return prisma.repository.upsert({
    where: {
      githubId: BigInt(repository.id)
    },
    create: {
      githubId: BigInt(repository.id),
      ...data
    },
    update: data
  });
}