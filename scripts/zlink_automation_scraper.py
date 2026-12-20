"""
ZKBio Zlink (Minerva IoT) Attendance Automation Scraper
-------------------------------------------------------
আনন্দ পাঠশালা (Anando Pathshala) - বায়োমেট্রিক উপস্থিতি অটোমেশন স্ক্রিপ্ট
ডিভাইস: ZKTeco SenseFP M1 (SN: JUS3251800031)

স্বয়ংক্রিয় কার্যপ্রণালী:
১. Zlink ক্লাউডে লগইন (পপআপ নোটিফিকেশন হ্যান্ডলিং ও ইউজার এগ্রিমেন্ট টিক সহ)।
২. সরাসরি ট্রানজেকশন রিপোর্ট পেজে নেভিগেশন:
   https://zlink.minervaiot.com/zkbio_att/attendance/report/transaction
৩. শিক্ষার্থী ও শিক্ষকদের লাইভ পাঞ্চ রেকর্ড (কার্ড ও ফিঙ্গারপ্রিন্ট) ফেচ করা।
৪. public/attendance_synced_logs.json ফাইলে সংরক্ষণ করা, যা সফটওয়্যারে স্বয়ংক্রিয়ভাবে সিঙ্ক হয়।
"""

import os
import sys
import time
import json
from datetime import datetime

CONFIG_PATH = os.path.join(os.path.dirname(__file__), "zlink_config.json")
OUTPUT_FILE = os.path.join(os.path.dirname(os.path.dirname(__file__)), "public", "attendance_synced_logs.json")

# কনফিগারেশন লোড করা
config = {
    "zlink_url": "https://zlink.minervaiot.com",
    "username": "msianik.bd@gmail.com",
    "password": "",
    "sync_interval_minutes": 15,
    "headless": True
}

if os.path.exists(CONFIG_PATH):
    try:
        with open(CONFIG_PATH, "r", encoding="utf-8") as f:
            config.update(json.load(f))
    except Exception as e:
        print(f"[!] কনফিগ ফাইল লোড করতে সমস্যা: {e}", flush=True)

ZLINK_URL = os.getenv("ZLINK_URL", config.get("zlink_url", "https://zlink.minervaiot.com"))
USERNAME = os.getenv("ZLINK_USERNAME", config.get("username", "")).strip()
PASSWORD = os.getenv("ZLINK_PASSWORD", config.get("password", "")).strip()
SYNC_INTERVAL_MINUTES = int(os.getenv("SYNC_INTERVAL_MINUTES", config.get("sync_interval_minutes", 15)))
HEADLESS = str(os.getenv("HEADLESS", config.get("headless", True))).lower() not in ("false", "0", "no")

