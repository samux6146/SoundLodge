from starlette.applications import Starlette
from starlette.responses import HTMLResponse, JSONResponse, Response, RedirectResponse
from starlette.routing import Mount, Route
from starlette.staticfiles import StaticFiles
from starlette.endpoints import HTTPEndpoint
from starlette.datastructures import UploadFile
import shutil
import os

from SoundManager import SoundManager

mp3_folder_path = "./mp3/"
configs_folder_path = "./buttonConfigs/"

player = SoundManager(mp3_folder_path)


async def home(request):
    html = ""
    with open("dist/index.html") as f:
        html = f.read()
    return HTMLResponse(html)

async def mp3_list(request):
    json = {"files" : player.mp3_list()}
    return JSONResponse(json)

async def play(request):
    filename = request.path_params['filename']
    if filename in player.mp3_list():
        player.play(filename)
        return Response(status_code=200)
    return Response(status_code=404)

async def stop(request):
    player.stop()
    return Response(status_code=200)

async def title(request):
    title = player.get_current_title()
    return Response(title, status_code=200)

class Fade_offset(HTTPEndpoint):
    async def get(self, request):
        fade_offset = str(player.crossfade_time)
        return Response(fade_offset, status_code=200)
    
    async def post(self, request):
        offset = float(await request.body())
        if offset:
            player.set_crossfade_time(offset)
            print(player.crossfade_time)
            return Response(status_code=200)
        print(player.crossfade_time)
        return Response(status_code=400)
    

async def upload_file(request):
    form = await request.form()
    file: UploadFile = form['file']  # get the file from the form
    file_location = f"{mp3_folder_path}{file.filename}"
    
    # Save the uploaded file to disk
    with open(file_location, "wb") as f:
        shutil.copyfileobj(file.file, f)
    
    return RedirectResponse(url='/upload', status_code=303)


async def upload(request):
    html_content = """
    <html>
        <body>
            <h1>Upload a file</h1>
            <form onsubmit="alt()" action="/upload" method="post" enctype="multipart/form-data">
                <input type="file" name="file" accept=".mp3">
                <input type="submit">
            </form>
            <script>
                function alt(){
                    alert("file uploaded")
                }
            </script>
        </body>
    </html>
    """
    return HTMLResponse(html_content)

    

class Config(HTTPEndpoint):
    def _get_configs(self):
        return [x for x in os.listdir(configs_folder_path) if x.lower().endswith(".json")]
    
    def _get_config_data(self, filename):
        with open (os.path.join(configs_folder_path, filename), 'r') as f:
            return f.read()
        
    def _write_config_data(self, filename, data):
        with open (os.path.join(configs_folder_path, filename), 'w') as f:
            f.write(data)
    
    async def get(self, request):
        json = {"configs" : self._get_configs()}
        return JSONResponse(json)
    
    async def fetch(self, request):
        body = await request.body()
        config = body.decode("utf-8")
        print(config)
        if config in self._get_configs():
            config_data = self._get_config_data(config)
            return Response(config_data, status_code=200)
        return Response(status_code=404)
    
    async def post(self, request):
        data = await request.json()
        filename = data["filename"]
        config = data["config"]
        if filename and config:
            self._write_config_data(filename, config)
            return Response(status_code=200)
        return Response(status_code=400)
        

app = Starlette(debug=True, routes=[
    Route('/', home),
    Route('/list', mp3_list),
    Route('/play/{filename}', play),
    Route('/stop', stop),
    Route('/title', title),
    Route('/fadeoffset', Fade_offset),
    Route("/upload", upload_file, methods=["POST"]),
    Route('/upload', upload, methods=["GET"]),
    Route('/config', Config),
    Mount('/assets', app=StaticFiles(directory='dist/assets'), name="static"),
])