from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
        args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--no-sandbox"])
    pg = b.new_page(viewport={"width":412,"height":800}); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("file:///home/claude/work/dbg_gz.html"); pg.wait_for_timeout(2500)
    pg.evaluate("() => { window.__add(); }"); pg.wait_for_timeout(150)
    pg.keyboard.press("Alt+a"); pg.wait_for_timeout(100)
    print("custom listed", pg.evaluate("() => StudioKeys.list().some(k => k.id === 'custom-sel-mesh' && k.hasAction)"))
    pg.evaluate("() => StudioKeys.press('custom-sel-mesh')"); pg.wait_for_timeout(150)
    print("selected after custom action", pg.evaluate("() => window.__osel2().length"))
    print("toast", pg.evaluate("() => document.getElementById('toast-msg').textContent"))
    pg.evaluate("() => StudioKeys.register({ id:'boom', label:'Boom', group:'Custom', action(){ throw new Error('uji') } })")
    pg.evaluate("() => StudioKeys.press('boom')"); pg.wait_for_timeout(100)
    print("error toast", pg.evaluate("() => document.getElementById('toast-msg').textContent"))
    print("page errors", errs[:3]); b.close()
