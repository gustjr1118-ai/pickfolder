#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""픽폴더 VOL.1 인스타 피드 표지(4:5, 1080x1350) 제작 스크립트.
    tools/cover.html 을 Playwright Chromium으로 촬영해
    assets/thumbs/vol1-cover.png (원본)와 웹용 webp를 만든다.
    사용법: python3 tools/make-cover.py
"""
import os
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = os.path.join(ROOT, "tools", "cover.html")
OUT = os.path.join(ROOT, "assets", "thumbs", "vol1-cover.png")
W, H = 1080, 1350


def main():
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--no-sandbox", "--font-render-hinting=none"])
        pg = b.new_page(viewport={"width": W, "height": H}, device_scale_factor=1)
        pg.goto("file://" + HTML)
        pg.wait_for_load_state("networkidle")
        pg.evaluate("document.fonts.ready")
        pg.wait_for_timeout(400)
        pg.screenshot(path=OUT, clip={"x": 0, "y": 0, "width": W, "height": H})
        b.close()
    print("saved", OUT)


if __name__ == "__main__":
    main()
