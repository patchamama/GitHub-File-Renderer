import SwiftUI
import WebKit

/// The web app in a window of its own. Its service worker keeps the page and the apps, so after the first time no network is needed.
@main struct AppsApp: App {
    var body: some Scene {
        WindowGroup { Web().ignoresSafeArea(.container, edges: .bottom).background(Color(red: 0.08, green: 0.09, blue: 0.11)) }
    }
}

struct Web: UIViewRepresentable {
    static let home = URL(string: "https://patchamama.github.io/GitHub-File-Renderer/app/")!

    func makeCoordinator() -> Guide { Guide() }
    func updateUIView(_ view: WKWebView, context: Context) {}
    func makeUIView(context: Context) -> WKWebView {
        let c = WKWebViewConfiguration()
        c.limitsNavigationsToAppBoundDomains = true
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        let view = WKWebView(frame: .zero, configuration: c)
        view.navigationDelegate = context.coordinator
        view.uiDelegate = context.coordinator
        view.allowsBackForwardNavigationGestures = true
        view.load(URLRequest(url: Web.home))
        return view
    }
}

final class Guide: NSObject, WKNavigationDelegate, WKUIDelegate {
    func webView(_ view: WKWebView, decidePolicyFor action: WKNavigationAction) async -> WKNavigationActionPolicy {
        // Another browser that was chosen in the settings
        if let url = action.request.url, ["bluefy", "googlechromes", "firefox", "microsoft-edge-https", "brave", "x-safari-https"].contains(url.scheme ?? ""), action.sourceFrame.request.url?.path.contains("/app/app/") != true { _ = await UIApplication.shared.open(url); return .cancel }
        guard let url = action.request.url, let s = url.scheme, s.hasPrefix("http"), !url.absoluteString.hasPrefix(Web.home.absoluteString) else { return .allow }
        if action.targetFrame?.isMainFrame == false { return .allow }
        _ = await UIApplication.shared.open(url)
        return .cancel
    }
    func webView(_ view: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        guard (error as NSError).domain == NSURLErrorDomain, (error as NSError).code != NSURLErrorCancelled else { return }
        view.loadHTMLString("<meta name=viewport content='width=device-width'><body style='font:20px -apple-system;padding:15vh 8vw;background:#14171c;color:#fff'>The first time it needs the internet. Connect and open it again.", baseURL: nil)
    }
    func webView(_ view: WKWebView, requestDeviceOrientationAndMotionPermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, decisionHandler: @escaping (WKPermissionDecision) -> Void) { decisionHandler(.prompt) }
    func webView(_ view: WKWebView, requestMediaCapturePermissionFor origin: WKSecurityOrigin, initiatedByFrame frame: WKFrameInfo, type: WKMediaCaptureType, decisionHandler: @escaping (WKPermissionDecision) -> Void) {
        decisionHandler(origin.host == Web.home.host && frame.request.url?.path.contains("/app/app/") != true ? .grant : .prompt)
    }
}
