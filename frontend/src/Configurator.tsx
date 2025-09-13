import { useState, useEffect } from "react";

// Types
interface SoundButtonConfig {
  type: "sound";
  title: string;
  endpoint: string;
}

interface FolderConfig {
  type: "folder";
  title: string;
  buttons: Config;
}

export type Config = Record<string, SoundButtonConfig | FolderConfig>;

// --- Helpers ---
function joinPath(base: string, next: string) {
  const parts = (base + "/" + next).split("/").filter(Boolean);
  return "/" + parts.join("/");
}

function resolvePointer(root: Config, pointer: string): Config {
  if (!pointer) return root;
  const parts = pointer.split("/").filter(Boolean);
  let current: any = root;
  for (const part of parts) {
    current = current[part].type === "folder" ? current[part].buttons : current[part];
  }
  return current;
}

// --- Component ---
export function Configurator({ endpoints, initialConfig, setMainConfig }: { endpoints: string[]; initialConfig?: Config; setMainConfig: Function }) {
  const [config, setConfig] = useState<Config>({});
  const [jsonPointer, setJsonPointer] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [newType, setNewType] = useState<"sound" | "folder">("sound");
  const [newTitle, setNewTitle] = useState("");
  const [newEndpoint, setNewEndpoint] = useState(endpoints[0] || "");

  useEffect(() => {
    if (initialConfig) {
      setConfig(initialConfig);
    }
  }, [initialConfig]);

  const currentLevel = resolvePointer(config, jsonPointer);
  const isRoot = jsonPointer === "";
  const maxButtons = isRoot ? 10 : 9;

  function openAddModal(type: "sound" | "folder") {
    setNewType(type);
    setNewTitle("");
    setNewEndpoint(endpoints[0] || "");
    setShowModal(true);
  }

  function confirmAdd() {
    if (Object.keys(currentLevel).length >= maxButtons) return;
    const id = `${newType}_${Date.now()}`;
    if (newType === "sound") {
      currentLevel[id] = {
        type: "sound",
        title: newTitle || "New Sound",
        endpoint: newEndpoint,
      };
    } else {
      currentLevel[id] = {
        type: "folder",
        title: newTitle || "New Folder",
        buttons: {},
      };
    }
    setConfig({ ...config });
    setShowModal(false);
  }

  function updateItem(key: string, field: string, value: string) {
    (currentLevel as any)[key][field] = value;
    setConfig({ ...config });
  }

  function deleteItem(key: string) {
    delete currentLevel[key];
    setConfig({ ...config });
  }

  function goBack() {
    const path = jsonPointer.split("/").filter(Boolean);
    path.pop();
    setJsonPointer(path.length ? "/" + path.join("/") : "");
  }

  function saveConfig() {
    console.log("Generated config:", config);
    window.localStorage.setItem("config", JSON.stringify(config))
    setMainConfig(config)
    alert("config saved")
  }

  return (
    <div className="p-4 space-y-4 overflow-scroll">
      <div className="flex flex-wrap gap-2">
        <button
          className="bg-green-500 text-white px-3 py-2 rounded-2xl"
          onClick={() => openAddModal("sound")}
          disabled={Object.keys(currentLevel).length >= maxButtons}
        >
          + Sound
        </button>
        <button
          className="bg-blue-500 text-white px-3 py-2 rounded-2xl"
          onClick={() => openAddModal("folder")}
          disabled={Object.keys(currentLevel).length >= maxButtons}
        >
          + Folder
        </button>
        {!isRoot && (
          <button className="bg-orange-500 text-white px-3 py-2 rounded-2xl" onClick={goBack}>
            ⬅ Back
          </button>
        )}
        <button className="bg-purple-500 text-white px-3 py-2 rounded-2xl" onClick={saveConfig}>
          Save
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {Object.keys(currentLevel).map((key) => {
          const item = (currentLevel as any)[key];
          if (item.type === "folder") {
            return (
              <div key={key} className="border p-3 rounded-2xl bg-blue-200">
                <input
                  className="w-full mb-2 px-2 py-1 rounded"
                  value={item.title}
                  onChange={(e) => updateItem(key, "title", e.target.value)}
                />
                <button
                  className="bg-blue-500 text-white w-full py-2 rounded-2xl mb-2"
                  onClick={() => setJsonPointer(joinPath(jsonPointer, key))}
                >
                  Open Folder
                </button>
                <button
                  className="bg-red-500 text-white w-full py-2 rounded-2xl"
                  onClick={() => deleteItem(key)}
                >
                  Delete
                </button>
              </div>
            );
          } else {
            return (
              <div key={key} className="border p-3 rounded-2xl bg-green-200">
                <input
                  className="w-full mb-2 px-2 py-1 rounded"
                  value={item.title}
                  onChange={(e) => updateItem(key, "title", e.target.value)}
                />
                <select
                  className="w-full mb-2 px-2 py-1 rounded"
                  value={item.endpoint}
                  onChange={(e) => updateItem(key, "endpoint", e.target.value)}
                >
                  {endpoints.map((ep) => (
                    <option key={ep} value={ep}>
                      {ep}
                    </option>
                  ))}
                </select>
                <button
                  className="bg-red-500 text-white w-full py-2 rounded-2xl"
                  onClick={() => deleteItem(key)}
                >
                  Delete
                </button>
              </div>
            );
          }
        })}
      </div>

      {showModal && (
        <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 z-50">
          <div className="bg-white rounded-2xl p-4 w-80 space-y-3">
            <h2 className="text-lg font-bold">
              Add {newType === "sound" ? "Sound" : "Folder"}
            </h2>
            <input
              className="w-full px-2 py-1 border rounded"
              placeholder="Title"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
            {newType === "sound" && (
              <select
                className="w-full px-2 py-1 border rounded"
                value={newEndpoint}
                onChange={(e) => setNewEndpoint(e.target.value)}
              >
                {endpoints.map((ep) => (
                  <option key={ep} value={ep}>
                    {ep}
                  </option>
                ))}
              </select>
            )}
            <div className="flex justify-end gap-2">
              <button
                className="bg-gray-400 text-white px-3 py-1 rounded-2xl"
                onClick={() => setShowModal(false)}
              >
                Cancel
              </button>
              <button
                className="bg-green-500 text-white px-3 py-1 rounded-2xl"
                onClick={confirmAdd}
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}