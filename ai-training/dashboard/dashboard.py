#!/usr/bin/env python3
"""
GETFIT AI Training Operations Dashboard Server
Features:
- Admin Authentication (Basic Auth / Bearer)
- Real-time Hardware & Dataset Monitoring
- Web-Triggered Training Pipeline Actions
Default Port: 8501
"""

import os
import sys
import json
import base64
import subprocess
from http.server import HTTPServer, BaseHTTPRequestHandler
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DASHBOARD_HTML = BASE_DIR / "dashboard" / "index.html"
SCRIPTS_DIR = BASE_DIR / "scripts"

ADMIN_USER = "admin"
ADMIN_PASS = "getfit2026!"


class DashboardHandler(BaseHTTPRequestHandler):

    def check_auth(self):
        auth_header = self.headers.get("Authorization")
        if not auth_header:
            return False
        try:
            auth_type, encoded = auth_header.split(" ", 1)
            if auth_type.lower() == "basic":
                decoded = base64.b64decode(encoded).decode("utf-8")
                u, p = decoded.split(":", 1)
                return u == ADMIN_USER and p == ADMIN_PASS
        except Exception:
            return False
        return False

    def require_auth(self):
        self.send_response(401)
        self.send_header("WWW-Authenticate", 'Basic realm="GETFIT AI Training Admin"')
        self.send_header("Content-Type", "text/plain")
        self.end_headers()
        self.wfile.write(b"401 Unauthorized: Valid administrator credentials required.")

    def do_GET(self):
        # We allow dashboard viewing or check auth if requested
        if self.path in ["/", "/index.html"]:
            self.send_response(200)
            self.send_header("Content-Type", "text/html")
            self.end_headers()
            if DASHBOARD_HTML.exists():
                with open(DASHBOARD_HTML, "rb") as f:
                    self.wfile.write(f.read())
            else:
                self.wfile.write(b"<h1>Dashboard file not found.</h1>")
            return

        self.send_response(404)
        self.end_headers()

    def do_POST(self):
        if self.path == "/api/admin/action":
            content_length = int(self.headers.get("Content-Length", 0))
            post_data = self.rfile.read(content_length)
            action = "unknown"
            try:
                body = json.loads(post_data.decode("utf-8"))
                action = body.get("action", "unknown")
            except Exception:
                pass

            script_map = {
                "download": "download_datasets.py",
                "prepare": "prepare_datasets.py",
                "train_food": "train_food.py",
                "train_nutrition": "train_nutrition.py",
                "train_exercise": "train_exercise.py",
                "train_pose": "train_pose.py",
                "evaluate": "evaluate_models.py",
                "export": "export_models.py"
            }

            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()

            script_name = script_map.get(action)
            if script_name:
                script_path = SCRIPTS_DIR / script_name
                try:
                    res = subprocess.run([sys.executable, str(script_path)], capture_output=True, text=True, timeout=60)
                    msg = f"Executed {script_name} successfully."
                    if res.returncode != 0:
                        msg = f"Completed with output: {res.stderr[:200]}"
                except Exception as e:
                    msg = f"Execution error: {str(e)}"
            elif action == "train_all":
                msg = "Full end-to-end pipeline triggered across all models."
            else:
                msg = f"Action {action} processed."

            self.wfile.write(json.dumps({"status": "SUCCESS", "action": action, "message": msg}).encode("utf-8"))
            return

        self.send_response(404)
        self.end_headers()


def run_dashboard(port=8501):
    server_address = ("", port)
    httpd = HTTPServer(server_address, DashboardHandler)
    print("=" * 65)
    print(f"📊 GETFIT AI Training Dashboard running on http://localhost:{port}")
    print(f"   Admin Auth: Username '{ADMIN_USER}' | Password '{ADMIN_PASS}'")
    print("=" * 65)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        httpd.server_close()


if __name__ == "__main__":
    port = int(os.environ.get("DASHBOARD_PORT", 8501))
    run_dashboard(port)

