from fastapi import FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

app = FastAPI(title="API KRS")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATA: list[dict] = [
    {"kode": "IF25-22014", "nama": "Pengembangan Aplikasi Web", "sks": 3},
    {"kode": "IF25-22017", "nama": "Pengembangan Aplikasi Mobile", "sks": 3},
    {"kode": "IF25-21012", "nama": "Basis Data", "sks": 3},
    {"kode": "IF25-21099", "nama": "Kerja Praktik", "sks": 2},
]


class MatkulIn(BaseModel):
    kode: str = Field(..., min_length=3, max_length=20)
    nama: str = Field(..., min_length=3, max_length=100)
    sks: int = Field(..., ge=1, le=6)


class MatkulOut(BaseModel):
    kode: str
    nama: str
    sks: int


@app.get("/matkul")
def daftar_matkul(sks: int | None = None, batas: int = 14):
    hasil = DATA
    if sks is not None:
        hasil = [m for m in hasil if m["sks"] == sks]
    return hasil[:batas]


@app.get("/matkul/{kode}")
def detail_matkul(kode: str):
    for m in DATA:
        if m["kode"] == kode:
            return m
    raise HTTPException(status_code=404, detail=f"Mata kuliah '{kode}' tidak ditemukan")


@app.get("/halo/{nama}")
def halo(nama: str):
    return {"pesan": f"Halo, {nama}!"}


@app.post("/matkul", response_model=MatkulOut, status_code=status.HTTP_201_CREATED)
def tambah_matkul(payload: MatkulIn):
    kode_bersih = payload.kode.strip()
    for m in DATA:
        if m["kode"].lower() == kode_bersih.lower():
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Mata kuliah dengan kode '{kode_bersih}' sudah ada",
            )

    item_baru = {
        "kode": kode_bersih,
        "nama": payload.nama.strip(),
        "sks": payload.sks,
    }
    DATA.append(item_baru)
    return item_baru


@app.put("/matkul/{kode}", response_model=MatkulOut)
def ubah_matkul(kode: str, payload: MatkulIn):
    for idx, m in enumerate(DATA):
        if m["kode"].lower() == kode.lower():
            item_baru = {
                "kode": m["kode"],
                "nama": payload.nama.strip(),
                "sks": payload.sks,
            }
            DATA[idx] = item_baru
            return item_baru

    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail=f"Mata kuliah '{kode}' tidak ditemukan",
    )