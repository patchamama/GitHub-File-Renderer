import SwiftUI
import UniformTypeIdentifiers
import WebKit

/// Shows the files of the folder www as the site app://local/.
@main struct GeneratedApp: App {
    var body: some Scene { WindowGroup { Web().ignoresSafeArea() } }
}

struct Web: UIViewRepresentable {
    func makeCoordinator() -> Files { Files() }
    func updateUIView(_ view: WKWebView, context: Context) {}
    func makeUIView(context: Context) -> WKWebView {
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(context.coordinator, forURLScheme: "app")
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        let view = WKWebView(frame: .zero, configuration: c)
        view.navigationDelegate = context.coordinator
        view.allowsBackForwardNavigationGestures = true
        view.load(URLRequest(url: URL(string: "app://local/index.html")!))
        return view
    }
}

final class Files: NSObject, WKURLSchemeHandler, WKNavigationDelegate {
    private let root = Bundle.main.resourceURL!.appendingPathComponent("www").standardizedFileURL

    func webView(_ view: WKWebView, start task: WKURLSchemeTask) {
        let url = task.request.url!
        var path = url.path
        if path.isEmpty || path.hasSuffix("/") { path += "/index.html" }
        let file = root.appendingPathComponent(path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            task.didReceive(HTTPURLResponse(url: url, statusCode: 404, httpVersion: nil, headerFields: nil)!)
            task.didFinish()
            return
        }
        let kinds = ["js": "text/javascript", "wasm": "application/wasm", "json": "application/json"]
        let kind = kinds[file.pathExtension] ?? UTType(filenameExtension: file.pathExtension)?.preferredMIMEType ?? "application/octet-stream"
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": kind, "Content-Length": String(data.count)])!)
        task.didReceive(data)
        task.didFinish()
    }
    func webView(_ view: WKWebView, stop task: WKURLSchemeTask) {}
    func webView(_ view: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        guard let url = action.request.url, let s = url.scheme, s.hasPrefix("http") else { return .allow }
        _ = await UIApplication.shared.open(url)
        return .cancel
    }
}
