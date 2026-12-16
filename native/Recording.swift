import AppKit
import WebKit

/// Show the ordinary, public NeurIPS page as a top-level document. This is
/// intentionally distinct from the stage and the locally narrated guide.
@MainActor
final class Recording: NSView, WKNavigationDelegate, WKUIDelegate {
    let browser: WKWebView
    let source: URL
    let embedID: Int
    var onClose: (() -> Void)?
    let label = NSTextField(labelWithString:"Official recording  ·  neurips.cc")
    let korean: Bool
    let external = NSButton(title: "Open in Browser ↗", target: nil, action: nil)
    let pageButton = NSButton(title:"Full Page",target:nil,action:nil)
    private var focused = true
    let dismiss = NSButton(title:"Return to Venue",target:nil,action:nil)
    let panel = NSView()
    private var anchorScheduled = false

    init(url: URL, embed: Int, frame: NSRect, korean: Bool = false) {
        self.korean = korean
        self.source = url
        self.embedID = embed
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.preferences.isElementFullscreenEnabled = true
        self.browser = WKWebView(frame:.zero,configuration:config)
        super.init(frame: frame)
        if korean {
            label.stringValue = "공식 녹화  ·  neurips.cc"
            pageButton.title = "전체 페이지"
            external.title = "브라우저에서 열기 ↗"
            dismiss.title = "학회장으로 돌아가기"
        }
        self.autoresizingMask = [.width,.height]
        self.wantsLayer = true
        self.layer?.backgroundColor = NSColor(calibratedRed:0.025,green:0.03,blue:0.076,alpha:0.43).cgColor
        panel.wantsLayer = true
        panel.layer?.backgroundColor = NSColor(calibratedWhite:0.985,alpha:1).cgColor
        panel.layer?.cornerRadius = 13
        panel.layer?.masksToBounds = true
        panel.appearance = NSAppearance(named:.aqua)
        addSubview(panel)
        browser.navigationDelegate = self
        browser.uiDelegate = self
        browser.allowsMagnification = true
        browser.allowsBackForwardNavigationGestures = true
        label.textColor = NSColor.labelColor
        label.font = NSFont.systemFont(ofSize:14,weight:.semibold)
        pageButton.target=self;pageButton.action = #selector(toggleLayout)
        external.target = self; external.action = #selector(openExternal)
        dismiss.target = self; dismiss.action = #selector(closeOverlay)
        dismiss.keyEquivalent = "\u{1b}"
        for item in [browser,label,pageButton,external,dismiss] as [NSView] { panel.addSubview(item) }
        browser.load(URLRequest(url:url))
    }
    required init?(coder:NSCoder){ fatalError("Programmatic view only") }
    override func layout(){
        super.layout()
        let w=min(1510,bounds.width*(focused ? 0.84:0.96))
        let h=focused ? min(bounds.height*0.91, max(480,0.409*w+108)) : bounds.height*0.94
        panel.frame = NSRect(x:(bounds.width-w)/2,y:(bounds.height-h)*0.51,width:w,height:h)
        let s = panel.bounds
        browser.frame = NSRect(x:0,y:0,width:s.width,height:max(1,s.height-50))
        label.frame = NSRect(x:20,y:s.height-34,width:s.width-475,height:20)
        pageButton.frame = NSRect(x:s.width-431,y:s.height-41,width:102,height:32)
        external.frame = NSRect(x:s.width-327,y:s.height-41,width:151,height:32)
        dismiss.frame = NSRect(x:s.width-174,y:s.height-41,width:159,height:32)
    }
    @objc func toggleLayout(){
        focused.toggle()
        pageButton.title=korean ? (focused ? "전체 페이지" : "무대 보기") : (focused ? "Full Page" : "Stage View")
        needsLayout=true
        DispatchQueue.main.asyncAfter(deadline:.now()+0.25){[weak self] in self?.alignScreen()}
    }
    func alignScreen(){
        guard browser.url?.host == "neurips.cc" else {return}
        browser.evaluateJavaScript("document.getElementById('presentation-embed-\(embedID)')?.scrollIntoView({block:'center'})",completionHandler:nil)
    }
    @objc func openExternal(){ NSWorkspace.shared.open(source) }
    @objc func closeOverlay(){
        browser.stopLoading()
        browser.navigationDelegate = nil
        browser.uiDelegate = nil
        browser.loadHTMLString("",baseURL:nil)
        removeFromSuperview()
        onClose?()
    }
    func webView(_ view: WKWebView, didFinish navigation:WKNavigation!){
        guard view.url?.host == "neurips.cc", !anchorScheduled else {return}
        anchorScheduled = true
        // Keep the actual site's controls, help and surrounding page available.
        let action = "document.getElementById('presentation-embed-\(embedID)')?.scrollIntoView({block:'center'})"
        browser.evaluateJavaScript(action,completionHandler:nil)
        DispatchQueue.main.asyncAfter(deadline:.now()+0.88){[weak self] in
            self?.browser.evaluateJavaScript(action,completionHandler:nil)
        }
    }
    func webView(_ view: WKWebView, didFailProvisionalNavigation nav:WKNavigation!,withError e:Error){
        if (e as NSError).code != NSURLErrorCancelled {label.stringValue = korean ? "연결을 확인하거나 브라우저에서 열어 주세요." : "Check your connection or open in a browser."}
    }
    func webView(_ view: WKWebView, createWebViewWith configuration:WKWebViewConfiguration,
                 for action:WKNavigationAction,windowFeatures:WKWindowFeatures) -> WKWebView? {
        if action.navigationType == .linkActivated, let u = action.request.url, u.scheme == "https" {
            NSWorkspace.shared.open(u)
        }
        return nil
    }
    func webView(_ view:WKWebView, decidePolicyFor action:WKNavigationAction,decisionHandler: @escaping (WKNavigationActionPolicy)->Void) {
        guard let u=action.request.url else { decisionHandler(.cancel);return }
        if action.targetFrame?.isMainFrame == true, u.scheme == "https", u.host != "neurips.cc", u.host != "www.neurips.cc" {
            if action.navigationType == .linkActivated {NSWorkspace.shared.open(u)}
            decisionHandler(.cancel);return
        }
        if ["https","about","blob","data"].contains(u.scheme ?? "") {decisionHandler(.allow)}
        else {decisionHandler(.cancel)}
    }
}
