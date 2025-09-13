import { useState, useEffect } from "react";
import { isLandscape } from "./ScreenOrientation";



// --- Helpers ---
function resolvePointer(root: any, pointer: string) {
  if (!pointer) return root;
  const parts = pointer.split("/").filter(Boolean);

  let current = root;
  for (const part of parts) {
    if (current[part]?.type === "folder") {
      current = current[part].buttons;
    } else {
      current = current[part];
    }
  }
  return current;
}

function joinPath(base: string, next: string) {
  const parts = (base + "/" + next).split("/").filter(Boolean);
  return "/" + parts.join("/");
}

// --- Components ---
export function ButtonMatrix(props : {playing : string, config : any}) {
    const [jsonPointer, setjsonPointer] = useState("");
    
    const currentLevel = resolvePointer(props.config, jsonPointer);

  return (
    <div
      className={`grid overflof-scroll gap-2 w-full h-full p-3 ${
        isLandscape() ? "grid-cols-5 grid-rows-2" : "grid-cols-3 grid-rows-4"
      }`}
    >
      {Object.keys(currentLevel).map((key) => {
        const item = (currentLevel as any)[key];
        if (item.type === "folder") {
          return (
            <FolderButton
              key={jsonPointer + key}
              title={item.title}
              endpoint={key}
              jsonPointer={jsonPointer}
              setjsonPointer={setjsonPointer}
            />
          );
        } else {
          return (
            <SoundButton
              key={jsonPointer + key}
              title={item.title}
              endpoint={item.endpoint}
              playing={props.playing}
            />
          );
        }
      })}
      {jsonPointer !== "" && (
        <BackButton jsonPointer={jsonPointer} setjsonPointer={setjsonPointer} />
      )}
    </div>
  );
}

function SoundButton(props: {
  title: string;
  endpoint: string;
  playing: string;
}) {
  const [IsActive, setIsActive] = useState(false);

  useEffect(() => {
    if (props.playing == props.endpoint) {
      setIsActive(true);
    } else {
      setIsActive(false);
    }
  }, [props.playing]);

  return (
    <button
      className={`text-white overflow-clip text-xs ${
        IsActive ? "bg-green-400" : "bg-red-400"
      } font-bold py-2 px-4 rounded-2xl aspect-square`}
      onClick={async () => {
        if (IsActive) {
          const response = await fetch(`/stop`);
          if (response.ok) {
            setIsActive(false);
          }
        } else {
          const response = await fetch(`/play/${props.endpoint}`);
          if (response.status === 200) {
            setIsActive(true);
          } else {
            setIsActive(false);
          }
        }
      }}
    >
      {props.title}
    </button>
  );
}

function FolderButton(props: {
  title: string;
  endpoint: string;
  jsonPointer: string;
  setjsonPointer: Function;
}) {
  return (
    <button
      className="text-white overflow-clip text-xs bg-blue-400 font-bold py-2 px-4 rounded-2xl aspect-square"
      onClick={() => {
        props.setjsonPointer(joinPath(props.jsonPointer, props.endpoint));
      }}
    >
      {props.title}
    </button>
  );
}

function BackButton(props: {
  jsonPointer: string;
  setjsonPointer: Function;
}) {
  return (
    <button
      className="text-white overflow-clip text-xs bg-orange-400 font-bold py-2 px-4 rounded-2xl aspect-square"
      onClick={() => {
        const path = props.jsonPointer.split("/").filter(Boolean);
        path.pop();
        props.setjsonPointer(path.length ? "/" + path.join("/") : "");
      }}
    >
      Back
    </button>
  );
}