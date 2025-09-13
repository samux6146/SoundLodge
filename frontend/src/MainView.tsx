import { useState, useEffect } from "react";
import { ButtonMatrix } from "./ButtonMatrix";
import {useInterval} from "./useInterval"
import { Configurator } from "./Configurator"


export function Buttons(props : {setIsSettingsOpen : Function}) {
    
    const [fileList, setFileList] = useState([])
    const [playing, setPlaying] = useState("")
    const [config, setConfig] = useState({})
    const [editButtons, setEditButtons] = useState(false)
    
    useEffect(() => {
        const conf = window.localStorage.getItem("config")
        if (conf != null){
            setConfig(JSON.parse(conf))
        }else{
            setConfig({})
        }
    }, [])
  
    useInterval(async () => {
      const response = await fetch("/title")
        if (response.ok){
          const title = await response.text()
          setPlaying(title)
        }
    }, 1000)

  useEffect(() => {
    async function getMp3List(){
      const response = await fetch("/list")
      if (response.ok){
        const json = await response.json()
        setFileList(json.files)
      }
    }

    getMp3List()
  }, [])

  
  return (
    <div className="min-w-screen min-h-screen bg-gray-700 max-h-screen max-w-screen flex items-center flex-col">
        <div className="relative w-full flex items-start pl-2 pr-2 pt-2">
            <button className="text-white text-2xl mr-auto" onClick={() => {setEditButtons(!editButtons)}}>
              <h1>{editButtons? "❌" : "✏️"}</h1>
            </button>
            <h1 className="text-white text-2xl absolute left-1/2 transform -translate-x-1/2">SoundLodge</h1>
            <button className="text-white text-2xl ml-auto" onClick={() => {props.setIsSettingsOpen(true)}}>
              <h1>⚙️</h1>
            </button>
        </div>
        {editButtons?
          <Configurator endpoints={fileList} initialConfig={config} setMainConfig={setConfig}/>
          :
          <ButtonMatrix playing={playing} config={config}/>
        }
    </div>
  )
}
