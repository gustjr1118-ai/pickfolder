#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""픽폴더 ♥ — 화면 검수 스크립트
로컬 정적 서버를 띄우고 Playwright(Chromium)로 데스크톱/모바일 화면을 촬영·검증합니다.

  LD_LIBRARY_PATH=/workspace/.libs/usr/lib/x86_64-linux-gnu python3 tools/qa.py
  LD_LIBRARY_PATH=/workspace/.libs/usr/lib/x86_64-linux-gnu python3 tools/qa.py --url https://...

검사 항목
  · 콘솔/페이지 에러, 가로 스크롤, 깨진 이미지
  · 브랜드·안내문·검색창 placeholder 가 site.json 값으로 반영되는지
  · 필터 칩(전체/캐릭터/응원·직장인/부적)·정렬·실시간 검색
  · 1번 카드 버튼 클릭 시 "TeraBox 링크 준비 중 (곧 오픈!)" 토스트
  · 상세 시트 열기/닫기, 배경화면 4종 썸네일 로드
  · 모바일 2열 / 데스크톱 3열 그리드
"""
import argparse
import http.server
import json
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PREVIEW = os.path.join(ROOT, "preview")
SHOTS = {
    "desktop": "pickfolder-desktop.png",
    "mobile": "pickfolder-mobile.png",
    "mobile_full": "pickfolder-mobile-full.png",
    "desktop_sheet": "pickfolder-desktop-sheet.png",
    "mobile_toast": "pickfolder-mobile-toast.png",
}


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def log_message(self, *a):
        pass


def serve():
    httpd = socketserver.TCPServer(("127.0.0.1", 0), Handler)
    httpd.allow_reuse_address = True
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, port


INFO_JS = """() => {
  const de = document.documentElement;
  const cards = [...document.querySelectorAll('.card')];
  const grid = document.querySelector('.grid');
  const cols = grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 0;
  const broken = [...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.offsetParent !== null).map(i => i.src);
  return {
    title: document.title,
    scrollW: de.scrollWidth, clientW: de.clientWidth,
    cols,
    cards: cards.length,
    titles: cards.map(c => c.querySelector('.card__title').textContent.trim()),
    chips: [...document.querySelectorAll('.chip')].map(c => c.textContent.trim()),
    activeChip: (document.querySelector('.chip.is-active') || {}).textContent,
    brand: (document.querySelector('.brand__name') || {}).textContent,
    handle: (document.querySelector('.brand__handle') || {}).textContent,
    placeholder: (document.querySelector('#searchInput') || {}).placeholder,
    notice: [...document.querySelectorAll('.notice__title, .notice__lines li')].map(e => e.textContent.trim()),
    firstCover: (document.querySelector('.card__cover img') || {}).src,
    broken,
    fontLoaded: document.fonts.check('900 16px Pretendard')
  };
}"""


def run(url, tag):
    os.makedirs(PREVIEW, exist_ok=True)
    out = {"tag": tag, "url": url, "errors": [], "results": {}, "shots": {}}
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox"])
        # ── 데스크톱 1280×900
        ctx = b.new_context(viewport={"width": 1280, "height": 900}, device_scale_factor=1)
        pg = ctx.new_page()
        pg.on("console", lambda m: out["errors"].append("console:" + m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: out["errors"].append("pageerror:" + str(e)))
        pg.goto(url, wait_until="networkidle")
        pg.wait_for_timeout(500)
        info = pg.evaluate(INFO_JS)
        out["results"]["desktop"] = info

        s = os.path.join(PREVIEW, SHOTS["desktop"] if tag == "local" else f"pickfolder-{tag}-desktop.png")
        pg.screenshot(path=s)
        out["shots"]["desktop"] = s

        # 1번 카드 버튼 → 토스트
        pg.click('.card .card__btn')
        pg.wait_for_timeout(350)
        toast = pg.text_content("#toast")
        toast_show = pg.evaluate("document.querySelector('#toast').classList.contains('is-show')")
        out["results"]["toast"] = {"text": (toast or "").strip(), "shown": toast_show}
        pg.wait_for_timeout(300)

        # 상세 시트
        pg.click('.card .card__cover[data-open]')
        pg.wait_for_timeout(450)
        sheet = pg.evaluate("""() => {
          const s = document.querySelector('#sheet');
          return {
            open: s.classList.contains('is-open'),
            title: document.querySelector('#sheetTitle').textContent.trim(),
            items: [...document.querySelectorAll('#sheetGallery img')].map(i => ({src: i.src.split('/').slice(-1)[0], ok: i.complete && i.naturalWidth > 0})),
            buy: document.querySelector('#sheetBuy').textContent.trim()
          };
        }""")
        out["results"]["sheet"] = sheet
        s = os.path.join(PREVIEW, SHOTS["desktop_sheet"] if tag == "local" else f"pickfolder-{tag}-desktop-sheet.png")
        pg.screenshot(path=s)
        out["shots"]["desktop_sheet"] = s
        pg.click(".sheet__close")
        pg.wait_for_timeout(250)
        out["results"]["sheet_closed"] = not pg.evaluate("document.querySelector('#sheet').classList.contains('is-open')")

        # 필터: 부적
        pg.click('.chip[data-filter="부적"]')
        pg.wait_for_timeout(200)
        out["results"]["filter_bujeok"] = pg.evaluate("[...document.querySelectorAll('.card__title')].map(e=>e.textContent.trim())")
        pg.click('.chip[data-filter="all"]')
        pg.wait_for_timeout(150)

        # 검색: 뚱냥이
        pg.fill("#searchInput", "뚱냥이")
        pg.wait_for_timeout(250)
        out["results"]["search_qqang"] = pg.evaluate("[...document.querySelectorAll('.card__title')].map(e=>e.textContent.trim())")
        pg.fill("#searchInput", "없는검색어zzz")
        pg.wait_for_timeout(200)
        out["results"]["search_empty"] = {"emptyShown": pg.evaluate("!document.querySelector('#emptyState').hidden"), "text": pg.text_content("#emptyState").strip()}
        pg.fill("#searchInput", "")
        pg.wait_for_timeout(200)

        # 정렬: 오래된순
        pg.select_option("#sortSelect", "old")
        pg.wait_for_timeout(200)
        out["results"]["sort_old"] = pg.evaluate("[...document.querySelectorAll('.card__title')].map(e=>e.textContent.trim())")
        pg.select_option("#sortSelect", "new")
        pg.wait_for_timeout(150)
        ctx.close()

        # ── 모바일 390×844
        ctx = b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        pg = ctx.new_page()
        pg.on("console", lambda m: out["errors"].append("m-console:" + m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: out["errors"].append("m-pageerror:" + str(e)))
        pg.goto(url, wait_until="networkidle")
        pg.wait_for_timeout(500)
        out["results"]["mobile"] = pg.evaluate(INFO_JS)
        s = os.path.join(PREVIEW, SHOTS["mobile"] if tag == "local" else f"pickfolder-{tag}-mobile.png")
        pg.screenshot(path=s)
        out["shots"]["mobile"] = s
        s = os.path.join(PREVIEW, SHOTS["mobile_full"] if tag == "local" else f"pickfolder-{tag}-mobile-full.png")
        pg.screenshot(path=s, full_page=True)
        out["shots"]["mobile_full"] = s

        # 토스트 (모바일)
        pg.click('.card .card__btn')
        pg.wait_for_timeout(350)
        s = os.path.join(PREVIEW, SHOTS["mobile_toast"] if tag == "local" else f"pickfolder-{tag}-mobile-toast.png")
        pg.screenshot(path=s)
        out["shots"]["mobile_toast"] = s
        ctx.close()
        b.close()
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--url", default=None)
    ap.add_argument("--tag", default="local")
    args = ap.parse_args()

    httpd = None
    if args.url:
        url = args.url
    else:
        httpd, port = serve()
        url = f"http://127.0.0.1:{port}/index.html"

    out = run(url, args.tag)
    if httpd:
        httpd.shutdown()

    print(json.dumps(out, ensure_ascii=False, indent=2))
    r = out["results"]
    ok = True
    checks = {
        "no_errors": not out["errors"],
        "no_hscroll_desktop": r["desktop"]["scrollW"] <= r["desktop"]["clientW"],
        "no_hscroll_mobile": r["mobile"]["scrollW"] <= r["mobile"]["clientW"],
        "no_broken_imgs": not r["desktop"]["broken"] and not r["mobile"]["broken"],
        "desktop_3_cols": r["desktop"]["cols"] == 3,
        "mobile_2_cols": r["mobile"]["cols"] == 2,
        "font_loaded": r["desktop"]["fontLoaded"],
        "toast_pending": "TeraBox 링크 준비 중" in r["toast"]["text"] and r["toast"]["shown"],
        "sheet_opens": r["sheet"]["open"] and len(r["sheet"]["items"]) == 4 and all(i["ok"] for i in r["sheet"]["items"]),
        "sheet_closes": r["sheet_closed"],
        "filter_works": set(r["filter_bujeok"]) == {"삐뚤빼뚤 낙서 배경화면 4종", "뚱냥이 행운 부적 배경화면"},
        "search_works": len(r["search_qqang"]) >= 1 and all("뚱냥이" in t or "부적" in t or "낙서" in t for t in r["search_qqang"]),
        "search_empty": r["search_empty"]["emptyShown"],
        "sort_old": r["sort_old"][0] == "삐뚤빼뚤 낙서 배경화면 4종",
    }
    for k, v in checks.items():
        print(("PASS " if v else "FAIL ") + k)
        ok = ok and v
    print("ALL PASS" if ok else "SOME CHECKS FAILED")
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    main()
