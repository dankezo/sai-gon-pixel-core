"""Chạy các nhóm kiểm thử game, giữ nhật ký chi tiết trong evidence/kiem-thu/."""
import argparse
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CHECKS = {
    "giao-dien": ("screen_layout", "composition", "personal_photo", "diem-hen", "replay", "transitions"),
    "nhiem-vu": ("activities","challenge_route"),
    "choi": ("locations", "shore", "story", "street_acceptance", "journey"),
    "toc-do": ("frame_pacing", "performance"),
}
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("nhom", choices=[*CHECKS, "tat-ca"])
parser.add_argument("--url", default="http://127.0.0.1:4173/?qa")
args = parser.parse_args()
cases = CHECKS.get(args.nhom) or sum(CHECKS.values(), ())
out = ROOT / "evidence" / "kiem-thu"
out.mkdir(parents=True, exist_ok=True)
failures = []
for case in cases:
    log = out / (case + ".log")
    command = [sys.executable, "-X", "utf8", str(ROOT / "tests" / (case + ".py")), args.url]
    if case in ("frame_pacing", "street_acceptance"):
        command.append("phat-hanh")
    with log.open("w", encoding="utf8") as file:
        result = subprocess.run(command, cwd=ROOT, stdout=file, stderr=subprocess.STDOUT)
    if result.returncode:
        failures.append(case)
        print(f"LỖI · {case} · {log}", flush=True)
        print("\n".join(log.read_text(encoding="utf8").splitlines()[-7:])[-1800:], flush=True)
    else:
        print(f"ĐẠT · {case}", flush=True)
sys.exit(bool(failures))
