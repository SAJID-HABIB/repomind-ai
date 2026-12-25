
import { useState, useRef, useEffect } from "react";

function useProjectFiles() {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [selectedFolderName, setSelectedFolderName] = useState("");
  const [folderAccessGranted, setFolderAccessGranted] = useState(false);

  const directoryHandleRef = useRef(null);
  const signatureRef = useRef("");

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
      .map((file) =>
        `${file.webkitRelativePath}:${file.size}:${file.lastModified}`,
      )
      .sort()
      .join("|");
  }

  async function readDirectory(directoryHandle, basePath = "") {
    const files = [];

    for await (const [name, handle] of directoryHandle.entries()) {
      if (handle.kind === "directory") {
        if (excludedFolders.has(name)) continue;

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

      signatureRef.current = getSignature(files);

      setSelectedFiles(files);
      setSelectedFolderName(directoryHandle.name);
      setFolderAccessGranted(true);
    } catch (error) {
      if (error.name !== "AbortError") {
        console.error("Folder selection failed:", error);
      }
    }
  };

  useEffect(() => {
    if (!folderAccessGranted) return;

    let checking = false;

    const interval = setInterval(async () => {
      if (checking || !directoryHandleRef.current) return;

      checking = true;

      try {
        const permission =
          await directoryHandleRef.current.queryPermission({
            mode: "read",
          });

        if (permission !== "granted") return;

        const files = await readDirectory(directoryHandleRef.current);
        const newSignature = getSignature(files);

        if (newSignature !== signatureRef.current) {
          signatureRef.current = newSignature;
          setSelectedFiles(files);
          console.log("Repository changes detected.");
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
    handleFolderChange,
  };
}

export default useProjectFiles;
