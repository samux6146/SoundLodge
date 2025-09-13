import { useState } from "react";
import { Settings } from "./SettingsView";
import { Buttons } from "./MainView";


export default function App() {
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)

  if (isSettingsOpen){
    return <Settings setIsSettingsOpen={setIsSettingsOpen}/>
  } else {
    return <Buttons setIsSettingsOpen={setIsSettingsOpen}/>
  }
}
