import fs from "node:fs";
import path from "node:path";

const activeWatchers = new Map();
const ignoredDirectories = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  "coverage",
  "storage",
]);

function startRepositoryWatcher(rootPath, onChange) {
  const absoluteRoot = path.resolve(rootPath);

  // Stop the previous watcher for this repository.
  stopRepositoryWatcher(absoluteRoot);

  const watcher = fs.watch(
    absoluteRoot,
    { recursive: true },
    (eventType, filename) => {
      if (!filename) return;

      const relativePath = filename.toString().replaceAll("\\", "/");
      const parts = relativePath.split("/");

      if (parts.some((part) => ignoredDirectories.has(part))) return;

      clearTimeout(activeWatchers.get(absoluteRoot)?.timer);

      const timer = setTimeout(() => {
        onChange({
          eventType,
          file: relativePath,
        });
      }, 500);

      activeWatchers.set(absoluteRoot, { watcher, timer });
    },
  );

  activeWatchers.set(absoluteRoot, { watcher, timer: null });

  return watcher;
}

function stopRepositoryWatcher(rootPath) {
  const absoluteRoot = path.resolve(rootPath);
  const active = activeWatchers.get(absoluteRoot);

  if (!active) return;

  clearTimeout(active.timer);
  active.watcher.close();
  activeWatchers.delete(absoluteRoot);
}

export { startRepositoryWatcher, stopRepositoryWatcher };