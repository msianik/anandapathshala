"""
Ananda Pathshala - Firestore REST API Authentication Helper
-----------------------------------------------------------
Provides Bearer Authorization headers for Google Cloud Firestore REST API calls
from headless automation scripts (GitHub Actions / local cron), compatible with
RBAC-protected firestore.rules.

Supported auth methods (checked in priority order):
1. FIREBASE_SERVICE_ACCOUNT_JSON (inline JSON string) or
   GOOGLE_APPLICATION_CREDENTIALS (path to service account JSON file)
   -> Mints a Google OAuth2 access token with scope
      https://www.googleapis.com/auth/datastore (admin-level, bypasses rules).
2. PORTAL_AUTH_IDENTIFIER + PORTAL_AUTH_PASSWORD
   -> Calls the portal's /api/auth-login endpoint to get a Firebase Custom Token,
      then exchanges it via Firebase Identity Toolkit for an ID token.
3. FIREBASE_AUTH_EMAIL + FIREBASE_AUTH_PASSWORD
   -> Signs in directly via Firebase Identity Toolkit signInWithPassword.
"""

import json
import os
import sys
import urllib.error
import urllib.request
from typing import Dict, Tuple

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(SCRIPT_DIR)
FIREBASE_CONFIG_PATH = os.path.join(ROOT_DIR, "firebase-applet-config.json")

DEFAULT_PROJECT_ID = "gen-lang-client-0036381817"
DEFAULT_DATABASE_ID = "ai-studio-kindergartenscho-9ee82096-0aea-4672-a0ef-ed73933e59d3"
DEFAULT_AUTH_API_URL = "https://anandapathshala.web.app/api/auth-login"
FIRESTORE_SCOPE = "https://www.googleapis.com/auth/datastore"


def load_firebase_config() -> dict:
    cfg = {
        "projectId": DEFAULT_PROJECT_ID,
        "firestoreDatabaseId": DEFAULT_DATABASE_ID,
        "apiKey": "",
    }
    if os.path.exists(FIREBASE_CONFIG_PATH):
        try:
            with open(FIREBASE_CONFIG_PATH, "r", encoding="utf-8") as f:
                loaded = json.load(f)
                if isinstance(loaded, dict):
                    cfg.update(loaded)
        except Exception as e:
            print(f"[!] firebase-applet-config.json পড়া যায়নি: {e}", flush=True)
    return cfg


def get_firestore_portal_base() -> str:
    cfg = load_firebase_config()
    project_id = os.getenv("FIREBASE_PROJECT_ID") or cfg.get("projectId") or DEFAULT_PROJECT_ID
    database_id = os.getenv("FIREBASE_DATABASE_ID") or cfg.get("firestoreDatabaseId") or DEFAULT_DATABASE_ID
    return f"https://firestore.googleapis.com/v1/projects/{project_id}/databases/{database_id}/documents/portal_data"


def _token_from_service_account(sa_info: dict) -> Tuple[str, str]:
    try:
        from google.auth.transport.requests import Request as GoogleAuthRequest
        from google.oauth2 import service_account
    except ImportError as e:
        return "", f"google-auth প্যাকেজ ইনস্টল করা নেই: {e}"

    try:
        creds = service_account.Credentials.from_service_account_info(
            sa_info,
            scopes=[FIRESTORE_SCOPE],
        )
        creds.refresh(GoogleAuthRequest())
        if creds.token:
            return creds.token, ""
        return "", "Service Account টোকেন তৈরি হয়নি"
    except Exception as e:
        return "", f"Service Account অথেনটিকেশন ব্যর্থ: {e}"


def _exchange_custom_token(custom_token: str, api_key: str) -> Tuple[str, str]:
    url = f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key={api_key}"
    payload = json.dumps({"token": custom_token, "returnSecureToken": True}).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            id_token = data.get("idToken", "")
            if id_token:
                return id_token, ""
            return "", "Firebase signInWithCustomToken রেসপন্সে idToken পাওয়া যায়নি"
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")[:200]
        return "", f"signInWithCustomToken HTTP {e.code}: {body}"
    except Exception as e:
        return "", f"signInWithCustomToken ত্রুটি: {e}"


