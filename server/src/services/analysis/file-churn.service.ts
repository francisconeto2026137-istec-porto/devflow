
export interface ChangedFileRecord {
  filename: string;
  status: string;
  additions: number;
  deletions: number;
  changes: number;
}

export interface FileChurn {
  filename: string;
  changes: number;
  additions: number;
  deletions: number;
  commits: number;
}

export function analyzeFileChurn(
  commits: ChangedFileRecord[][]
): FileChurn[] {
  const fileStats = new Map<string, FileChurn>();

  for (const commitFiles of commits) {
    const filesInCommit = new Set<string>();

    for (const file of commitFiles) {
      const current = fileStats.get(file.filename) ?? {
        filename: file.filename,
        changes: 0,
        additions: 0,
        deletions: 0,
        commits: 0
      };

      current.changes += file.changes;
      current.additions += file.additions;
      current.deletions += file.deletions;

      if (!filesInCommit.has(file.filename)) {
        current.commits += 1;
        filesInCommit.add(file.filename);
      }

      fileStats.set(file.filename, current);
    }
  }

  return [...fileStats.values()].sort(
    (a, b) => b.changes - a.changes
  );
}