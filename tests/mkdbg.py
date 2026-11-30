src="/home/claude/work/out/blender_studio.html"; dst="/home/claude/work/dbg.html"
s=open(src,encoding="utf-8").read()
hook=("window.__st = () => state; window.__kf = () => kfSel; window.__view = () => tlView; window.__setFrame = (f) => setFrame(f); "
      "window.__insertKey = (s, ch) => insertKeyframe(s, ch); window.__clip = () => tlClip; window.__sel = (id) => selectObject(id); "
      "window.__render = () => renderTimelineVisuals(); window.__mig = (l) => migrateKeyframes(l); window.__chans = () => tlKeyChans; "
      "window.__open = () => tlOpen; window.__add = () => createMeshObject('cube', {x:3,y:0,z:0}, false, null, 'Cube2', '#ff0000');"
      "window.__ease = (...a) => easeCurve(...a); window.__samp = (...a) => sampleKeyTrack(...a); window.__recalc = (...a) => recalcTrackHandles(...a);"
      "window.__geX = (...a) => geX(...a); window.__geY = (...a) => geY(...a); window.__geAddSel = (...a) => geAddSel(...a); window.__geDraw = () => geDraw(); window.__openGraph = () => openGraph(); window.__GE = () => GE;\n")
a="      function undoAction() {"
assert s.count(a)==1
open(dst,"w",encoding="utf-8").write(s.replace(a,hook+a,1)); print("dbg written")
