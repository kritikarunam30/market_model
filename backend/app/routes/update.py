from ipaddress import ip_address
from urllib.parse import urlsplit

from fastapi import APIRouter, HTTPException, Request

from app.services.update_service import get_update_status, start_update

router = APIRouter()


def _is_loopback(host: str | None) -> bool:
    if host == "localhost":
        return True
    try:
        return ip_address(host or "").is_loopback
    except ValueError:
        return False


def _is_allowed(request: Request) -> bool:
    """Only this computer may start an update, so visitors to a public site cannot."""
    # A hosting service passes requests on from its own machine but adds one of these.
    if "x-forwarded-for" in request.headers or "forwarded" in request.headers:
        return False
    # Browsers name the page that sent the request. Refuse other websites open here.
    origin = request.headers.get("origin")
    if origin and not _is_loopback(urlsplit(origin).hostname):
        return False
    return _is_loopback(request.client.host if request.client else None)


@router.get("/data-update")
def get_data_update(request: Request):
    if not _is_allowed(request):
        return {"allowed": False}
    return {"allowed": True, **get_update_status()}


@router.post("/data-update", status_code=202)
def post_data_update(request: Request):
    if not _is_allowed(request):
        raise HTTPException(status_code=403, detail="Updates can only be started on the computer running the server.")
    if not start_update():
        raise HTTPException(status_code=409, detail="An update is already running.")
    return {"allowed": True, **get_update_status()}
