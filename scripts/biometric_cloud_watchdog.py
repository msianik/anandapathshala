"""
Ananda Pathshala - Zero-Token Biometric Cloud Watchdog & Reporter
-----------------------------------------------------------------
GitHub Actions (বা যেকোনো শিডিউলার) থেকে ০ AI টোকেনে চলে:
১. ZKBio Zlink থেকে বায়োমেট্রিক পাঞ্চ ফেচ করে Firestore-এ সিঙ্ক করে।
২. local JSON ও Firestore (`portal_data/biometric_logs`) হেলথ ভেরিফাই করে।
৩. রবি–বৃহস্পতি সকাল ৮টা–দুপুর ২টা (বাংলাদেশ সময়) প্রতি ঘণ্টায় ফোনে ntfy রিপোর্ট পাঠায়।
৪. যেকোনো সময় সিঙ্ক বা Firestore-এ সমস্যা হলে সাথে সাথে ইমারজেন্সি অ্যালার্ট পাঠায়।
"""

import json
import os
import subprocess
import sys
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(SCRIPT_DIR)
PUBLIC_JSON = os.path.join(ROOT_DIR, "public", "attendance_synced_logs.json")
FIREBASE_CONFIG = os.path.join(ROOT_DIR, "firebase-applet-config.json")

sys.path.insert(0, SCRIPT_DIR)
from notify_ntfy import send_ntfy  # noqa: E402

BDT_TZ = timezone(timedelta(hours=6))


def check_firestore_health() -> tuple[bool, dict, str]:
    """Verify Firestore portal_data/biometric_logs is reachable without 403/errors."""
    project_id = "anando-pathshala-b044f"
    if os.path.exists(FIREBASE_CONFIG):
        try:
            with open(FIREBASE_CONFIG, "r", encoding="utf-8") as f:
                cfg = json.load(f)
                project_id = cfg.get("projectId", project_id)
        except Exception:
            pass

    url = f"https://firestore.googleapis.com/v1/projects/{project_id}/databases/(default)/documents/portal_data/biometric_logs"
    try:
        req = urllib.request.Request(url, method="GET")
        with urllib.request.urlopen(req, timeout=20) as resp:
            if resp.status != 200:
                return False, {}, f"Firestore HTTP {resp.status}"
            data = json.loads(resp.read().decode("utf-8"))
            fields = data.get("fields", {})
            updated_at = fields.get("updatedAt", {}).get("stringValue", "")
            count_val = fields.get("count", {}).get("integerValue", "0")
            return True, {"updatedAt": updated_at, "count": int(count_val or 0)}, ""
    except urllib.error.HTTPError as e:
        return False, {}, f"Firestore HTTP {e.code}: {e.reason}"
    except Exception as e:
        return False, {}, f"Firestore error: {e}"


def read_local_sync_summary() -> dict:
    if not os.path.exists(PUBLIC_JSON):
        return {}
    try:
        with open(PUBLIC_JSON, "r", encoding="utf-8") as f:
            data = json.load(f)
        records = data.get("records", [])
        latest_punch = records[0].get("punchTime", "N/A") if records else "N/A"
        return {
            "status": data.get("status", "unknown"),
            "last_synced_at": data.get("last_synced_at", ""),
            "total_records": data.get("total_records", len(records)),
            "latest_punch": latest_punch,
        }
    except Exception:
        return {}


def main() -> int:
    now_bdt = datetime.now(BDT_TZ)
    # Python weekday(): Mon=0 .. Thu=3, Fri=4, Sat=5, Sun=6
    is_school_day = now_bdt.weekday() in (6, 0, 1, 2, 3)
    is_school_hour = 8 <= now_bdt.hour <= 14
    is_hourly_slot = 0 <= now_bdt.minute < 15
    force_report = os.getenv("FORCE_NTFY_REPORT", "").lower() in ("true", "1", "yes")

    print(f"[*] Watchdog started at {now_bdt.strftime('%Y-%m-%d %H:%M:%S')} BDT", flush=True)

    # 1. Run the Zlink scraper once
    scraper_path = os.path.join(SCRIPT_DIR, "zlink_automation_scraper.py")
    proc = subprocess.run(
        [sys.executable, scraper_path, "--once"],
        cwd=ROOT_DIR,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    if proc.stdout:
        print(proc.stdout, flush=True)
    if proc.stderr:
        print(proc.stderr, file=sys.stderr, flush=True)

    scraper_ok = proc.returncode == 0
    local_info = read_local_sync_summary()

    # 2. Verify Firestore health
    fs_ok, fs_info, fs_err = check_firestore_health()
    print(f"[*] Firestore health: ok={fs_ok}, info={fs_info}, err={fs_err}", flush=True)

    # 3. Emergency alert on any failure
    if not scraper_ok or not fs_ok:
        reasons = []
        if not scraper_ok:
            tail = (proc.stderr or proc.stdout or "").strip().splitlines()[-3:]
            tail_txt = " | ".join(tail) if tail else f"exit code {proc.returncode}"
            reasons.append(f"Zlink সিঙ্ক ব্যর্থ ({tail_txt[:220]})")
        if not fs_ok:
            reasons.append(f"Firestore সমস্যা ({fs_err})")

        msg = (
            f"সময়: {now_bdt.strftime('%d-%m-%Y %I:%M %p')}\n"
            f"সমস্যা: {'; '.join(reasons)}\n"
            f"সর্বশেষ পাঞ্চ: {local_info.get('latest_punch', 'N/A')}"
        )
        send_ntfy(
            "EMERGENCY: Ananda Pathshala",
            msg,
            priority="high",
            tags="rotating_light,warning",
        )
        return 1

    # 4. School-hours hourly summary (Sun–Thu, 8 AM–2 PM BDT, minute 00–14) or manual force
    if (is_school_day and is_school_hour and is_hourly_slot) or force_report:
        msg = (
            f"সময়: {now_bdt.strftime('%d-%m-%Y %I:%M %p')}\n"
            f"স্ট্যাটাস: বায়োমেট্রিক ও Firestore সিঙ্ক সচল\n"
            f"সর্বশেষ পাঞ্চ: {local_info.get('latest_punch', 'N/A')}\n"
            f"মোট রেকর্ড (Firestore): {fs_info.get('count', local_info.get('total_records', 0))}"
        )
        send_ntfy(
            "Ananda Pathshala Hourly Report",
            msg,
            priority="default",
            tags="white_check_mark",
        )
    else:
        print("[*] Healthy non-hourly run; skipping ntfy notification.", flush=True)

    return 0


if __name__ == "__main__":
    sys.exit(main())
