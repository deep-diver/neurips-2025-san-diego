#if DEBUG
import AppKit
import WebKit
// Only included by tools/macos.sh debug. These diagnostics never run in the app.
extension Conference {
    func inspect(_ view: WKWebView,_ script:String){
        view.evaluateJavaScript(script){result,error in
           print("Check:", result ?? "—", error?.localizedDescription ?? "")
        }
    }
    func photo(_ view:WKWebView,_ key:String){
        let config=WKSnapshotConfiguration()
        config.snapshotWidth=620
        view.takeSnapshot(with:config){image,error in
            guard let tiff=image?.tiffRepresentation,
                let rep=NSBitmapImageRep(data:tiff),
                let data=rep.representation(using:.jpeg,properties:[.compressionFactor:0.9]) else {print("no photo",error?.localizedDescription ?? "");return}
            let url=URL(fileURLWithPath:FileManager.default.currentDirectoryPath).appendingPathComponent("tmp/mac-"+key+".jpg")
            try? data.write(to:url)
            print("snapshot",key)
        }
    }
    func beginDiagnostics(){
      func after(_ seconds:Double,_ task:@escaping @MainActor ()->Void){DispatchQueue.main.asyncAfter(deadline:.now()+seconds){task()}}
      if test=="persist" || test=="reopen" {
        after(6){
          self.inspect(self.hall, "location.hash='p119372'; document.body.dataset.ready")
        }
        after(8){
          if self.test=="persist" {
            self.inspect(self.hall, """
             (()=>{const save=document.querySelector('.mark')
             if(!save.classList.contains('is-saved')) save.click()
             const note=document.getElementById('memo')
             note.value='발표 메모 저장 확인'
             note.dispatchEvent(new Event('input',{bubbles:true}))
             return JSON.stringify([location.hash, note.value, document.querySelector('.modal-toast')?.innerText,localStorage.length])})()
             """)
          }else{
            self.inspect(self.hall,"JSON.stringify([location.hash,document.getElementById('memo')?.value,document.querySelector('.mark')?.className,localStorage.length])")
            self.photo(self.hall,"saved")
          }
        }
        after(10){NSApp.terminate(nil)}
        return
      }
      if test=="deck" {
        after(13){self.inspect(self.hall,"location.hash='t115066/slides/6'")}
        after(17){
          self.photo(self.hall,"deck-seat")
          self.inspect(self.hall,"JSON.stringify([document.querySelector('.deck-panel output').textContent,document.querySelector('#slide-page').naturalWidth])")
        }
        after(19){
          self.inspect(self.hall,"document.querySelector('[data-act=next-slide]').click();document.querySelector('#watch [data-act=enlarge]').click()")
        }
        after(21){
          self.photo(self.hall,"deck-full")
          self.inspect(self.hall,"JSON.stringify([document.querySelector('.deck-panel output').textContent,document.querySelector('#slide-page').naturalWidth])")
        }
        after(23){self.inspect(self.hall,"document.querySelector('.deck-panel [data-act=resume-guide]').click()")}
        after(26){
          self.photo(self.hall,"deck-guide")
          self.inspect(self.hall,"JSON.stringify([document.querySelector('#watch').className,document.querySelector('#elapsed').textContent,document.getElementById('world').getContext('webgl2').getError()])")
        }
        after(29){NSApp.terminate(nil)}
        return
      }
      if test=="poster" {
        after(10){
          self.inspect(self.hall, """
            (()=>{document.querySelector('[data-act="prefs"]').click()
             document.querySelector('[data-act="quality:ultra"]').click()
             const opt=document.querySelector('#focus-zoom')
             if(!opt.checked)opt.click()
             document.querySelector('dialog [data-act="close"]').click()
             location.hash='p118937'
             return JSON.stringify([document.body.dataset.ready,opt.checked])})()
           """)
        }
        after(14){
           self.inspect(self.hall,"document.querySelector('[data-act=\"explain:p118937\"]').click()")
        }
        after(18.85){
           self.photo(self.hall,"guide")
           self.inspect(self.hall,"JSON.stringify([document.querySelector('#watch').className,document.querySelector('#elapsed').textContent])")
        }
        after(20){self.inspect(self.hall,"document.querySelector('#watch [data-act=portrait]').click()")}
        after(22){
           self.photo(self.hall,"guide-person")
           self.inspect(self.hall,"JSON.stringify([document.querySelector('#watch .portrait').ariaPressed,document.querySelector('#elapsed').textContent])")
        }
        after(23){self.inspect(self.hall,"document.querySelector('#watch [data-act=enlarge]').click()")}
        after(25){
           self.inspect(self.hall, """
            (()=>{document.querySelector('#watch [data-act=magnify-sheet]').click()
            const gl=document.getElementById('world').getContext('webgl2')
            return JSON.stringify([document.querySelector('#guide-art').naturalWidth,
              document.querySelector('#watch .zoom-fit').textContent,
              document.querySelector('#elapsed').textContent,gl.isContextLost(),gl.getError()])})()
            """)
        }
        after(26){self.photo(self.hall,"guide-sheet")}
        after(27){self.inspect(self.hall,"document.querySelector('#watch [data-act=stand]').click()")}
        after(29){
           self.photo(self.hall,"guide-left")
           self.inspect(self.hall,"JSON.stringify([document.querySelector('#watch').hidden,document.getElementById('here')?.innerText])")
        }
        after(34){NSApp.terminate(nil)}
        return
      }
      if test=="focus" {
        after(10){
          self.inspect(self.hall, """
           (()=>{document.querySelector('[data-act="prefs"]').click()
             document.querySelector('[data-act="quality:ultra"]').click()
             const opt=document.querySelector('#focus-zoom')
             if(!opt.checked)opt.click()
             document.querySelector('dialog [data-act="close"]').click()
             location.hash='p119372'
             return JSON.stringify([document.body.dataset.ready,opt.checked])})()
           """)
        }
        after(15){
          self.inspect(self.hall,"document.querySelector('dialog [data-act=close]').click()")
        }
        after(17){
          self.photo(self.hall,"wide")
          self.inspect(self.hall,"document.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyZ',key:'z'}))")
        }
        after(22){
          self.photo(self.hall,"focus")
          self.inspect(self.hall, """
            (()=>{const gl=document.getElementById('world').getContext('webgl2')
            return JSON.stringify([location.hash,document.getElementById('here')?.innerText,gl.isContextLost(),gl.getError()])})()
            """)
        }
        after(23){
          self.inspect(self.hall,"document.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyZ',key:'z'}))")
        }
        after(26){self.photo(self.hall,"released")}
        after(29){NSApp.terminate(nil)}
        return
      }
      if test=="coast" {
        after(8){
          self.inspect(self.hall, """
            (()=>{document.querySelector('[data-act="prefs"]').click()
            document.querySelector('[data-act="quality:ultra"]').click()
            const enabled=document.getElementById('stabilize')
            const initial=enabled.checked
            if(!enabled.checked) enabled.click()
            document.querySelector('dialog [data-act="close"]').click()
            location.hash='bay/cloud'
            return JSON.stringify([document.body.dataset.ready,initial,document.getElementById('world').width])})()
            """)
        }
        after(15){
          self.photo(self.hall,"coast")
          self.inspect(self.hall, """
            (()=>{const gl=document.getElementById('world').getContext('webgl2')
            return JSON.stringify([location.hash,document.getElementById('here')?.innerText,gl.isContextLost(),gl.getError()])})()
            """)
        }
        after(17){self.inspect(self.hall,"location.hash='ferry/sunset';true")}
        after(24){
          self.inspect(self.hall,"JSON.stringify([document.getElementById('here')?.innerText,document.getElementById('world').getContext('webgl2').getError()])")
          self.photo(self.hall,"voyage")
        }
        after(28){NSApp.terminate(nil)}
        return
      }
      if test=="language" {
        after(10){
          self.inspect(self.hall,"JSON.stringify([document.documentElement.lang,document.querySelector('.hud-oral')?.innerText,document.querySelector('#here')?.textContent])")
          self.inspect(self.hall,"location.hash='bay/sunset'")
        }
        after(13){
          self.inspect(self.hall,"""
           document.querySelector('[data-act="prefs"]').click()
           document.querySelector('[data-act="language:ko"]').click()
          """)
        }
        after(24){
          self.inspect(self.hall,"JSON.stringify([document.documentElement.lang,document.querySelector('.hud-oral')?.innerText,document.querySelector('#here')?.textContent])")
          self.photo(self.hall,"ko")
        }
        after(26){
          self.inspect(self.hall,"""
           document.querySelector('[data-act="prefs"]').click()
           document.querySelector('[data-act="language:en"]').click()
          """)
        }
        after(37){
          self.inspect(self.hall,"JSON.stringify([document.documentElement.lang,document.querySelector('.hud-oral')?.innerText,document.querySelector('#here')?.textContent])")
          self.photo(self.hall,"en")
        }
        after(40){NSApp.terminate(nil)}
        return
      }
      if test=="tour" {
        after(9){
          self.inspect(self.hall,"JSON.stringify([document.body.dataset.ready,!!document.querySelector('#loading'),document.getElementById('world').width,document.visibilityState])")
          self.photo(self.hall,"entrance")
        }
        after(12){
          self.inspect(self.hall,"document.querySelector('.hud-oral').click();document.querySelector('.shortcut').click();")
        }
        after(19){
          self.inspect(self.hall,"JSON.stringify([document.querySelector('#elapsed')?.innerText,document.getElementById('scrub')?.value,document.querySelector('.big-play')?.title])")
          self.photo(self.hall,"stage")
        }
        after(22){
          self.inspect(self.hall,"document.querySelector('.depart').click();document.querySelector('.hud-search').click();document.querySelector('.result-open').click();")
        }
        after(25){
          self.inspect(self.hall,"JSON.stringify([document.getElementById('poster-art')?.naturalWidth,document.querySelector('.abstract-text')?.innerText.slice(0,30)])")
          self.photo(self.hall,"read")
        }
        after(28){NSApp.terminate(nil)}
        return
      }
      after(5){
        self.inspect(self.hall, "JSON.stringify([document.title,document.body.dataset.ready,document.body.innerText.slice(-195),document.getElementById('world').width])")
        self.photo(self.hall,"start")
      }
      after(7){
        self.inspect(self.hall,"document.querySelector('.hud-oral').click();document.querySelector('.shortcut').click();")
      }
      after(10){
        self.inspect(self.hall,"JSON.stringify([document.querySelector('#elapsed')?.innerText,document.querySelector('.big-play')?.title,document.querySelector('#watch')?.hidden,location.href])")
        self.photo(self.hall,"talk")
        if self.test=="player"{
          self.inspect(self.hall,"document.querySelector('.player-actions .stream')?.click()")
        }
      }
      after(13){
        if self.test != "player" {
           self.inspect(self.hall,"document.querySelector('.depart').click();document.querySelector('.hud-search').click();document.querySelector('.result-open').click();")
        }
      }
      after(16){
        if let overlay=self.overlay {
          self.inspect(overlay.browser,"JSON.stringify([document.title,document.querySelector('.video-embed')?.getBoundingClientRect(),document.querySelectorAll('iframe').length])")
          self.photo(overlay.browser,"video")
        }else{
          self.inspect(self.hall,"JSON.stringify([document.getElementById('poster-art')?.naturalWidth,document.querySelector('.abstract-text')?.innerText.slice(0,30)])")
          self.photo(self.hall,"poster")
        }
      }
      if test=="player"{
       after(20){
         guard let b=self.overlay?.browser, let win=b.window else{return}
         // Exercise the public player's visible play control in this test window.
         let center=b.convert(NSPoint(x:b.bounds.width * 0.31,y:b.bounds.height * (b.isFlipped ? 0.55:0.45)),to:nil)
         for kind:NSEvent.EventType in [.leftMouseDown,.leftMouseUp] {
            if let event=NSEvent.mouseEvent(with:kind,location:center,modifierFlags:[],timestamp:ProcessInfo.processInfo.systemUptime,windowNumber:win.windowNumber,context:nil,eventNumber:1,clickCount:1,pressure:1){win.sendEvent(event)}
         }
       }
       after(26){if let b=self.overlay?.browser {
          b.requestMediaPlaybackState(completionHandler:{state in print("Official media status:",state == .playing ? "playing":String(state.rawValue))})
          self.photo(b,"running")
       }}
      }
      after(test=="player" ? 28:18){NSApp.terminate(nil)}
    }
}
#endif
