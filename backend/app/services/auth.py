import os
import httpx
from fastapi import Header, HTTPException


async def require_user(authorization: str | None = Header(default=None)) -> dict:
    """Validate the Supabase access token against Supabase Auth.

    The backend never trusts a user_id supplied by the browser. It obtains the
    authenticated identity from Supabase's /auth/v1/user endpoint.
    """
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="Authentication required.")

    supabase_url = os.getenv("SUPABASE_URL", "").rstrip("/")
    anon_key = os.getenv("SUPABASE_ANON_KEY", "")
    if not supabase_url or not anon_key:
        raise HTTPException(status_code=503, detail="Backend Supabase configuration is missing.")

    token = authorization.split(" ", 1)[1].strip()
    try:
        async with httpx.AsyncClient(timeout=12) as client:
            response = await client.get(
                f"{supabase_url}/auth/v1/user",
                headers={"apikey": anon_key, "Authorization": f"Bearer {token}"},
            )
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=503, detail="Authentication service is unavailable.") from exc

    if response.status_code != 200:
        raise HTTPException(status_code=401, detail="Session is invalid or expired.")
    user = response.json()
    if not user.get("id"):
        raise HTTPException(status_code=401, detail="Could not verify the signed-in user.")
    return user
