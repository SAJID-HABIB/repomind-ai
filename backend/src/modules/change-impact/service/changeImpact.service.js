
function analyzeChangeImpact(files, changedFiles) {
  const dependencyMap = new Map();

  // Build reverse dependency mapping.
  // If A imports B, then B can affect A.
  for (const file of files) {
    for (const dependency of file.dependencies || []) {
      if (!dependencyMap.has(dependency)) {
        dependencyMap.set(dependency, []);
      }

      dependencyMap.get(dependency).push(file.file);
    }
  }

  const changed = new Set(changedFiles);
  const direct = new Set();
  const indirect = new Set();
  const visited = new Set(changed);

  const queue = changedFiles.map((file) => ({
    file,
    depth: 0,
  }));

  while (queue.length > 0) {
    const { file, depth } = queue.shift();

    for (const dependent of dependencyMap.get(file) || []) {
      if (visited.has(dependent)) continue;

      visited.add(dependent);

      if (depth === 0) {
        direct.add(dependent);
      } else {
        indirect.add(dependent);
      }

      queue.push({
        file: dependent,
        depth: depth + 1,
      });
    }
  }

  return {
    changedFiles: [...changed],
    directImpact: [...direct],
    indirectImpact: [...indirect],
    totalAffected: direct.size + indirect.size,
  };
}

export { analyzeChangeImpact };
