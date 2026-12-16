import Foundation
import AppKit
import WebKit
import UniformTypeIdentifiers

private struct ProgramIndex: Decodable {
    struct Item: Decodable { var id: Int; var video: Int? }
    var talks: [Item]
}

@MainActor
final class Conference: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    var window: NSWindow!
    var hall: WKWebView!
    var overlay: Recording?
    var assets: LocalFiles!
    var allowedVideos: [Int:Int] = [:]
    var diagnostics = false
    private var korean = false
    private func local(_ english:String,_ koreanTitle:String)->String {
        korean ? koreanTitle : english
    }
    func webView(_ view:WKWebView,didFinish navigation:WKNavigation!) {
        guard view === hall, LocalFiles.allowed(view.url) else {return}
        view.evaluateJavaScript("document.documentElement.lang"){ [weak self] result,_ in
            guard let self=self else {return}
            let next = (result as? String) == "ko"
            guard next != self.korean else {return}
            self.korean=next
            if !self.diagnostics {self.menus()}
        }
    }
    #if DEBUG
    var test: String { ProcessInfo.processInfo.environment["SDWALK_TEST"] ?? "" }
    #endif
    func applicationDidFinishLaunching(_ notice: Notification) {
        #if DEBUG
        diagnostics = !test.isEmpty
        #endif
        let folder = Bundle.main.resourceURL!.appendingPathComponent("Hall",isDirectory:true)
        assets = LocalFiles(folder)
        do {
            let index = try Data(contentsOf:folder.appendingPathComponent("data/program.json"))
            let events = try JSONDecoder().decode(ProgramIndex.self, from:index)
            for item in events.talks {
                if let id = item.video {allowedVideos[item.id] = id}
            }
        } catch {
            NSAlert(error:error).runModal();NSApp.terminate(nil);return
        }
        let options = WKWebViewConfiguration()
        let channels = options.userContentController
        for name in ["recording","fullscreen","exportNotes","copyURL"] {
            channels.add(self,name:name)
        }
        #if DEBUG
        if diagnostics {
            channels.add(self,name:"testLog")
            channels.addUserScript(WKUserScript(source:"""
              function report(s){window.webkit.messageHandlers.testLog.postMessage(String(s).slice(0,280))}
              addEventListener('error',e=>report(e?.error?.stack||e?.message||e?.target?.src||'load error'),true)
              addEventListener('unhandledrejection',e=>report('reject '+e.reason))
              const previous=console.error
              console.error=(...a)=>{report(a.join(' '));previous(...a)}
            """, injectionTime:.atDocumentStart, forMainFrameOnly:true))
        }
        #endif
        options.setURLSchemeHandler(assets,forURLScheme:LocalFiles.scheme)
        options.mediaTypesRequiringUserActionForPlayback = []
        options.preferences.isElementFullscreenEnabled = true
        options.preferences.isTextInteractionEnabled = true
        let screen = NSScreen.main?.visibleFrame ?? NSRect(x:0,y:0,width:1480,height:880)
        let area=NSRect(x:0,y:0,width:min(1520,screen.width*0.94),height:min(970,screen.height*0.9))
        let win = NSWindow(contentRect:area,styleMask:[.titled,.resizable,.closable,.miniaturizable],backing:.buffered,defer:false)
        window = win
        win.title = "NeurIPS 2025    ·    San Diego"
        win.titlebarAppearsTransparent = false
        win.setContentSize(area.size)
        win.contentMinSize = NSSize(width:820,height:540)
        win.center()
        win.isReleasedWhenClosed = false
        win.collectionBehavior.insert(.fullScreenPrimary)
        win.backgroundColor = NSColor(calibratedRed:0.08,green:0.07,blue:0.17,alpha:1)
        let content = win.contentView!
        let view = WKWebView(frame:content.bounds,configuration:options)
        hall = view
        view.navigationDelegate = self;view.uiDelegate = self
        view.autoresizingMask = [.width,.height]
        view.underPageBackgroundColor = win.backgroundColor
        content.addSubview(view)
        view.load(URLRequest(url:LocalFiles.start))
        if diagnostics {
            win.orderBack(nil)
            #if DEBUG
            beginDiagnostics()
            #endif
        }else{
            menus()
            win.setFrameAutosaveName("Conference Window")
            win.makeKeyAndOrderFront(nil)
            win.makeFirstResponder(view)
            NSApp.activate(ignoringOtherApps:true)
        }
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool{ true }
    func applicationShouldHandleReopen(_ sender:NSApplication,hasVisibleWindows flag:Bool)->Bool{
        window.makeKeyAndOrderFront(nil);return true
    }
    private func menus() {
        let main=NSMenu()
        func sub(_ title:String)->NSMenu{
            let entry=NSMenuItem()
            let menu=NSMenu(title:title)
            main.addItem(entry);entry.submenu=menu
            return menu
        }
        let app = sub("NeurIPS Walk")
        app.addItem(withTitle:local("Hide NeurIPS Walk","NeurIPS Walk 가리기"),action:#selector(NSApplication.hide(_:)),keyEquivalent:"h")
        app.addItem(.separator())
        app.addItem(withTitle:local("Quit NeurIPS Walk","NeurIPS Walk 종료"),action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        let edit = sub(local("Edit","편집"))
        for (title,selector,key) in [(local("Undo","실행 취소"),"undo:","z"),(local("Cut","잘라내기"),"cut:","x"),(local("Copy","복사"),"copy:","c"),(local("Paste","붙여넣기"),"paste:","v"),(local("Select All","모두 선택"),"selectAll:","a")] {
            edit.addItem(withTitle:title,action:NSSelectorFromString(selector),keyEquivalent:key)
        }
        let menu=sub(local("View","보기"))
        menu.addItem(withTitle:local("Toggle Full Screen","전체 화면 전환"),action:#selector(NSWindow.toggleFullScreen(_:)),keyEquivalent:"f").keyEquivalentModifierMask=[.command,.control]
        menu.addItem(withTitle:local("Reload","새로고침"),action:#selector(refreshPage),keyEquivalent:"r").target=self
        let windows=sub(local("Window","창"))
        windows.addItem(withTitle:local("Minimize","최소화"),action:#selector(NSWindow.performMiniaturize(_:)),keyEquivalent:"m")
        windows.addItem(withTitle:local("Close","닫기"),action:#selector(closePage),keyEquivalent:"w").target=self
        NSApp.mainMenu=main
        NSApp.windowsMenu=windows
    }
    @objc func closePage(){
        if let o=overlay {o.closeOverlay()}else{window.close()}
    }
    @objc func refreshPage(){
        if let x=overlay {x.browser.reload()}else{hall.reload()}
    }
    func openVideo(_ id:Int){
        guard overlay == nil, let videoId=allowedVideos[id],
              let url=URL(string:"https://neurips.cc/virtual/2025/loc/san-diego/oral/\(id)#presentation-embed-\(videoId)") else {return}
        let content=window.contentView!
        let remote=Recording(url:url,embed:videoId,frame:content.bounds,korean:korean)
        overlay=remote
        remote.onClose = { [weak self] in
            guard let self = self else {return}
            self.overlay=nil
            self.hall.evaluateJavaScript("window.dispatchEvent(new Event('recordingclosed'))",completionHandler:nil)
            self.window.makeFirstResponder(self.hall)
        }
        content.addSubview(remote)
        window.makeFirstResponder(remote.browser)
    }
    private func permitted(_ url:URL) -> Bool {
        return url.scheme=="https" && url.user == nil && url.password == nil
    }
    func webView(_ view:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping (WKNavigationActionPolicy)->Void) {
        guard let u=action.request.url else {decisionHandler(.cancel);return}
        if action.targetFrame==nil {
            if permitted(u) {NSWorkspace.shared.open(u)}
            else if LocalFiles.allowed(u),["credits.html","credits.ko.html"].contains(u.lastPathComponent){
                NSWorkspace.shared.open(assets.root.appendingPathComponent(u.lastPathComponent))
            }
            decisionHandler(.cancel)
            return
        }
        if LocalFiles.allowed(u) {decisionHandler(.allow);return}
        if action.navigationType == .linkActivated && permitted(u){NSWorkspace.shared.open(u)}
        decisionHandler(.cancel)
    }
    func webView(_ view:WKWebView,createWebViewWith config:WKWebViewConfiguration,for action:WKNavigationAction,windowFeatures:WKWindowFeatures)->WKWebView? {
        guard let u=action.request.url else {return nil}
        if permitted(u) {NSWorkspace.shared.open(u)}
        else if LocalFiles.allowed(u), ["credits.html","credits.ko.html"].contains(u.lastPathComponent) {
            NSWorkspace.shared.open(assets.root.appendingPathComponent(u.lastPathComponent))
        }
        return nil
    }
    func webView(_ view: WKWebView,didFailProvisionalNavigation nav:WKNavigation!,withError error:Error) {
        if (error as NSError).code != NSURLErrorCancelled && !diagnostics {
            NSAlert(error:error).beginSheetModal(for:window)
        }
        #if DEBUG
        print("Navigation",error.localizedDescription)
        #endif
    }
    func webViewWebContentProcessDidTerminate(_ view:WKWebView){view.reload()}
    func userContentController(_ controller:WKUserContentController,didReceive msg:WKScriptMessage) {
        guard msg.webView === hall, msg.frameInfo.isMainFrame, LocalFiles.allowed(msg.frameInfo.request.url) else{return}
        switch msg.name {
        case "recording":
            if let id=msg.body as? Int {openVideo(id)}
        case "fullscreen": window.toggleFullScreen(nil)
        case "copyURL":
            if let str=msg.body as? String, str.hasPrefix("https://neurips.cc/virtual/2025/"), str.count<200 {
                NSPasteboard.general.clearContents()
                NSPasteboard.general.setString(str,forType:.string)
            }
        case "exportNotes":
            guard let text=msg.body as? String,text.utf8.count<40_000_000 else{return}
            let panel=NSSavePanel()
            panel.nameFieldStringValue="NeurIPS-2025-notes.md"
            panel.title=local("Save Notebook","연구 노트 저장")
            panel.allowedContentTypes=[UTType(filenameExtension:"md") ?? .plainText]
            panel.beginSheetModal(for:window){[weak panel] result in
                guard result == .OK,let url=panel?.url else {return}
                do {try text.write(to:url,atomically:true,encoding:.utf8)}
                catch {NSAlert(error:error).runModal()}
            }
        #if DEBUG
        case "testLog": print("WebKit",msg.body)
        #endif
        default: break
        }
    }
}
MainActor.assumeIsolated {
let app=NSApplication.shared
let conference=Conference()
app.delegate=conference
#if DEBUG
app.setActivationPolicy(conference.test.isEmpty ? .regular : .accessory)
#else
app.setActivationPolicy(.regular)
#endif
withExtendedLifetime(conference){app.run()}
}
