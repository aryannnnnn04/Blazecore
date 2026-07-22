from pydantic import BaseSettings

class Settings(BaseSettings):
    # Add your configuration variables here
    # For example:
    # firebase_api_key: str
    # firebase_project_id: str

    class Config:
        env_file = ".env"

settings = Settings()