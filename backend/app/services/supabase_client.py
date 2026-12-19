import os
from dotenv import load_dotenv
from supabase import create_client

load_dotenv()

url = os.getenv("SUPABASE_URL")
key = os.getenv("SUPABASE_KEY")

if not url or not key:
    raise ValueError("SUPABASE_URL or SUPABASE_KEY missing in .env")

supabase = create_client(url, key)

def test_connection():
    try:
        response = supabase.table("zones").select("*").limit(1).execute()
        print("Supabase connected successfully!")
        print("Database response:", response.data)
        return True
    except Exception as error:
        print("Supabase connection error:", error)
        return False