def run_scraper():
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("[!] Playwright পাওয়া যায়নি। ইনস্টল করতে লিখুন: py -m pip install playwright", flush=True)
        return False

    print(f"\n{'='*65}", flush=True)
    print(f"[{datetime.now().strftime('%Y-%m-%d %H:%M:%S')}] ZKBio Zlink অটো-সিঙ্ক শুরু হচ্ছে...", flush=True)
    print(f"{'='*65}", flush=True)

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=HEADLESS)
        context = browser.new_context(viewport={"width": 1440, "height": 900})
        page = context.new_page()

        try:
            # ১. লগইন পেজ ওপেন
            print(f"[*] {ZLINK_URL} সাইটে সংযোগ করা হচ্ছে...", flush=True)
            page.goto(ZLINK_URL, timeout=45000, wait_until="domcontentloaded")
            time.sleep(3)

            # নোটিফিকেশন মডাল বন্ধ
            try:
                popup_btn = page.locator('.ant-modal-content button:has-text("Confirm")').first
                if popup_btn.is_visible():
                    print("[*] নোটিফিকেশন পপআপ বন্ধ করা হয়েছে...", flush=True)
                    popup_btn.click()
                    time.sleep(1)
            except Exception:
                pass

            # লগইন ফর্ম পূরণ
            print(f"[*] ব্যবহারকারী '{USERNAME}' লগইন করা হচ্ছে...", flush=True)
            page.locator('#userName').fill(USERNAME)
            page.locator('#password').fill(PASSWORD)
            
            # ইউজার এগ্রিমেন্ট টিক
            agree_cb = page.locator('.ant-checkbox-wrapper:has-text("agree")').first
            if agree_cb.is_visible():
                agree_cb.click(force=True)

            auto_login = page.locator('.ant-checkbox-wrapper:has-text("Auto-login")').first
            if auto_login.is_visible():
                auto_login.click(force=True)

            # লগইন বাটন ক্লিক
            page.locator('.login-form-button').first.click(force=True)
            page.wait_for_url(lambda u: '/home' in u or '/login' not in u, timeout=15000)
            time.sleep(3)
            print("[✓] সফলভাবে ZKBio Zlink পোর্টালে লগইন সম্পন্ন হয়েছে!", flush=True)

            # ২. উপস্থিতি ট্রানজেকশন পেজে নেভিগেট
            transaction_url = "https://zlink.minervaiot.com/zkbio_att/attendance/report/transaction"
            print(f"[*] ট্রানজেকশন রিপোর্ট পেজে যাওয়া হচ্ছে: {transaction_url}", flush=True)
            page.goto(transaction_url, wait_until="domcontentloaded", timeout=45000)

            # মাইক্রো-ফ্রন্টএন্ড (cloudtime.minervaiot.com) ও টেবিল লোড হওয়া পর্যন্ত অপেক্ষা (সর্বোচ্চ ৪০ সেকেন্ড)
            for _ in range(20):
                time.sleep(2)
                rows_ready = len(page.locator('.ant-table-tbody tr:not(.ant-table-measure-row)').all())
                if rows_ready > 0:
                    break
                spinning = len(page.locator('.ant-spin-spinning').all())
                body_txt = page.locator('body').inner_text()
                if "Loading..." not in body_txt and spinning == 0 and page.locator('.ant-empty-description').count() > 0:
                    # টেবিল শেল লোড হয়ে থাকলে আরও ২ সেকেন্ড অপেক্ষা করে নিশ্চিত হওয়া
                    time.sleep(2)
                    if len(page.locator('.ant-table-tbody tr:not(.ant-table-measure-row)').all()) == 0:
                        break

            # ৩. পেজ সাইজ ১০০ এ পরিবর্তন করে সকল পৃষ্ঠা থেকে পূর্ণাঙ্গ ডেটা সংগ্রহ
            try:
                size_changer = page.locator('.ant-pagination-options-size-changer').first
                if size_changer.is_visible():
                    size_changer.click()
                    time.sleep(1)
                    opt_100 = page.locator('.ant-select-item-option:has-text("100")').first
                    if opt_100.is_visible():
                        opt_100.click()
                        for _ in range(8):
                            time.sleep(1)
                            if len(page.locator('.ant-spin-spinning').all()) == 0 and len(page.locator('.ant-table-tbody tr:not(.ant-table-measure-row)').all()) > 20:
                                break
                        time.sleep(1)
            except Exception as e:
                print(f"[!] পেজ সাইজ ১০০ পরিবর্তনে ব্যতিক্রম: {e}", flush=True)

            records = []
            seen_keys = set()
            page_num = 1

            while True:
                for _ in range(6):
                    time.sleep(1)
                    if len(page.locator('.ant-spin-spinning').all()) == 0:
                        break
                rows = page.locator('.ant-table-tbody tr:not(.ant-table-measure-row)').all()
                print(f"[*] পৃষ্ঠা {page_num} থেকে {len(rows)} টি ডাটা রো পর্যবেক্ষণ করা হচ্ছে...", flush=True)

                for r in rows:
                    cols = [c.strip() for c in r.locator("td").all_text_contents() if c.strip()]
                    if cols and len(cols) >= 5:
                        person_id = cols[0].strip()
                        name = cols[1].strip() if len(cols) > 1 else ""
                        department = cols[2].strip() if len(cols) > 2 else "Student"
                        
                        punch_time = ""
                        for c in cols:
                            if ("-" in c and ":" in c) or ("2026" in c) or ("2025" in c):
                                punch_time = c
                                break
                        if not punch_time and len(cols) >= 7:
                            punch_time = cols[6]

                        verification = "fingerprint"
                        for c in cols:
                            if "card" in c.lower():
                                verification = "card"
                                break
                            elif "finger" in c.lower():
                                verification = "fingerprint"
                                break

                        key = f"{person_id}_{punch_time}"
                        if key not in seen_keys and person_id and punch_time:
                            seen_keys.add(key)
                            records.append({
                                "userId": person_id,
                                "enrollId": person_id,
                                "name": name,
                                "department": department,
                                "personType": "teacher" if "teacher" in department.lower() else "student",
                                "punchTime": punch_time,
                                "time": punch_time,
                                "verificationMode": verification,
                                "deviceSn": "JUS3251800031",
                                "status": "on_time",
                                "fetchedAt": datetime.now().isoformat()
                            })

                next_btn = page.locator('.ant-pagination-next:not(.ant-pagination-disabled)').first
                if next_btn.is_visible() and next_btn.is_enabled():
                    next_btn.click(force=True)
                    page_num += 1
                    time.sleep(2)
                else:
                    break

            if len(records) == 0:
                print("[X] Zlink ট্রানজেকশন পেজ থেকে কোনো রেকর্ড পাওয়া যায়নি (সম্ভাব্য ধীর লোড বা নেটওয়ার্ক সমস্যা); পূর্বের JSON সংরক্ষণ করা হয়েছে।", flush=True)
                return False

            # ৪. সর্বশেষ পাঞ্চ সবার উপরে সাজানো এবং JSON ফাইলে আউটপুট সেভ
            records.sort(key=lambda x: str(x.get("punchTime", "")), reverse=True)
            payload = {
                "last_synced_at": datetime.now().isoformat(),
                "device_sn": "JUS3251800031",
                "device_model": "ZKTeco SenseFP M1",
                "status": "success",
                "total_records": len(records),
                "records": records,
                "data": records
            }

            os.makedirs(os.path.dirname(OUTPUT_FILE), exist_ok=True)
            with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
                json.dump(payload, f, ensure_ascii=False, indent=2)

            print(f"[✓] আনন্দ পাঠশালা পোর্টালে {len(records)} টি লাইভ পাঞ্চ সফলভাবে সংরক্ষিত হয়েছে!", flush=True)
            print(f"[✓] আউটপুট ফাইল: {OUTPUT_FILE}", flush=True)

            # ৫. সরাসরি Google Cloud Firestore ডাটাবেজে লাইভ মার্জ ও আপলোড
            fs_ok = False
            try:
                import urllib.request
                import urllib.error
                from datetime import timezone, timedelta

                script_dir = os.path.dirname(os.path.abspath(__file__))
                if script_dir not in sys.path:
                    sys.path.insert(0, script_dir)
                from firestore_auth import get_firestore_auth_headers, get_firestore_portal_base

                bdt_tz = timezone(timedelta(hours=6))
                fs_base = get_firestore_portal_base()
                fs_url = f"{fs_base}/biometric_logs"
                fs_auth_headers, fs_auth_err = get_firestore_auth_headers()
                if not fs_auth_headers:
                    raise RuntimeError(f"Firestore Auth ব্যর্থ: {fs_auth_err}")

                bn_digits = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
                en_digits = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")
                bn_months = [
                    "জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন",
                    "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"
                ]

                def to_bn(val):
                    return str(val).translate(bn_digits)

                def format_bn_time(dt_obj):
                    hr = dt_obj.hour
                    if hr < 12:
                        period = "সকাল"
                    elif hr < 15:
                        period = "দুপুর"
                    elif hr < 18:
                        period = "বিকাল"
                    else:
                        period = "রাত"
                    hr12 = hr % 12 or 12
                    return f"{period} {to_bn(f'{hr12:02d}:{dt_obj.minute:02d}')}"

                def format_bn_date(dt_obj):
                    return f"{to_bn(f'{dt_obj.day:02d}')} {bn_months[dt_obj.month - 1]} {to_bn(dt_obj.year)}"

                # শিক্ষার্থী ও শিক্ষকদের তালিকা Firestore থেকে লোড করা যাতে personId ও nameBn হুবহু মিলে যায়
                student_lookup = {}
                teacher_lookup = {}
                try:
                    with urllib.request.urlopen(urllib.request.Request(f"{fs_base}/students", headers=fs_auth_headers, method="GET"), timeout=15) as s_resp:
                        if s_resp.status == 200:
                            s_doc = json.loads(s_resp.read().decode("utf-8"))
                            for sv in s_doc.get("fields", {}).get("items", {}).get("arrayValue", {}).get("values", []):
                                sf = sv.get("mapValue", {}).get("fields", {})
                                sid = sf.get("id", {}).get("stringValue", "").strip()
                                roll_bn = sf.get("rollNo", {}).get("stringValue", "").strip()
                                roll_en = roll_bn.translate(en_digits)
                                info = {
                                    "id": sid,
                                    "nameBn": sf.get("nameBn", {}).get("stringValue", "").strip(),
                                    "nameEn": sf.get("nameEn", {}).get("stringValue", "").strip(),
                                    "className": sf.get("className", {}).get("stringValue", "").strip(),
                                    "rollNo": roll_bn,
                                }
                                if roll_en:
                                    student_lookup[roll_en] = info
                                if sid.startswith("std-zk-"):
                                    student_lookup[sid.replace("std-zk-", "", 1)] = info
                except Exception as st_err:
                    print(f"[!] শিক্ষার্থী তালিকা লোড সতর্কতা: {st_err}", flush=True)

                try:
                    with urllib.request.urlopen(urllib.request.Request(f"{fs_base}/teachers", headers=fs_auth_headers, method="GET"), timeout=15) as t_resp:
                        if t_resp.status == 200:
                            t_doc = json.loads(t_resp.read().decode("utf-8"))
                            for tv in t_doc.get("fields", {}).get("items", {}).get("arrayValue", {}).get("values", []):
                                tf = tv.get("mapValue", {}).get("fields", {})
                                tid = tf.get("id", {}).get("stringValue", "").strip()
                                bio_id = tf.get("biometricEnrollId", {}).get("stringValue", "").strip()
                                uname = tf.get("username", {}).get("stringValue", "").strip()
                                info = {
                                    "id": tid,
                                    "nameBn": tf.get("nameBn", {}).get("stringValue", "").strip(),
                                    "nameEn": tf.get("nameEn", {}).get("stringValue", "").strip(),
                                }
                                for k in (bio_id, uname, tid):
                                    if k:
                                        teacher_lookup[k.lower()] = info
                except Exception as tc_err:
                    print(f"[!] শিক্ষক তালিকা লোড সতর্কতা: {tc_err}", flush=True)

                def resolve_person_fields(enroll_id, person_type, fallback_name):
                    if person_type == "teacher":
                        matched = teacher_lookup.get(enroll_id.lower())
                        if matched:
                            return {
                                "personId": matched["id"] or enroll_id,
                                "nameBn": matched["nameBn"] or fallback_name,
                                "nameEn": matched["nameEn"] or fallback_name,
                            }
                        return {
                            "personId": enroll_id,
                            "nameBn": fallback_name,
                            "nameEn": fallback_name,
                        }
                    matched = student_lookup.get(enroll_id)
                    if matched:
                        return {
                            "personId": matched["id"] or f"std-zk-{enroll_id}",
                            "nameBn": matched["nameBn"] or fallback_name,
                            "nameEn": matched["nameEn"] or fallback_name,
                            "className": matched["className"],
                            "rollNo": matched["rollNo"] or to_bn(enroll_id),
                        }
                    default_id = f"std-zk-{enroll_id}" if enroll_id.isdigit() else enroll_id
                    return {
                        "personId": default_id,
                        "nameBn": fallback_name,
                        "nameEn": fallback_name,
                        "rollNo": to_bn(enroll_id) if enroll_id.isdigit() else enroll_id,
                    }

                # বিদ্যমান Firestore রেকর্ড পড়া যাতে পুরোনো ডেটা হারিয়ে না যায়
                now_ms = int(datetime.now(bdt_tz).timestamp() * 1000)
                max_allowed_ts_ms = now_ms + 5 * 60 * 1000
                existing_bio_map = {}
                dropped_invalid_count = 0
                try:
                    get_req = urllib.request.Request(fs_url, headers=fs_auth_headers, method="GET")
                    with urllib.request.urlopen(get_req, timeout=15) as get_resp:
                        if get_resp.status == 200:
                            existing_doc = json.loads(get_resp.read().decode("utf-8"))
                            raw_existing = existing_doc.get("fields", {}).get("items", {}).get("arrayValue", {}).get("values", [])
                            for ev in raw_existing:
                                ef = ev.get("mapValue", {}).get("fields", {})
                                e_id = ef.get("enrollId", {}).get("stringValue", "").strip().translate(en_digits)
                                e_ts = ef.get("timestamp", {}).get("integerValue", "").strip()
                                if e_ts and int(e_ts) > max_allowed_ts_ms:
                                    dropped_invalid_count += 1
                                    continue
                                # কেবল পূর্ণাঙ্গ BiometricPunchLog স্কিমার রেকর্ড সংরক্ষণ করা
                                if e_id and e_ts and "punchTimeStr" in ef:
                                    dedup_key = f"{e_id}_{e_ts}"
                                    if dedup_key in existing_bio_map:
                                        continue
                                    e_type = ef.get("personType", {}).get("stringValue", "student")
                                    e_name = ef.get("nameEn", {}).get("stringValue", "") or ef.get("nameBn", {}).get("stringValue", "")
                                    resolved = resolve_person_fields(e_id, e_type, e_name)
                                    ef["personId"] = {"stringValue": resolved["personId"]}
                                    if resolved.get("nameBn"):
                                        ef["nameBn"] = {"stringValue": resolved["nameBn"]}
                                    if resolved.get("nameEn"):
                                        ef["nameEn"] = {"stringValue": resolved["nameEn"]}
                                    if resolved.get("className"):
                                        ef["className"] = {"stringValue": resolved["className"]}
                                    if resolved.get("rollNo"):
                                        ef["rollNo"] = {"stringValue": resolved["rollNo"]}
                                    existing_bio_map[dedup_key] = ev
                except Exception as read_err:
                    print(f"[!] বিদ্যমান Firestore রেকর্ড পড়তে সতর্কতা: {read_err}", flush=True)

                seen_bio_keys = set()
                new_values = []
                truly_new_count = 0
                replaced_non_zlink = 0
                for idx, r in enumerate(records):
                    pt_str = str(r.get("punchTime", "")).strip()
                    dt = datetime.now(bdt_tz)
                    try:
                        dt = datetime.strptime(pt_str[:19], "%Y-%m-%d %H:%M:%S").replace(tzinfo=bdt_tz)
                    except Exception:
                        pass
                    ts_ms = int(dt.timestamp() * 1000)
                    enroll_id = str(r.get("enrollId", "")).strip()
                    dedup_key = f"{enroll_id.translate(en_digits)}_{ts_ms}"
                    if dedup_key in seen_bio_keys:
                        continue
                    seen_bio_keys.add(dedup_key)

                    existing_ev = existing_bio_map.get(dedup_key)
                    if existing_ev is None:
                        truly_new_count += 1
                    else:
                        existing_id = existing_ev.get("mapValue", {}).get("fields", {}).get("id", {}).get("stringValue", "")
                        if not existing_id.startswith("zlink-"):
                            replaced_non_zlink += 1

                    punch_type = "exit" if dt.hour >= 12 else "entry"
                    if punch_type == "entry":
                        status_val = "late" if (dt.hour > 8 or (dt.hour == 8 and dt.minute > 15)) else "on_time"
                        status_label_bn = "বিলম্বিত" if status_val == "late" else "সময়মতো"
                    else:
                        status_val = "early_exit" if dt.hour < 12 else "regular_exit"
                        status_label_bn = "আগে প্রস্থান" if status_val == "early_exit" else "নিয়মিত প্রস্থান"

                    person_name = str(r.get("name", "")).strip()
                    person_type = str(r.get("personType", "student"))
                    resolved = resolve_person_fields(enroll_id, person_type, person_name)
                    item_fields = {
                        "id": {"stringValue": f"zlink-{enroll_id}-{ts_ms}-{idx}"},
                        "enrollId": {"stringValue": enroll_id},
                        "personType": {"stringValue": person_type},
                        "personId": {"stringValue": resolved["personId"]},
                        "nameBn": {"stringValue": resolved["nameBn"]},
                        "nameEn": {"stringValue": resolved["nameEn"]},
                        "punchType": {"stringValue": punch_type},
                        "punchTimeStr": {"stringValue": format_bn_time(dt)},
                        "timestamp": {"integerValue": str(ts_ms)},
                        "dateStr": {"stringValue": format_bn_date(dt)},
                        "verificationMode": {"stringValue": str(r.get("verificationMode", "fingerprint"))},
                        "status": {"stringValue": status_val},
                        "statusLabelBn": {"stringValue": status_label_bn},
                        "deviceId": {"stringValue": "DEV-M1-MAIN"},
                        "deviceNameBn": {"stringValue": "মেইন গেট (ZKTeco SenseFP M1)"},
                        "syncedAt": {"integerValue": str(now_ms)},
                        "smsNotified": {"booleanValue": False}
                    }
                    if resolved.get("className"):
                        item_fields["className"] = {"stringValue": resolved["className"]}
                    if resolved.get("rollNo"):
                        item_fields["rollNo"] = {"stringValue": resolved["rollNo"]}
                    new_values.append({"mapValue": {"fields": item_fields}})

                valid_existing_values = []
                for k, ev in existing_bio_map.items():
                    if k in seen_bio_keys:
                        continue
                    ef = ev.get("mapValue", {}).get("fields", {})
                    e_id_str = ef.get("id", {}).get("stringValue", "")
                    e_enroll = ef.get("enrollId", {}).get("stringValue", "").strip().translate(en_digits)
                    e_ts_str = ef.get("timestamp", {}).get("integerValue", "").strip()
                    if e_id_str.startswith("import-json-") and e_enroll and e_ts_str.isdigit():
                        shifted_key = f"{e_enroll}_{int(e_ts_str) - 21600000}"
                        if shifted_key in seen_bio_keys:
                            dropped_invalid_count += 1
                            continue
                    valid_existing_values.append(ev)
                merged_values = new_values + valid_existing_values
                merged_values.sort(
                    key=lambda v: int(v.get("mapValue", {}).get("fields", {}).get("timestamp", {}).get("integerValue", "0") or "0"),
                    reverse=True
                )
                # Keep up to 500 historical logs safely below Firestore's 1 MiB document size limit
                merged_values = merged_values[:500]

                if truly_new_count == 0 and replaced_non_zlink == 0 and dropped_invalid_count == 0 and len(existing_bio_map) > 0:
                    target_url = f"{fs_url}?updateMask.fieldPaths=updatedAt&updateMask.fieldPaths=updatedAtMs"
                    body = {
                        "fields": {
                            "updatedAt": {"stringValue": datetime.now(bdt_tz).isoformat()},
                            "updatedAtMs": {"integerValue": str(now_ms)}
                        }
                    }
                else:
                    target_url = fs_url
                    body = {
                        "fields": {
                            "items": {"arrayValue": {"values": merged_values}},
                            "count": {"integerValue": str(len(merged_values))},
                            "updatedAt": {"stringValue": datetime.now(bdt_tz).isoformat()},
                            "updatedAtMs": {"integerValue": str(now_ms)}
                        }
                    }

                req = urllib.request.Request(
                    target_url,
                    data=json.dumps(body).encode("utf-8"),
                    headers={**fs_auth_headers, "Content-Type": "application/json"},
                    method="PATCH"
                )
                with urllib.request.urlopen(req, timeout=20) as resp:
                    if resp.status in (200, 204):
                        fs_ok = True
                        print(f"[✓] Google Cloud Firestore-এ {truly_new_count}টি নতুনসহ মোট {len(merged_values)}টি লাইভ বায়োমেট্রিক পাঞ্চ মার্জ ও সিঙ্ক সম্পন্ন হয়েছে!", flush=True)
            except urllib.error.HTTPError as fs_http_err:
                err_body = fs_http_err.read().decode("utf-8", errors="ignore")
                print(f"[X] Firestore ক্লাউড সিঙ্ক ব্যর্থ (HTTP {fs_http_err.code}): {err_body}", flush=True)
            except Exception as fs_err:
                print(f"[X] Firestore ক্লাউড সিঙ্ক ব্যর্থ: {fs_err}", flush=True)

            return fs_ok

        except Exception as e:
            print(f"[X] অটোমেশনে ত্রুটি: {str(e)}", flush=True)
            return False
        finally:
            browser.close()

if __name__ == "__main__":
    once_mode = "--once" in sys.argv or os.getenv("SYNC_ONCE", "").lower() in ("true", "1", "yes")

    if once_mode:
        print("[*] এককালীন ক্লাউড অটো-সিঙ্ক মোড (One-time Sync)...", flush=True)
        success = run_scraper()
        sys.exit(0 if success else 1)

    print(f"[*] আনন্দ পাঠশালা Zlink অটো-সিঙ্ক সার্ভিস চালু রয়েছে। প্রতি {SYNC_INTERVAL_MINUTES} মিনিট পর পর রান হবে...")
    print("[*] বন্ধ করতে কীবোর্ডে Ctrl + C চাপুন।\n", flush=True)

    while True:
        run_scraper()
        print(f"\n[*] পরবর্তী সিঙ্ক {SYNC_INTERVAL_MINUTES} মিনিট পর ({datetime.now().strftime('%H:%M:%S')})...\n", flush=True)
        time.sleep(SYNC_INTERVAL_MINUTES * 60)
