import Foundation
import WebKit

/// Local application assets only. Recording pages run in their own, separate
/// web view, without this scheme handler or the native JavaScript bridge.
@MainActor
final class LocalFiles: NSObject, WKURLSchemeHandler {
    static let scheme = "sdwalk"
    static let start = URL(string: "sdwalk://venue/index.html")!
    let root: URL
    static let types = ["html":"text/html; charset=utf-8", "js":"text/javascript; charset=utf-8",
        "css":"text/css; charset=utf-8", "json":"application/json; charset=utf-8",
        "webp":"image/webp", "png":"image/png", "jpg":"image/jpeg", "svg":"image/svg+xml",
        "woff2":"font/woff2", "mp3":"audio/mpeg", "glb":"model/gltf-binary",
        "txt":"text/plain; charset=utf-8", "bin":"application/octet-stream","hdr":"application/octet-stream"]

    init(_ root: URL) {
        self.root = root.resolvingSymlinksInPath().standardizedFileURL
        super.init()
    }
    static func allowed(_ url: URL?) -> Bool {
        return url?.scheme == scheme && url?.host == "venue" && url?.user == nil && url?.port == nil
    }
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        let request = task.request
        guard let url = request.url, Self.allowed(url), ["GET","HEAD"].contains(request.httpMethod ?? "GET") else {
            task.didFailWithError(URLError(.unsupportedURL))
            return
        }
        let path = url.path == "/" ? "index.html" : url.path
        let file = root.appendingPathComponent(path).standardizedFileURL.resolvingSymlinksInPath()
        guard file.path.hasPrefix(root.path + "/"),
              let mime = Self.types[file.pathExtension],
              let data = try? Data(contentsOf: file, options:.mappedIfSafe) else {
            #if DEBUG
            print("Asset missing", path)
            #endif
            task.didFailWithError(URLError(.fileDoesNotExist))
            return
        }
        var headers = ["Content-Type": mime, "Access-Control-Allow-Origin":"*",
                       "Accept-Ranges":"bytes", "Cache-Control":"no-cache"]
        var code = 200
        var range = 0..<data.count
        if let bytes = request.value(forHTTPHeaderField: "Range"), bytes.hasPrefix("bytes=") {
            let split = bytes.dropFirst(6).split(separator:"-",omittingEmptySubsequences:false)
            if split.count == 2 {
                let first = Int(split[0]) ?? max(0,data.count - (Int(split[1]) ?? 0))
                let last = split[0].isEmpty ? data.count - 1 : min(Int(split[1]) ?? data.count - 1, data.count - 1)
                if first >= 0 && last >= first && first < data.count {
                    code = 206
                    range = first..<(last+1)
                    headers["Content-Range"] = "bytes \(first)-\(last)/\(data.count)"
                } else {
                    code = 416
                    range = 0..<0
                    headers["Content-Range"] = "bytes */\(data.count)"
                }
            }
        }
        headers["Content-Length"] = String(range.count)
        guard let res = HTTPURLResponse(url:url, statusCode:code, httpVersion:"HTTP/1.1", headerFields:headers) else {
            task.didFailWithError(URLError(.badServerResponse))
            return
        }
        task.didReceive(res)
        if request.httpMethod != "HEAD", !range.isEmpty {
            task.didReceive(data[range])
        }
        task.didFinish()
    }
    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}
