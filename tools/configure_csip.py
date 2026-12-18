#!/usr/bin/env python3
"""Configure the CSIP-AUS client on a pre-built Rewired-S image (POST /api/csip_settings).

The pre-built images store the utility server URL, inverter rating and client certificate/key in
NVS instead of compiling them in. This tool logs into the dongle's web UI (HTTP digest auth, the
same login as http://<dongle>/) and posts the settings, then prints the status including the
LFDI that the utility/DNSP has to enroll.

    python3 tools/configure_csip.py --host 192.0.2.50 --password '...' \\
        --base-url https://utility.example/api/v2 --rated-w 5000 \\
        --cert device.pem --key device.key [--ca ca.pem]

    python3 tools/configure_csip.py --host 192.0.2.50 --password '...' --status

The password comes from --password, WINET_WEB_PASSWORD or a prompt. The default pre-built login
is admin / rewired-s until changed on the Settings page. Run this from the computer that can
reach the dongle; the client connects directly to <host>:80 (or the scheme/port you pass).
"""
import argparse
import getpass
import json
import os
import sys
import urllib.error
import urllib.request


def _url(host: str, path: str) -> str:
    base = host if "://" in host else "http://" + host
    return base.rstrip("/") + path


def _opener(username: str, password: str):
    mgr = urllib.request.HTTPPasswordMgrWithDefaultRealm()
    mgr.add_password(None, "http://", username, password)
    mgr.add_password(None, "https://", username, password)
    return urllib.request.build_opener(urllib.request.HTTPDigestAuthHandler(mgr))


def _request(opener, method: str, url: str, body: bytes | None = None, headers: dict | None = None):
    req = urllib.request.Request(url, data=body, method=method, headers=headers or {})
    try:
        with opener.open(req, timeout=15) as resp:
            return resp.status, resp.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")


def _pem(path: str, what: str) -> str:
    try:
        text = open(path, "r", encoding="utf-8").read()
    except OSError as e:
        raise SystemExit(f"cannot read {what} file {path}: {e}")
    if "-----BEGIN " not in text or "-----END " not in text:
        raise SystemExit(f"{path} does not look like a PEM {what}")
    return text.strip() + "\n"


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="Configure the CSIP-AUS client on a pre-built Rewired-S dongle")
    ap.add_argument("--host", required=True, help="dongle address, e.g. 192.0.2.50 (or http://host:port)")
    ap.add_argument("--username", default="admin", help="web UI username (default admin)")
    ap.add_argument("--password", help="web UI password (default: WINET_WEB_PASSWORD or a prompt)")
    ap.add_argument("--status", action="store_true", help="only show the current CSIP-AUS status")
    ap.add_argument("--base-url", help="utility CSIP-AUS server root or .../dcap URL (https://)")
    ap.add_argument("--rated-w", type=int, help="inverter AC rating in watts (e.g. 5000 for an SG5.0RS)")
    ap.add_argument("--cert", help="client certificate PEM (from the utility)")
    ap.add_argument("--key", help="client private key PEM")
    ap.add_argument("--ca", help="optional server CA certificate PEM (default: ESP-IDF bundle)")
    ap.add_argument("--lfdi", default="", help="override the LFDI derived from the certificate (40 hex)")
    ap.add_argument("--poll-seconds", type=float, default=30.0, help="poll interval in seconds (default 30)")
    ap.add_argument("--set-grad-w", type=int, default=100, help="DERSettings setGradW (default 100)")
    ap.add_argument("--device", type=int, default=0, help="sungrow_modbus inverter device index (default 0)")
    ap.add_argument("--csip-namespace", default="https://csipaus.org/ns",
                    help="CSIP-AUS extension namespace (v1.3: https://csipaus.org/ns/v1.3)")
    ap.add_argument("--disable", action="store_true", help="store the settings but keep the client idle")
    args = ap.parse_args(argv)

    password = args.password or os.environ.get("WINET_WEB_PASSWORD")
    if not password:
        password = getpass.getpass(f"Web password for {args.username}@{args.host}: ")
    opener = _opener(args.username, password)
    api = _url(args.host, "/api/csip_settings")

    if not args.status:
        missing = [n for n, v in (("--base-url", args.base_url), ("--rated-w", args.rated_w),
                                  ("--cert", args.cert), ("--key", args.key)) if not v]
        if missing:
            ap.error("missing required options: " + ", ".join(missing))
        if args.poll_seconds < 5 or args.poll_seconds > 3600:
            ap.error("--poll-seconds must be 5-3600")
        body = (
            f"base_url={args.base_url.strip()}\n"
            f"rated_w={args.rated_w}\n"
            f"enabled={0 if args.disable else 1}\n"
            f"lfdi={args.lfdi.strip()}\n"
            f"poll_ms={int(round(args.poll_seconds * 1000))}\n"
            f"set_grad_w={args.set_grad_w}\n"
            f"device={args.device}\n"
            f"csip_namespace={args.csip_namespace.strip()}\n"
            "---CERT---\n" + _pem(args.cert, "certificate") +
            "---KEY---\n" + _pem(args.key, "private key") +
            "---CA---\n" + (_pem(args.ca, "CA certificate") if args.ca else "")
        )
        status, text = _request(opener, "POST", api, body.encode("utf-8"),
                                {"Content-Type": "text/plain; charset=utf-8"})
        print(f"POST /api/csip_settings -> HTTP {status}")
        try:
            reply = json.loads(text)
            print(json.dumps(reply, indent=2))
            if status != 200 or not reply.get("ok"):
                return 1
        except ValueError:
            print(text)
            if status != 200:
                return 1

    status, text = _request(opener, "GET", api)
    print(f"GET /api/csip_settings -> HTTP {status}")
    try:
        info = json.loads(text)
        print(json.dumps(info, indent=2))
    except ValueError:
        print(text)
        return 1
    if status != 200 or not info.get("available"):
        return 1
    if info.get("lfdi"):
        print(f"\nLFDI to enroll with the utility: {info['lfdi']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
