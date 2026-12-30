import { useState, useRef, useEffect, useCallback } from "react";

function useProjectFiles() {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [selectedFolderName, setSelectedFolderName] = useState("");
  const [folderAccessGranted, setFolderAccessGranted] = useState(false);
  const [fileChanges, setFileChanges] = useState({
    added: [],
    modified: [],
    deleted: [],
  });
  const directoryHandleRef = useRef(null);
  const signatureRef = useRef("");
  const previousFilesRef = useRef(new Map());
  const excludedFolders = new Set([
    "node_modules",
    ".git",
    "dist",
    "build",
    "coverage",
    ".next",
    ".venv",
    "venv",
    "__pycache__",
  ]);

  function getSignature(files) {
    return files
      .map(
        (file) =>
          `${file.webkitRelativePath}:${file.size}:${file.lastModified}`,
      )
      .sort()
      .join("|");
  }

  async function readDirectory(directoryHandle, basePath = "") {
    const files = [];

    for await (const [name, handle] of directoryHandle.entries()) {
      if (handle.kind === "directory") {
        const relativePath = basePath ? `${basePath}/${name}` : name;

        if (
          excludedFolders.has(name) ||
          relativePath === "backend/storage" ||
          relativePath.startsWith("backend/storage/")
        ) {
          continue;
        }

        files.push(
          ...(await readDirectory(
            handle,
            basePath ? `${basePath}/${name}` : name,
          )),
        );
      } else {
        const file = await handle.getFile();

        Object.defineProperty(file, "webkitRelativePath", {
          value: `${directoryHandleRef.current.name}/${basePath ? `${basePath}/` : ""}${name}`,
        });

        files.push(file);
      }
    }

    return files;
  }

  const handleFolderChange = async () => {
    try {
      const directoryHandle = await window.showDirectoryPicker();

      directoryHandleRef.current = directoryHandle;

      const files = await readDirectory(directoryHandle);
      previousFilesRef.current = new Map(
        files.map((file) => [
          file.webkitRelativePath,
          `${file.size}:${file.lastModified}`,
        ]),
      );

      setFileChanges({
        added: [],
        modified: [],
        deleted: [],
      });
      signatureRef.current = getSignature(files);

      setSelectedFiles(files);
      setSelectedFolderName(directoryHandle.name);
      console.log("FOLDER SELECTED:", directoryHandle.name);
      setFolderAccessGranted(true);
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Folder selection failed:", error);
      }
    }
  };
  const clearFileChanges = useCallback(() => {
    setFileChanges({
      added: [],
      modified: [],
      deleted: [],
    });
  }, []);
  useEffect(() => {
    console.log("MONITOR EFFECT:", {
      folderAccessGranted,
      selectedFolder: directoryHandleRef.current?.name,
    });

    if (!folderAccessGranted) return;

    let checking = false;
    const interval = setInterval(async () => {
      if (checking || !directoryHandleRef.current) return;
      checking = true;
      try {
        const permission = await directoryHandleRef.current.queryPermission({
          mode: "read",
        });
        if (permission !== "granted") {
          console.warn("Folder read permission is not granted:", permission);
          return;
        }
        console.log("MONITORING SCAN STARTED");
        const files = await readDirectory(directoryHandleRef.current);
        const previousFiles = previousFilesRef.current;

        const currentFilesMap = new Map(
          files.map((file) => [
            file.webkitRelativePath,
            `${file.size}:${file.lastModified}`,
          ]),
        );
        const added = [];
        const modified = [];
        const deleted = [];
        files.forEach((file) => {
          const oldSignature = previousFiles.get(file.webkitRelativePath);
          const newSignature = `${file.size}:${file.lastModified}`;

          if (!oldSignature) {
            added.push(file);
          } else if (oldSignature !== newSignature) {
            modified.push(file);
          }
        });
        previousFiles.forEach((_, filePath) => {
          if (!currentFilesMap.has(filePath)) {
            deleted.push(filePath);
          }
        });
        if (added.length || modified.length || deleted.length) {
          console.log("FILE CHANGES DETECTED:", {
            added: added.map((file) => file.webkitRelativePath),
            modified: modified.map((file) => file.webkitRelativePath),
            deleted,
          });
          setFileChanges({ added, modified, deleted });
          previousFilesRef.current = currentFilesMap;
          setSelectedFiles(files);
        }
      } catch (error) {
        console.error("Folder monitoring error:", error);
      } finally {
        checking = false;
      }
    }, 2000);

    return () => clearInterval(interval);
  }, [folderAccessGranted]);

  return {
    selectedFiles,
    selectedFolderName,
    folderAccessGranted,
    fileChanges,
    clearFileChanges,
    handleFolderChange,
  };
}
export default useProjectFiles;