def _token_from_portal_api(identifier: str, password: str, api_key: str) -> Tuple[str, str]:
    auth_url = os.getenv("PORTAL_AUTH_API_URL", DEFAULT_AUTH_API_URL).strip()
    payload = json.dumps({"identifier": identifier, "password": password}).encode("utf-8")
    req = urllib.request.Request(
        auth_url,
        data=payload,
        headers={"Content-Type": "application/json", "Origin": "https://anandapathshala.web.app"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            custom_token = data.get("customToken", "")
            if not custom_token:
                return "", f"auth-login রেসপন্সে customToken নেই ({data.get('errorBn', 'unknown')})"
            return _exchange_custom_token(custom_token, api_key)
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")[:200]
        return "", f"auth-login HTTP {e.code}: {body}"
    except Exception as e:
        return "", f"auth-login ত্রুটি: {e}"


def _token_from_email_password(email: str, password: str, api_key: str) -> Tuple[str, str]:
    url = f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={api_key}"
    payload = json.dumps(
        {"email": email, "password": password, "returnSecureToken": True}
    ).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            id_token = data.get("idToken", "")
            if id_token:
                return id_token, ""
            return "", "signInWithPassword রেসপন্সে idToken পাওয়া যায়নি"
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")[:200]
        return "", f"signInWithPassword HTTP {e.code}: {body}"
    except Exception as e:
        return "", f"signInWithPassword ত্রুটি: {e}"


def get_firestore_auth_headers() -> Tuple[Dict[str, str], str]:
    """
    Returns (headers_dict, error_message).
    On success: ({"Authorization": "Bearer <token>"}, "").
    """
    errors = []

    # 1. Service Account JSON (inline env var)
    sa_json_raw = os.getenv("FIREBASE_SERVICE_ACCOUNT_JSON", "").strip()
    if sa_json_raw:
        try:
            sa_info = json.loads(sa_json_raw)
            token, err = _token_from_service_account(sa_info)
            if token:
                return {"Authorization": f"Bearer {token}"}, ""
            errors.append(err)
        except Exception as e:
            errors.append(f"FIREBASE_SERVICE_ACCOUNT_JSON পার্স ত্রুটি: {e}")

    # 2. Service Account file via GOOGLE_APPLICATION_CREDENTIALS
    gac_path = os.getenv("GOOGLE_APPLICATION_CREDENTIALS", "").strip()
    if gac_path and os.path.exists(gac_path):
        try:
            with open(gac_path, "r", encoding="utf-8") as f:
                sa_info = json.load(f)
            token, err = _token_from_service_account(sa_info)
            if token:
                return {"Authorization": f"Bearer {token}"}, ""
            errors.append(err)
        except Exception as e:
            errors.append(f"GOOGLE_APPLICATION_CREDENTIALS লোড ত্রুটি: {e}")

    cfg = load_firebase_config()
    api_key = os.getenv("FIREBASE_API_KEY", "").strip() or str(cfg.get("apiKey", "")).strip()

    # 3. Portal /api/auth-login -> customToken -> Firebase ID token
    portal_id = os.getenv("PORTAL_AUTH_IDENTIFIER", "").strip()
    portal_pw = os.getenv("PORTAL_AUTH_PASSWORD", "").strip()
    if portal_id and portal_pw and api_key:
        token, err = _token_from_portal_api(portal_id, portal_pw, api_key)
        if token:
            return {"Authorization": f"Bearer {token}"}, ""
        errors.append(err)

    # 4. Direct Firebase Email/Password
    fb_email = os.getenv("FIREBASE_AUTH_EMAIL", "").strip()
    fb_pw = os.getenv("FIREBASE_AUTH_PASSWORD", "").strip()
    if fb_email and fb_pw and api_key:
        token, err = _token_from_email_password(fb_email, fb_pw, api_key)
        if token:
            return {"Authorization": f"Bearer {token}"}, ""
        errors.append(err)

    if errors:
        return {}, "; ".join(errors)

    return (
        {},
        "Firestore ক্রেডেনশিয়াল পাওয়া যায়নি। GitHub Secrets-এ FIREBASE_SERVICE_ACCOUNT_JSON "
        "(অথবা PORTAL_AUTH_IDENTIFIER ও PORTAL_AUTH_PASSWORD) সেট করুন।",
    )


if __name__ == "__main__":
    hdrs, err = get_firestore_auth_headers()
    if hdrs:
        print("[✓] Firestore auth token acquired successfully.")
        sys.exit(0)
    print(f"[X] {err}", file=sys.stderr)
    sys.exit(1)
