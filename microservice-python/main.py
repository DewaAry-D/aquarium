import os
import tempfile
os.environ["NUMBA_CACHE_DIR"] = tempfile.gettempdir()

from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import Response
from rembg import remove
import io

app = FastAPI(title="Aquarium AI Background Remover")

@app.get("/")
def read_root():
    return {"message": "Microservice AI Python Berjalan dengan Baik!"}

@app.post("/remove-bg")
async def remove_background(file: UploadFile = File(...)):
    try:
        if not file.content_type.startswith("image/"):
            raise HTTPException(status_code=400, detail="File harus berupa gambar!")

        input_image_bytes = await file.read()

        output_image_bytes = remove(input_image_bytes)
        
        return Response(content=output_image_bytes, media_type="image/png")

    except Exception as e:
        print(f"Error saat memproses gambar: {e}")
        raise HTTPException(status_code=500, detail="Gagal memproses gambar")