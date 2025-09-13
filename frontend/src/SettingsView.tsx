import { useState, useEffect } from "react"


export function Settings(props : {setIsSettingsOpen : Function}) {
    const [crossfadeTime, setCrossfadeTime] = useState(0.0)
    const [configs, setConfigs] = useState([])
    const [selectedConfig, setSelectedConfig] = useState("")
    const [saveConfigName, setSaveConfigName] = useState("config.json")


    async function getOffset(){
      const response = await fetch("/fadeoffset")
      if (response.ok){
        const offset = await response.text()
        setCrossfadeTime(parseFloat(offset))
      }
    }

    async function getConfigs(){
      const response = await fetch("/config")
      if (response.ok){
        const configs = await response.json()
        setConfigs(configs.configs)
        setSelectedConfig(configs.configs[0])
      }
    }

    useEffect(() => {
        getOffset()
        getConfigs()
      }, [])

      useEffect(() => {
        if(Number.isNaN(crossfadeTime) || crossfadeTime == 0.0){
            setCrossfadeTime(0.1)
        }
      }, [crossfadeTime])
      

    async function sendOffset() {
        const status = await fetch("/fadeoffset", {method: 'POST', body : crossfadeTime.toString()})
        if (status.ok){
            alert("data saved")
        } else {
            alert("error")
        }
    }

    async function downloadJson() {
        const response = await fetch("/config", {method: 'FETCH', body : selectedConfig})
        if (response.ok){
            alert("data downloaded")
            const json = await response.json()
            window.localStorage.setItem("config", JSON.stringify(json))
        } else {
            alert("json download error")
        }
    }

    async function uploadJson() {
        const body = {"filename" : saveConfigName, "config" : window.localStorage.getItem("config")}
        const response = await fetch("/config", {method: 'POST', body : JSON.stringify(body)})
        if (response.ok){
            alert("data saved")
        } else {
            alert("json upload error")
        }
    }

  
  return (
    <div className="min-w-screen min-h-screen bg-gray-700 max-h-screen max-w-screen flex items-center flex-col ">
        <div className="relative w-full flex items-start pl-2 pr-2 pt-2">
            <h1 className="text-white text-2xl absolute left-1/2 transform -translate-x-1/2">SoundLodge</h1>
            <button className="text-white text-2xl ml-auto" onClick={() => {props.setIsSettingsOpen(false)}}>
                <h1>❌</h1>
            </button>
        </div>
        <div className="overflow-scroll flex w-min-screen w-screen flex-col">
          <div className="p-5">
            <label className="text-white p-2">Crossfade Offset</label>
            <input className="bg-white w-l" min={0.1} max={5} step={0.1} type="number" value={crossfadeTime} onChange={(e) => setCrossfadeTime(parseFloat(e.currentTarget.value))} />
            <button className="bg-white p-3 rounded-2xl ml-2" onClick={() => {sendOffset()}}>
              <h1>Save</h1>
            </button>    
          </div>
          <div className="p-5">
              <label className="text-white p-2">Button Config</label>
              <select className="bg-white " value={selectedConfig} onChange={(e) => {setSelectedConfig(e.currentTarget.value)}}>
                {configs.map((e) => (
                  <option value={e}>{e}</option>
                ))}
              </select>
              <button className="bg-white p-3 rounded-2xl ml-2" onClick={() => {downloadJson()}}>
                <h1>Download Config</h1>
            </button>
          </div>
          <div className="p-5">
              <label className="text-white p-2">Save Button Config</label>
              <input className="bg-white w-l" type="text" value={saveConfigName} onChange={(e) => {setSaveConfigName(e.currentTarget.value)}}/>
              <button className="bg-white p-3 rounded-2xl ml-2" onClick={() => {uploadJson()}}>
                <h1>Upload Config</h1>
            </button>
          </div>
          <iframe src="/upload" className="bg-white rounded-2xl text-2xl p-4 m-4"></iframe>
        </div> 
    </div>
  )
}