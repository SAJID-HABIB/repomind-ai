
function detectRepositoryChanges(previousSnapshot, currentSnapshot) {
  const previousFiles = previousSnapshot?.files || {};
  const currentFiles = currentSnapshot?.files || {};

  const added = [];
  const modified = [];
  const deleted = [];

  // Check new and modified files
  for (const [filePath, currentFile] of Object.entries(currentFiles)) {
    const previousFile = previousFiles[filePath];

    if (!previousFile) {
      added.push(filePath);
    } else if (previousFile.hash !== currentFile.hash) {
      modified.push(filePath);
    }
  }

  // Check deleted files
  for (const filePath of Object.keys(previousFiles)) {
    if (!Object.hasOwn(currentFiles, filePath)) {
  deleted.push(filePath);
}
  }

  return {
    summary: {
      totalAdded: added.length,
      totalModified: modified.length,
      totalDeleted: deleted.length,
      totalChanges: added.length + modified.length + deleted.length,
    },
    changes: {
      added,
      modified,
      deleted,
    },
  };
}

export { detectRepositoryChanges };
