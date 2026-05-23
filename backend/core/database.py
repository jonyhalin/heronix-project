# -*- coding: utf-8 -*-
import os
from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

# 获取当前文件所在目录的父目录 (即 backend 目录)，并加载 .env 配置文件
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV_PATH = os.path.join(BASE_DIR, ".env")
if os.path.exists(ENV_PATH):
    # 根据规范，所有的加载或文件操作注意指定/支持 utf-8。dotenv 会默认正确处理
    load_dotenv(dotenv_path=ENV_PATH)
else:
    load_dotenv()

# 从环境变量中读取数据库配置
DB_USER = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "your_mysql_password_here")
DB_HOST = os.getenv("DB_HOST", "127.0.0.1")
DB_PORT = os.getenv("DB_PORT", "3306")
DB_NAME = os.getenv("DB_NAME", "family_todo_db")

# 拼接 SQLAlchemy MySQL 连接字符串 (使用 pymysql 驱动)
DATABASE_URL = f"mysql+pymysql://{DB_USER}:{DB_PASSWORD}@{DB_HOST}:{DB_PORT}/{DB_NAME}?charset=utf8mb4"

# 创建数据库引擎
# pool_pre_ping=True 可以在每次执行 SQL 之前检查连接是否失效，防止黑客松运行期间因 MySQL 连接超时断开导致的“MySQL server has gone away”报错
engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_recycle=3600
)

# 创建本地会话类
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# 创建 ORM 基类
Base = declarative_base()

def get_db():
    """
    FastAPI 依赖注入函数，获取数据库会话。
    在每次 HTTP 请求结束后会自动关闭会话，释放连接池资源。
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
