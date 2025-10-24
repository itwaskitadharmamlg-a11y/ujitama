from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, Response
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from passlib.context import CryptContext
import jwt
import pandas as pd
from io import BytesIO
import openpyxl

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Security
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()
SECRET_KEY = os.environ.get("SECRET_KEY", "universitas-waskita-dharma-secret-key-2025")
ALGORITHM = "HS256"

# Helper functions
def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def create_token(data: dict) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(days=7)
    to_encode.update({"exp": expire})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# Models
class UserRegister(BaseModel):
    nim: str
    nama_lengkap: str
    program_studi: str
    password: str

class UserLogin(BaseModel):
    username: str  # NIM for mahasiswa, username for admin/dosen
    password: str

class User(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    username: str
    nama_lengkap: str
    role: str  # admin, dosen, mahasiswa
    nim: Optional[str] = None
    program_studi: Optional[str] = None
    password_hash: str
    created_at: str = Field(default_factory=lambda: datetime.now(timezone.utc).isoformat())

class DosenCreate(BaseModel):
    username: str
    nama_lengkap: str
    password: str

class DosenUpdate(BaseModel):
    username: Optional[str] = None
    nama_lengkap: Optional[str] = None
    password: Optional[str] = None

class MahasiswaUpdate(BaseModel):
    nim: Optional[str] = None
    nama_lengkap: Optional[str] = None
    program_studi: Optional[str] = None
    password: Optional[str] = None

class KelasCreate(BaseModel):
    nama_kelas: str
    program_studi: str
    dosen_ids: List[str] = []

class SoalCreate(BaseModel):
    tipe: str  # pilihan_ganda or essay
    soal: str
    opsi_a: Optional[str] = None
    opsi_b: Optional[str] = None
    opsi_c: Optional[str] = None
    opsi_d: Optional[str] = None
    jawaban_benar: Optional[str] = None
    bobot: int = 1

class UjianCreate(BaseModel):
    judul: str
    kelas_id: str
    deskripsi: str = ""
    durasi_menit: int
    tanggal_mulai: str
    tanggal_selesai: str
    soal_ids: List[str] = []
    status: str = "tertutup"  # tertutup or terbuka

class JawabanSubmit(BaseModel):
    ujian_id: str
    jawaban: Dict[str, Any]  # {soal_id: jawaban}

class FeedbackCreate(BaseModel):
    hasil_ujian_id: str
    pesan: str

class FeedbackReply(BaseModel):
    feedback_id: str
    pesan: str

# Initialize admin user
@app.on_event("startup")
async def startup_event():
    # Create admin user if not exists
    admin = await db.users.find_one({"username": "Ali"})
    if not admin:
        admin_user = User(
            username="Ali",
            nama_lengkap="Administrator",
            role="admin",
            password_hash=hash_password("Alibersaudara124*")
        )
        await db.users.insert_one(admin_user.model_dump())
        logging.info("Admin user created")

# Auth Routes
@api_router.post("/auth/register")
async def register(data: UserRegister):
    # Check if NIM already exists
    existing = await db.users.find_one({"nim": data.nim})
    if existing:
        raise HTTPException(status_code=400, detail="NIM sudah terdaftar")
    
    user = User(
        username=data.nim,
        nim=data.nim,
        nama_lengkap=data.nama_lengkap,
        program_studi=data.program_studi,
        role="mahasiswa",
        password_hash=hash_password(data.password)
    )
    await db.users.insert_one(user.model_dump())
    return {"message": "Registrasi berhasil. Akun Anda sudah aktif, silakan login."}

@api_router.post("/auth/login")
async def login(data: UserLogin):
    user = await db.users.find_one({"username": data.username}, {"_id": 0})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Username atau password salah")
    
    token = create_token({"user_id": user["id"]})
    return {
        "token": token,
        "user": {
            "id": user["id"],
            "username": user["username"],
            "nama_lengkap": user["nama_lengkap"],
            "role": user["role"],
            "nim": user.get("nim"),
            "program_studi": user.get("program_studi")
        }
    }

@api_router.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user["id"],
        "username": current_user["username"],
        "nama_lengkap": current_user["nama_lengkap"],
        "role": current_user["role"],
        "nim": current_user.get("nim"),
        "program_studi": current_user.get("program_studi")
    }

