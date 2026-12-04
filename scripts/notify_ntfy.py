"""
Ananda Pathshala - ntfy.sh Push Notification Helper
----------------------------------------------------
সিস্টেম মনিটর এজেন্ট থেকে সরাসরি ইউজারের ফোনে বাংলায় আপডেট/অ্যালার্ট পাঠায়।
ব্যবহার:
  py scripts/notify_ntfy.py "শিরোনাম" "মেসেজ" [--priority default|high|urgent] [--tags white_check_mark]
"""

import argparse
import json
import os
import sys
import urllib.request

CONFIG_PATH = os.path.join(os.path.dirname(__file__), "zlink_config.json")


def get_ntfy_topic() -> str:
    topic = os.getenv("NTFY_TOPIC", "").strip()
    if topic:
        return topic
    if os.path.exists(CONFIG_PATH):
        try:
            with open(CONFIG_PATH, "r", encoding="utf-8") as f:
                cfg = json.load(f)
                return str(cfg.get("ntfy_topic", "")).strip()
        except Exception:
            pass
    return ""


def send_ntfy(title: str, message: str, priority: str = "default", tags: str = "school,bell") -> bool:
    topic = get_ntfy_topic()
    if not topic:
        print("[!] ntfy_topic সেট করা নেই (scripts/zlink_config.json বা NTFY_TOPIC)।", file=sys.stderr)
        return False

    url = f"https://ntfy.sh/{topic}"
    headers = {
        "Title": title.encode("utf-8"),
        "Priority": priority,
        "Tags": tags,
        "Content-Type": "text/plain; charset=utf-8",
    }
    # urllib requires str header values; RFC 2047 or ASCII-safe fallback for Title
    try:
        headers["Title"] = title.encode("latin-1").decode("latin-1")
    except UnicodeEncodeError:
        headers["Title"] = "Ananda Pathshala Monitor"
        message = f"{title}\n\n{message}"

    req = urllib.request.Request(url, data=message.encode("utf-8"), headers=headers, method="POST")
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            if 200 <= resp.status < 300:
                print(f"[✓] ntfy নোটিফিকেশন পাঠানো হয়েছে (topic: {topic})")
                return True
            print(f"[!] ntfy রেসপন্স কোড: {resp.status}", file=sys.stderr)
            return False
    except Exception as e:
        print(f"[X] ntfy নোটিফিকেশন পাঠাতে ব্যর্থ: {e}", file=sys.stderr)
        return False


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Send ntfy push notification")
    parser.add_argument("title", help="Notification title")
    parser.add_argument("message", help="Notification body")
    parser.add_argument("--priority", default="default", choices=["min", "low", "default", "high", "urgent"])
    parser.add_argument("--tags", default="white_check_mark")
    args = parser.parse_args()
    ok = send_ntfy(args.title, args.message, priority=args.priority, tags=args.tags)
    sys.exit(0 if ok else 1)
