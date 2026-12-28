
function analyzeChangeImpact(files, changedFiles) {
  const dependencyMap = new Map();

  // Build reverse dependency mapping.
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

  const nodes = [];
  const edges = [];
  const edgeSet = new Set();

  // Add changed nodes.
  for (const file of changed) {
    nodes.push({
      id: file,
      type: "changed",
      depth: 0,
    });
  }

  const queue = changedFiles.map((file) => ({
    file,
    depth: 0,
  }));

  // Use index instead of queue.shift() for better performance.
  let queueIndex = 0;

  while (queueIndex < queue.length) {
    const { file, depth } = queue[queueIndex++];

    for (const dependent of dependencyMap.get(file) || []) {
      const edgeKey = `${file}->${dependent}`;

      if (!edgeSet.has(edgeKey)) {
        edgeSet.add(edgeKey);

        edges.push({
          source: file,
          target: dependent,
        });
      }

      if (visited.has(dependent)) continue;

      visited.add(dependent);

      const impactDepth = depth + 1;

      if (impactDepth === 1) {
        direct.add(dependent);
      } else {
        indirect.add(dependent);
      }

      nodes.push({
        id: dependent,
        type: impactDepth === 1 ? "direct" : "indirect",
        depth: impactDepth,
      });

      queue.push({
        file: dependent,
        depth: impactDepth,
      });
    }
  }

  return {
    changedFiles: [...changed],
    directImpact: [...direct],
    indirectImpact: [...indirect],
    totalAffected: direct.size + indirect.size,
    graph: {
      nodes,
      edges,
    },
  };
}

export { analyzeChangeImpact };