# User Management Routes (Admin/Dosen)
@api_router.get("/users")
async def get_users(current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    users = await db.users.find({}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return users

@api_router.get("/users/mahasiswa")
async def get_mahasiswa(current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    mahasiswa = await db.users.find({"role": "mahasiswa"}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return mahasiswa

@api_router.get("/users/dosen")
async def get_dosen(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Hanya admin yang dapat mengakses")
    
    dosen = await db.users.find({"role": "dosen"}, {"_id": 0, "password_hash": 0}).to_list(1000)
    return dosen

@api_router.post("/users/dosen")
async def create_dosen(data: DosenCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Hanya admin yang dapat membuat akun dosen")
    
    existing = await db.users.find_one({"username": data.username})
    if existing:
        raise HTTPException(status_code=400, detail="Username sudah digunakan")
    
    dosen = User(
        username=data.username,
        nama_lengkap=data.nama_lengkap,
        role="dosen",
        password_hash=hash_password(data.password)
    )
    await db.users.insert_one(dosen.model_dump())
    return {"message": "Akun dosen berhasil dibuat", "id": dosen.id}

@api_router.put("/users/dosen/{dosen_id}")
async def update_dosen(dosen_id: str, data: DosenUpdate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Hanya admin yang dapat mengubah akun dosen")
    
    update_data = {}
    if data.username:
        existing = await db.users.find_one({"username": data.username, "id": {"$ne": dosen_id}})
        if existing:
            raise HTTPException(status_code=400, detail="Username sudah digunakan")
        update_data["username"] = data.username
    if data.nama_lengkap:
        update_data["nama_lengkap"] = data.nama_lengkap
    if data.password:
        update_data["password_hash"] = hash_password(data.password)
    
    if update_data:
        await db.users.update_one({"id": dosen_id}, {"$set": update_data})
    return {"message": "Data dosen berhasil diperbarui"}

@api_router.delete("/users/dosen/{dosen_id}")
async def delete_dosen(dosen_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Hanya admin yang dapat menghapus akun dosen")
    
    await db.users.delete_one({"id": dosen_id, "role": "dosen"})
    return {"message": "Akun dosen berhasil dihapus"}

@api_router.put("/users/mahasiswa/{mahasiswa_id}")
async def update_mahasiswa(mahasiswa_id: str, data: MahasiswaUpdate, current_user: dict = Depends(get_current_user)):
    # Allow mahasiswa to update their own data or admin/dosen to update any mahasiswa
    if current_user["role"] == "mahasiswa" and current_user["id"] != mahasiswa_id:
        raise HTTPException(status_code=403, detail="Anda hanya dapat mengubah data Anda sendiri")
    
    update_data = {}
    if data.nim:
        existing = await db.users.find_one({"nim": data.nim, "id": {"$ne": mahasiswa_id}})
        if existing:
            raise HTTPException(status_code=400, detail="NIM sudah digunakan")
        update_data["nim"] = data.nim
        update_data["username"] = data.nim
    if data.nama_lengkap:
        update_data["nama_lengkap"] = data.nama_lengkap
    if data.program_studi:
        update_data["program_studi"] = data.program_studi
    if data.password:
        update_data["password_hash"] = hash_password(data.password)
    
    if update_data:
        await db.users.update_one({"id": mahasiswa_id}, {"$set": update_data})
    return {"message": "Data mahasiswa berhasil diperbarui"}

@api_router.delete("/users/mahasiswa/{mahasiswa_id}")
async def delete_mahasiswa(mahasiswa_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    await db.users.delete_one({"id": mahasiswa_id, "role": "mahasiswa"})
    return {"message": "Akun mahasiswa berhasil dihapus"}

# Kelas Management
@api_router.post("/kelas")
async def create_kelas(data: KelasCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Hanya admin yang dapat membuat kelas")
    
    kelas = {
        "id": str(uuid.uuid4()),
        "nama_kelas": data.nama_kelas,
        "program_studi": data.program_studi,
        "dosen_ids": data.dosen_ids,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.kelas.insert_one(kelas)
    return {"message": "Kelas berhasil dibuat", "id": kelas["id"]}

@api_router.get("/kelas")
async def get_kelas(current_user: dict = Depends(get_current_user)):
    if current_user["role"] == "dosen":
        # Dosen only sees classes they have access to
        kelas = await db.kelas.find({"dosen_ids": current_user["id"]}, {"_id": 0}).to_list(1000)
    elif current_user["role"] == "admin":
        kelas = await db.kelas.find({}, {"_id": 0}).to_list(1000)
    else:
        # Mahasiswa sees classes matching their program_studi
        kelas = await db.kelas.find({"program_studi": current_user.get("program_studi")}, {"_id": 0}).to_list(1000)
    
    return kelas

@api_router.put("/kelas/{kelas_id}")
async def update_kelas(kelas_id: str, data: KelasCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Hanya admin yang dapat mengubah kelas")
    
    await db.kelas.update_one({"id": kelas_id}, {"$set": data.model_dump()})
    return {"message": "Kelas berhasil diperbarui"}

@api_router.delete("/kelas/{kelas_id}")
async def delete_kelas(kelas_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Hanya admin yang dapat menghapus kelas")
    
    await db.kelas.delete_one({"id": kelas_id})
    return {"message": "Kelas berhasil dihapus"}

# Soal Management
@api_router.post("/soal")
async def create_soal(data: SoalCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    soal = {
        "id": str(uuid.uuid4()),
        "creator_id": current_user["id"],
        **data.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.soal.insert_one(soal)
    return {"message": "Soal berhasil dibuat", "id": soal["id"]}

@api_router.get("/soal")
async def get_soal(current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    if current_user["role"] == "dosen":
        soal = await db.soal.find({"creator_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    else:
        soal = await db.soal.find({}, {"_id": 0}).to_list(1000)
    
    return soal

@api_router.put("/soal/{soal_id}")
async def update_soal(soal_id: str, data: SoalCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    soal = await db.soal.find_one({"id": soal_id})
    if not soal:
        raise HTTPException(status_code=404, detail="Soal tidak ditemukan")
    
    if current_user["role"] == "dosen" and soal["creator_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Anda hanya dapat mengubah soal Anda sendiri")
    
    await db.soal.update_one({"id": soal_id}, {"$set": data.model_dump()})
    return {"message": "Soal berhasil diperbarui"}

@api_router.delete("/soal/{soal_id}")
async def delete_soal(soal_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    soal = await db.soal.find_one({"id": soal_id})
    if not soal:
        raise HTTPException(status_code=404, detail="Soal tidak ditemukan")
    
    if current_user["role"] == "dosen" and soal["creator_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Anda hanya dapat menghapus soal Anda sendiri")
    
    await db.soal.delete_one({"id": soal_id})
    return {"message": "Soal berhasil dihapus"}

# Excel Templates
@api_router.get("/template/soal")
async def download_template_soal(current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    df = pd.DataFrame({
        "Nomor": [1, 2],
        "Tipe Soal": ["pilihan_ganda", "essay"],
        "Soal": ["Contoh soal pilihan ganda?", "Contoh soal essay?"],
        "Opsi A": ["Pilihan A", ""],
        "Opsi B": ["Pilihan B", ""],
        "Opsi C": ["Pilihan C", ""],
        "Opsi D": ["Pilihan D", ""],
        "Jawaban Benar": ["A", ""],
        "Bobot": [1, 2]
    })
    
    output = BytesIO()
    df.to_excel(output, index=False)
    output.seek(0)
    
    return Response(
        content=output.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=template_soal.xlsx"}
    )

@api_router.post("/upload/soal")
async def upload_soal(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    content = await file.read()
    df = pd.read_excel(BytesIO(content))
    
    soal_list = []
    for _, row in df.iterrows():
        soal = {
            "id": str(uuid.uuid4()),
            "creator_id": current_user["id"],
            "tipe": row["Tipe Soal"],
            "soal": row["Soal"],
            "opsi_a": row.get("Opsi A", "") if pd.notna(row.get("Opsi A")) else None,
            "opsi_b": row.get("Opsi B", "") if pd.notna(row.get("Opsi B")) else None,
            "opsi_c": row.get("Opsi C", "") if pd.notna(row.get("Opsi C")) else None,
            "opsi_d": row.get("Opsi D", "") if pd.notna(row.get("Opsi D")) else None,
            "jawaban_benar": row.get("Jawaban Benar", "") if pd.notna(row.get("Jawaban Benar")) else None,
            "bobot": int(row.get("Bobot", 1)),
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        soal_list.append(soal)
    
    if soal_list:
        await db.soal.insert_many(soal_list)
    
    return {"message": f"{len(soal_list)} soal berhasil diupload"}

@api_router.get("/template/users")
async def download_template_users(current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    df = pd.DataFrame({
        "NIM": ["123456", "123457"],
        "Nama Lengkap": ["Contoh Mahasiswa 1", "Contoh Mahasiswa 2"],
        "Program Studi": ["S1 Teknologi Informasi", "S1 Ilmu Administrasi Negara"],
        "Password": ["password123", "password456"]
    })
    
    output = BytesIO()
    df.to_excel(output, index=False)
    output.seek(0)
    
    return Response(
        content=output.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": "attachment; filename=template_users.xlsx"}
    )

@api_router.post("/upload/users")
async def upload_users(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    content = await file.read()
    df = pd.read_excel(BytesIO(content))
    
    user_list = []
    for _, row in df.iterrows():
        # Check if NIM already exists
        existing = await db.users.find_one({"nim": row["NIM"]})
        if not existing:
            user = User(
                username=row["NIM"],
                nim=row["NIM"],
                nama_lengkap=row["Nama Lengkap"],
                program_studi=row["Program Studi"],
                role="mahasiswa",
                password_hash=hash_password(row["Password"])
            )
            user_list.append(user.model_dump())
    
    if user_list:
        await db.users.insert_many(user_list)
    
    return {"message": f"{len(user_list)} mahasiswa berhasil diupload"}

# Ujian Management
@api_router.post("/ujian")
async def create_ujian(data: UjianCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    ujian = {
        "id": str(uuid.uuid4()),
        "creator_id": current_user["id"],
        **data.model_dump(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.ujian.insert_one(ujian)
    return {"message": "Ujian berhasil dibuat", "id": ujian["id"]}

@api_router.get("/ujian")
async def get_ujian(current_user: dict = Depends(get_current_user)):
    if current_user["role"] == "mahasiswa":
        # Get kelas for mahasiswa
        kelas_list = await db.kelas.find({"program_studi": current_user.get("program_studi")}, {"_id": 0}).to_list(1000)
        kelas_ids = [k["id"] for k in kelas_list]
        ujian = await db.ujian.find({"kelas_id": {"$in": kelas_ids}, "status": "terbuka"}, {"_id": 0}).to_list(1000)
    elif current_user["role"] == "dosen":
        # Get kelas for dosen
        kelas_list = await db.kelas.find({"dosen_ids": current_user["id"]}, {"_id": 0}).to_list(1000)
        kelas_ids = [k["id"] for k in kelas_list]
        ujian = await db.ujian.find({"kelas_id": {"$in": kelas_ids}}, {"_id": 0}).to_list(1000)
    else:
        ujian = await db.ujian.find({}, {"_id": 0}).to_list(1000)
    
    # Enrich with kelas info
    for u in ujian:
        kelas = await db.kelas.find_one({"id": u["kelas_id"]}, {"_id": 0})
        u["kelas_nama"] = kelas["nama_kelas"] if kelas else "-"
    
    return ujian

@api_router.get("/ujian/{ujian_id}")
async def get_ujian_detail(ujian_id: str, current_user: dict = Depends(get_current_user)):
    ujian = await db.ujian.find_one({"id": ujian_id}, {"_id": 0})
    if not ujian:
        raise HTTPException(status_code=404, detail="Ujian tidak ditemukan")
    
    # Get soal for this ujian
    if current_user["role"] == "mahasiswa":
        # For mahasiswa, hide correct answers
        soal = await db.soal.find({"id": {"$in": ujian["soal_ids"]}}, {"_id": 0, "jawaban_benar": 0}).to_list(1000)
    else:
        soal = await db.soal.find({"id": {"$in": ujian["soal_ids"]}}, {"_id": 0}).to_list(1000)
    
    ujian["soal"] = soal
    return ujian

@api_router.put("/ujian/{ujian_id}")
async def update_ujian(ujian_id: str, data: UjianCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    ujian = await db.ujian.find_one({"id": ujian_id})
    if not ujian:
        raise HTTPException(status_code=404, detail="Ujian tidak ditemukan")
    
    if current_user["role"] == "dosen" and ujian["creator_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Anda hanya dapat mengubah ujian Anda sendiri")
    
    await db.ujian.update_one({"id": ujian_id}, {"$set": data.model_dump()})
    return {"message": "Ujian berhasil diperbarui"}

@api_router.put("/ujian/{ujian_id}/status")
async def update_ujian_status(ujian_id: str, status: dict, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    await db.ujian.update_one({"id": ujian_id}, {"$set": {"status": status["status"]}})
    return {"message": f"Status ujian berhasil diubah menjadi {status['status']}"}

@api_router.delete("/ujian/{ujian_id}")
async def delete_ujian(ujian_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    ujian = await db.ujian.find_one({"id": ujian_id})
    if not ujian:
        raise HTTPException(status_code=404, detail="Ujian tidak ditemukan")
    
    if current_user["role"] == "dosen" and ujian["creator_id"] != current_user["id"]:
        raise HTTPException(status_code=403, detail="Anda hanya dapat menghapus ujian Anda sendiri")
    
    await db.ujian.delete_one({"id": ujian_id})
    return {"message": "Ujian berhasil dihapus"}

# Hasil Ujian
@api_router.post("/hasil-ujian/submit")
async def submit_ujian(data: JawabanSubmit, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "mahasiswa":
        raise HTTPException(status_code=403, detail="Hanya mahasiswa yang dapat mengikuti ujian")
    
    ujian = await db.ujian.find_one({"id": data.ujian_id}, {"_id": 0})
    if not ujian:
        raise HTTPException(status_code=404, detail="Ujian tidak ditemukan")
    
    # Check if already submitted
    existing = await db.hasil_ujian.find_one({"ujian_id": data.ujian_id, "mahasiswa_id": current_user["id"]})
    if existing:
        raise HTTPException(status_code=400, detail="Anda sudah mengerjakan ujian ini")
    
    # Calculate score
    soal_list = await db.soal.find({"id": {"$in": ujian["soal_ids"]}}, {"_id": 0}).to_list(1000)
    
    total_bobot = 0
    nilai_diperoleh = 0
    detail_jawaban = []
    needs_review = False
    
    for soal in soal_list:
        jawaban = data.jawaban.get(soal["id"], "")
        benar = False
        
        if soal["tipe"] == "pilihan_ganda":
            if jawaban.upper() == soal.get("jawaban_benar", "").upper():
                benar = True
                nilai_diperoleh += soal["bobot"]
        else:
            # Essay needs manual grading
            needs_review = True
        
        total_bobot += soal["bobot"]
        detail_jawaban.append({
            "soal_id": soal["id"],
            "jawaban": jawaban,
            "benar": benar if soal["tipe"] == "pilihan_ganda" else None,
            "bobot": soal["bobot"]
        })
    
    nilai_akhir = (nilai_diperoleh / total_bobot * 100) if total_bobot > 0 else 0
    
    hasil = {
        "id": str(uuid.uuid4()),
        "ujian_id": data.ujian_id,
        "mahasiswa_id": current_user["id"],
        "mahasiswa_nama": current_user["nama_lengkap"],
        "mahasiswa_nim": current_user.get("nim"),
        "jawaban": detail_jawaban,
        "nilai": nilai_akhir if not needs_review else None,
        "needs_review": needs_review,
        "submitted_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.hasil_ujian.insert_one(hasil)
    return {"message": "Ujian berhasil dikumpulkan", "nilai": nilai_akhir if not needs_review else "Menunggu penilaian dosen"}

@api_router.get("/hasil-ujian/mahasiswa")
async def get_hasil_mahasiswa(current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "mahasiswa":
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    hasil = await db.hasil_ujian.find({"mahasiswa_id": current_user["id"]}, {"_id": 0}).to_list(1000)
    
    # Enrich with ujian info
    for h in hasil:
        ujian = await db.ujian.find_one({"id": h["ujian_id"]}, {"_id": 0})
        h["ujian_judul"] = ujian["judul"] if ujian else "-"
        
        # Get feedback
        feedback = await db.feedback.find_one({"hasil_ujian_id": h["id"]}, {"_id": 0})
        h["feedback"] = feedback
    
    return hasil

@api_router.get("/hasil-ujian/ujian/{ujian_id}")
async def get_hasil_by_ujian(ujian_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    hasil = await db.hasil_ujian.find({"ujian_id": ujian_id}, {"_id": 0}).to_list(1000)
    return hasil

@api_router.delete("/hasil-ujian/{hasil_id}")
async def delete_hasil_ujian(hasil_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    await db.hasil_ujian.delete_one({"id": hasil_id})
    return {"message": "Hasil ujian berhasil dihapus"}

@api_router.get("/hasil-ujian/export/{ujian_id}")
async def export_hasil_ujian(ujian_id: str, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    hasil = await db.hasil_ujian.find({"ujian_id": ujian_id}, {"_id": 0}).to_list(1000)
    
    data = []
    for h in hasil:
        data.append({
            "NIM": h.get("mahasiswa_nim", "-"),
            "Nama": h.get("mahasiswa_nama", "-"),
            "Nilai": h.get("nilai", "Belum dinilai"),
            "Waktu Submit": h.get("submitted_at", "-")
        })
    
    df = pd.DataFrame(data)
    output = BytesIO()
    df.to_excel(output, index=False)
    output.seek(0)
    
    return Response(
        content=output.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename=hasil_ujian_{ujian_id}.xlsx"}
    )

# Feedback
@api_router.post("/feedback")
async def create_feedback(data: FeedbackCreate, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    feedback = {
        "id": str(uuid.uuid4()),
        "hasil_ujian_id": data.hasil_ujian_id,
        "dosen_id": current_user["id"],
        "dosen_nama": current_user["nama_lengkap"],
        "pesan": data.pesan,
        "replies": [],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.feedback.insert_one(feedback)
    return {"message": "Feedback berhasil dikirim"}

@api_router.post("/feedback/reply")
async def reply_feedback(data: FeedbackReply, current_user: dict = Depends(get_current_user)):
    if current_user["role"] != "mahasiswa":
        raise HTTPException(status_code=403, detail="Hanya mahasiswa yang dapat membalas feedback")
    
    reply = {
        "id": str(uuid.uuid4()),
        "user_id": current_user["id"],
        "user_nama": current_user["nama_lengkap"],
        "pesan": data.pesan,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.feedback.update_one(
        {"id": data.feedback_id},
        {"$push": {"replies": reply}}
    )
    
    return {"message": "Balasan berhasil dikirim"}

@api_router.put("/hasil-ujian/{hasil_id}/nilai")
async def update_nilai_essay(hasil_id: str, data: dict, current_user: dict = Depends(get_current_user)):
    if current_user["role"] not in ["admin", "dosen"]:
        raise HTTPException(status_code=403, detail="Akses ditolak")
    
    await db.hasil_ujian.update_one(
        {"id": hasil_id},
        {"$set": {"nilai": data["nilai"], "needs_review": False}}
    )
    
    return {"message": "Nilai berhasil diperbarui"}

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()