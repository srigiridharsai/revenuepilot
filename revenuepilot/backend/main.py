"""RevenuePilot API: small-business CRM and task management starter."""
from datetime import date, datetime
from pathlib import Path
import os
from typing import Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import create_engine, String, Integer, Date, Boolean, select
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./revenuepilot.db")
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

class Base(DeclarativeBase): pass
class Lead(Base):
    __tablename__ = "leads"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(120))
    company: Mapped[str] = mapped_column(String(160))
    email: Mapped[Optional[str]] = mapped_column(String(254), nullable=True)
    value: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(24), default="New")
    source: Mapped[str] = mapped_column(String(40), default="Website")
    created_at: Mapped[date] = mapped_column(Date, default=date.today)

class Task(Base):
    __tablename__ = "tasks"
    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(240))
    due_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    tag: Mapped[str] = mapped_column(String(40), default="General")
    done: Mapped[bool] = mapped_column(Boolean, default=False)

Base.metadata.create_all(bind=engine)
app = FastAPI(title="RevenuePilot API", version="0.1.0", description="CRM, pipeline and task API for RevenuePilot.")
app.add_middleware(CORSMiddleware, allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:5173").split(","), allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

class LeadIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    company: str = Field(min_length=1, max_length=160)
    email: Optional[str] = None
    value: int = Field(default=0, ge=0)
    status: str = "New"
    source: str = "Website"
class TaskIn(BaseModel):
    title: str = Field(min_length=1, max_length=240)
    due_date: Optional[date] = None
    tag: str = "General"
    done: bool = False

def lead_out(x: Lead):
    return {"id":x.id,"name":x.name,"company":x.company,"email":x.email,"value":x.value,"status":x.status,"source":x.source,"created_at":x.created_at.isoformat()}
def task_out(x: Task):
    return {"id":x.id,"title":x.title,"due_date":x.due_date.isoformat() if x.due_date else None,"tag":x.tag,"done":x.done}

@app.get("/health")
def health(): return {"status":"ok","service":"revenuepilot-api","version":"0.1.0"}

@app.get("/api/leads")
def list_leads(status: Optional[str] = None, q: Optional[str] = Query(default=None, max_length=120)):
    with SessionLocal() as db:
        stmt = select(Lead).order_by(Lead.created_at.desc(), Lead.id.desc())
        if status and status != "All": stmt = stmt.where(Lead.status == status)
        if q: stmt = stmt.where((Lead.name.ilike(f"%{q}%")) | (Lead.company.ilike(f"%{q}%")) | (Lead.email.ilike(f"%{q}%")))
        return [lead_out(x) for x in db.scalars(stmt).all()]

@app.post("/api/leads", status_code=201)
def create_lead(payload: LeadIn):
    with SessionLocal() as db:
        item = Lead(**payload.model_dump()); db.add(item); db.commit(); db.refresh(item); return lead_out(item)

@app.patch("/api/leads/{lead_id}")
def update_lead(lead_id: int, payload: LeadIn):
    with SessionLocal() as db:
        item = db.get(Lead, lead_id)
        if not item: raise HTTPException(404, "Lead not found")
        for key, value in payload.model_dump().items(): setattr(item, key, value)
        db.commit(); db.refresh(item); return lead_out(item)

@app.delete("/api/leads/{lead_id}", status_code=204)
def delete_lead(lead_id: int):
    with SessionLocal() as db:
        item = db.get(Lead, lead_id)
        if not item: raise HTTPException(404, "Lead not found")
        db.delete(item); db.commit()

@app.get("/api/tasks")
def list_tasks():
    with SessionLocal() as db: return [task_out(x) for x in db.scalars(select(Task).order_by(Task.id.desc())).all()]

@app.post("/api/tasks", status_code=201)
def create_task(payload: TaskIn):
    with SessionLocal() as db:
        item = Task(**payload.model_dump()); db.add(item); db.commit(); db.refresh(item); return task_out(item)

@app.patch("/api/tasks/{task_id}")
def update_task(task_id: int, payload: TaskIn):
    with SessionLocal() as db:
        item = db.get(Task, task_id)
        if not item: raise HTTPException(404, "Task not found")
        for key, value in payload.model_dump().items(): setattr(item, key, value)
        db.commit(); db.refresh(item); return task_out(item)

@app.delete("/api/tasks/{task_id}", status_code=204)
def delete_task(task_id: int):
    with SessionLocal() as db:
        item = db.get(Task, task_id)
        if not item: raise HTTPException(404, "Task not found")
        db.delete(item); db.commit()
