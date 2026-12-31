// Package server shows an app on this computer only: it answers at 127.0.0.1 to the window it opened itself.
package server

import (
	"archive/zip"
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/json"
	"errors"
	"fmt"
	"github-file-renderer/internal/place"
	"hash/fnv"
	"io"
	"io/fs"
	"log"
	"mime"
	"net"
	"net/http"
	"net/url"
	"os"
	"path"
	"path/filepath"
	"regexp"
	"strings"
	"sync"
	"sync/atomic"
	"time"

	"github-file-renderer/internal/config"
	"github-file-renderer/internal/github"
)

// Server is a running app.
type Server struct {
	App    config.App
	Files  *zip.Reader // content that travels inside, or nil
	Web    fs.FS       // the viewer
	Client *github.Client
	Extra  http.Handler // routes of the generator under /__app/api/
	First  string       // page of the viewer opened at the start; empty: what the app is for
	Now    func() time.Time

	Named  string // the name to use for a website
	Resume string // the key of the version before, whose window is open
	Hub    *Hub   // the collection this app is part of, or that this window shows; nil: an app by itself
	Lang   string // of this computer: what is kept for use without a network

	mu  sync.RWMutex // of App, Client, Files and now
	now opened

	key  string
	host string
	last atomic.Int64
}

func init() { // Windows takes these from the registry, where other programs change them
	for ext, kind := range map[string]string{".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".html": "text/html; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".webp": "image/webp", ".ogg": "audio/ogg", ".mp3": "audio/mpeg", ".aac": "audio/aac", ".mp4": "video/mp4", ".webm": "video/webm", ".pdf": "application/pdf", ".epub": "application/epub+zip", ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".webmanifest": "application/manifest+json", ".md": "text/markdown; charset=utf-8"} {
		mime.AddExtensionType(ext, kind)
	}
}

// Kind is the type a browser is told for a file.
func Kind(name string, b []byte) string {
	if k := mime.TypeByExtension(strings.ToLower(path.Ext(name))); k != "" {
		return k
	}
	return http.DetectContentType(b)
}

// Folder keeps what an app needs between two visits.
func Folder(id string) string {
	base, err := place.Cache()
	if err != nil {
		base = os.TempDir()
	}
	return filepath.Join(base, "github-browser-app", id)
}

// Expired looks at the clock of the computer, and at the latest date the app has seen, so that setting it back does not help.
func (s *Server) Expired() bool {
	now := s.Now()
	if t, err := os.ReadFile(filepath.Join(Folder(s.App.ID), "seen")); err == nil {
		if seen, err := time.Parse(time.RFC3339, string(t)); err == nil && seen.After(now) {
			now = seen
		}
	}
	return s.App.Expired(now)
}

func (s *Server) saw(t time.Time) {
	f := filepath.Join(Folder(s.App.ID), "seen")
	if old, err := os.ReadFile(f); err == nil {
		if seen, err := time.Parse(time.RFC3339, string(old)); err == nil && !t.After(seen.Add(time.Hour)) {
			return
		}
	}
	os.MkdirAll(filepath.Dir(f), 0o700)
	os.WriteFile(f, []byte(t.Format(time.RFC3339)), 0o600)
}

// Start listens and returns the address to open. The port depends on the app: what a game keeps in the browser belongs to an
// address, and with another port every start would begin from nothing.
func (s *Server) Start() (string, error) {
	if s.Now == nil {
		s.Now = time.Now
	}
	if s.Client == nil {
		s.Client = &github.Client{Token: s.App.Token}
		if s.App.Repo != "" {
			s.Client.Cache = filepath.Join(Folder(s.App.ID), "files")
		}
	}
	s.Client.Clock = s.saw
	h := fnv.New32a()
	h.Write([]byte(s.App.ID))
	port := 20000 + int(h.Sum32()%20000)
	var l net.Listener
	var err error
	for n := 0; s.Resume != "" && n < 40; n++ { // the version before is letting go of the port
		if c, err := net.DialTimeout("tcp", fmt.Sprintf("127.0.0.1:%d", port), 200*time.Millisecond); err != nil {
			break
		} else {
			c.Close()
		}
		time.Sleep(250 * time.Millisecond)
	}
	for i := range 20 {
		if l, err = net.Listen("tcp", fmt.Sprintf("127.0.0.1:%d", port+i)); err == nil {
			break
		}
		if i == 0 {
			if there := s.running(port); there != "" {
				return there, ErrRunning
			}
		}
	}
	if err != nil {
		return "", err
	}
	s.host = l.Addr().String()
	if s.key = s.Resume; s.key == "" {
		s.key = rand.Text()
	}
	s.last.Store(time.Now().Unix())
	os.MkdirAll(Folder(s.App.ID), 0o700)
	os.WriteFile(filepath.Join(Folder(s.App.ID), "open"), []byte(s.key), 0o600)
	s.saw(s.Now())
	go func() { log.Println((&http.Server{Handler: s, ReadHeaderTimeout: 10 * time.Second}).Serve(l)) }()
	return "http://" + s.host + "/__app/open?k=" + s.key, nil
}

// ErrRunning: the app was open already; the address leads to it.
var ErrRunning = errors.New("already open")

func (s *Server) running(port int) string {
	key, err := os.ReadFile(filepath.Join(Folder(s.App.ID), "open"))
	if err != nil {
		return ""
	}
	at := fmt.Sprintf("http://127.0.0.1:%d/__app/", port)
	res, err := (&http.Client{Timeout: 2 * time.Second, CheckRedirect: func(*http.Request, []*http.Request) error { return http.ErrUseLastResponse }}).Get(at + "open?k=" + string(key))
	if err != nil {
		return ""
	}
	res.Body.Close()
	if res.StatusCode != http.StatusSeeOther {
		return ""
	}
	return at + "open?k=" + string(key)
}

// Idle is the time since the last request.
func (s *Server) Idle() time.Duration { return time.Since(time.Unix(s.last.Load(), 0)) }

func (s *Server) home() string {
	if s.First != "" {
		return "/__app/web/" + s.First
	}
	if s.collection() {
		return "/__app/web/connect.html"
	}
	if t := s.now.to.Site; t != "" && s.now.frame {
		return "/__app/web/frame.html"
	} else if t != "" {
		return t // it does not let itself be shown inside another page
	}
	if s.Hub != nil && (isText(s.App.Entry) || isCode(s.App.Entry)) {
		return "/__app/web/view.html?file=" + url.QueryEscape(s.App.Entry)
	}
	if s.App.Entry != "" && isPage(s.App.Entry) && !s.App.Browse {
		return "/" + (&url.URL{Path: s.App.Entry}).EscapedPath()
	}
	return "/__app/web/index.html"
}

func isPage(p string) bool {
	e := strings.ToLower(path.Ext(p))
	return e == ".html" || e == ".htm"
}

func isText(p string) bool {
	e := strings.ToLower(path.Ext(p))
	return e == ".md" || e == ".markdown"
}

// isCode says whether the reader shows a file: code with the colors of its language, and books, Word and PDF. The same as Core.reads in the web app.
func isCode(p string) bool { return code.MatchString(p) }

var code = regexp.MustCompile(`(?i)\.(txt|log|css|scss|less|js|mjs|cjs|jsx|ts|tsx|json|jsonc|geojson|webmanifest|xml|xsd|xsl|py|java|kt|kts|go|rs|rb|php|pl|r|lua|swift|c|h|cc|cpp|hpp|cs|vb|m|sql|sh|bash|zsh|ps1|bat|cmd|yml|yaml|toml|ini|cfg|conf|properties|diff|patch|graphql|csv|tsv|tex|gradle|vue|ino|epub|mobi|azw|azw3|prc|fb2|fbz|fb2\.zip|cbz|htmlz|docx|pdf)$|(^|/)(Makefile|Dockerfile|LICENSE|\.gitignore|\.editorconfig)$`)

func (s *Server) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	s.last.Store(time.Now().Unix())
	// Only this window: another page of the browser can reach 127.0.0.1 too, under any name.
	if r.Host != s.host {
		http.Error(w, "wrong address", http.StatusForbidden)
		return
	}
	p := r.URL.Path
	if p == "/__app/open" {
		if subtle.ConstantTimeCompare([]byte(r.URL.Query().Get("k")), []byte(s.key)) != 1 {
			http.Error(w, "open the program again", http.StatusForbidden)
			return
		}
		s.mu.RLock()
		defer s.mu.RUnlock()
		http.SetCookie(w, &http.Cookie{Name: "app-" + s.App.ID, Value: s.key, Path: "/", HttpOnly: true, SameSite: http.SameSiteStrictMode})
		to := s.home()
		if q := r.URL.Query().Get("to"); strings.HasPrefix(q, "/__app/web/connect.html") {
			to = q
		}
		http.Redirect(w, r, to, http.StatusSeeOther)
		return
	}
	c, err := r.Cookie("app-" + s.App.ID)
	if err != nil || subtle.ConstantTimeCompare([]byte(c.Value), []byte(s.key)) != 1 {
		http.Error(w, "open the program again", http.StatusForbidden)
		return
	}
	// Ports share their cookies, so a page of another local server could ask with ours: the browser says where it comes from.
	// Going from the collection to one of its apps is a page being opened, not a page asking.
	opens := r.Method == "GET" && r.Header.Get("Sec-Fetch-Mode") == "navigate" && r.Header.Get("Sec-Fetch-Dest") == "document" && r.Header.Get("Sec-Fetch-Site") == "same-site"
	if from := r.Header.Get("Sec-Fetch-Site"); from != "" && from != "same-origin" && from != "none" && !opens {
		http.Error(w, "not from another page", http.StatusForbidden)
		return
	}
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.Header().Set("Referrer-Policy", "no-referrer")
	if s.Expired() {
		w.WriteHeader(http.StatusGone)
		fmt.Fprint(w, "This app has expired. / Esta aplicación ha caducado. / Diese App ist abgelaufen.")
		return
	}
	if strings.HasPrefix(p, "/__app/connect/") {
		if !s.collection() {
			http.NotFound(w, r)
			return
		}
		s.Hub.ServeHTTP(w, r)
		return
	}
	s.mu.RLock()
	defer s.mu.RUnlock()
	if b := s.now.manifest.Backend; b != nil && b.Answers(p) {
		if s.now.program == nil {
			http.Error(w, "the program of this app is not running", http.StatusServiceUnavailable)
			return
		}
		s.now.program.ServeHTTP(w, r)
		return
	}
	switch {
	case strings.HasPrefix(p, "/__app/files/"):
		if r.Method != "GET" && r.Header.Get("X-App") != "1" {
			http.Error(w, "not from the app", http.StatusForbidden)
			return
		}
		s.store(w, r)
	case strings.HasSuffix(p, "/__app/settings"): // a page finds it from its own folder, wherever it is
		if s.Hub == nil || s.collection() {
			http.NotFound(w, r)
			return
		}
		_, all := r.URL.Query()["all"]
		http.Redirect(w, r, s.Hub.settings(s, all), http.StatusSeeOther)
	case (p == "/favicon.ico" || p == "/__app/icon") && s.now.manifest.Icon != "":
		s.file(w, r, s.App.Repo, s.App.Ref, path.Join(s.now.dir, s.now.manifest.Icon), false)
	case strings.HasPrefix(p, "/__app/web/"):
		http.StripPrefix("/__app/web/", http.FileServerFS(s.Web)).ServeHTTP(w, r)
	case p == "/__app/api/look" && s.Hub != nil: // an app has another address, so its pages do not see what the cards remember
		reply(w, struct {
			Prefs
			Apps  int    `json:"apps"`
			One   bool   `json:"single"`
			Site  string `json:"site"`
			Lends bool   `json:"lends"`
			Title string `json:"title"`
		}{s.Hub.Settings(), len(s.Hub.Cards()), s.Hub.Single != "" || s.Hub.Preset.Repo != "", s.now.to.Site, s.now.to.Lends != "", s.App.Title}, nil)
	case p == "/__app/api/library" && s.Hub != nil && s.now.to.Lends != "":
		s.lend(w, r, s.now.to)
	case p == "/__app/api/app":
		a := s.App
		public := map[string]any{"title": a.Title, "entry": a.Entry, "browse": a.Browse, "lang": a.Lang, "expires": a.Expires, "generator": s.Extra != nil}
		if a.Browse { // otherwise the repository stays unnamed
			public["repo"], public["ref"] = a.Repo, a.Ref
		}
		reply(w, public, nil)
	case p == "/__app/api/tree":
		repo, ref, err := s.which(r)
		if err != nil {
			reply(w, nil, err)
			return
		}
		list, short, err := s.tree(r.Context(), repo, ref)
		reply(w, map[string]any{"entries": list, "short": short}, err)
	case p == "/__app/api/raw":
		repo, ref, err := s.which(r)
		if err != nil {
			reply(w, nil, err)
			return
		}
		s.file(w, r, repo, ref, r.URL.Query().Get("path"), true)
	case strings.HasPrefix(p, "/__app/api/") && s.Extra != nil:
		if r.Method != "GET" && r.Header.Get("X-App") != "1" {
			http.Error(w, "not from the app", http.StatusForbidden)
			return
		}
		s.Extra.ServeHTTP(w, r)
	case strings.HasPrefix(p, "/__app/") || s.Hub == nil && (s.App.Browse || !isPage(s.App.Entry)):
		if p == "/" {
			http.Redirect(w, r, s.home(), http.StatusSeeOther)
			return
		}
		http.NotFound(w, r)
	default: // an app that is a page: its repository is the site
		if p == "/" {
			http.Redirect(w, r, s.home(), http.StatusSeeOther)
			return
		}
		if s.Hub != nil && !r.URL.Query().Has("raw") && (isText(p) || isCode(p)) && r.Header.Get("Sec-Fetch-Dest") == "document" { // a link to a Markdown page, also from HTML
			http.Redirect(w, r, "/__app/web/view.html?file="+url.QueryEscape(strings.TrimPrefix(p, "/")), http.StatusSeeOther)
			return
		}
		s.file(w, r, s.App.Repo, s.App.Ref, strings.TrimPrefix(p, "/"), false)
	}
}

func reply(w http.ResponseWriter, v any, err error) {
	w.Header().Set("Content-Type", "application/json")
	if err != nil {
		code := http.StatusBadGateway
		var g *github.Error
		if errors.As(err, &g) {
			code = g.Code
		} else if errors.Is(err, errNotAllowed) {
			code = http.StatusForbidden
		}
		w.WriteHeader(code)
		v = map[string]string{"error": err.Error()}
	}
	json.NewEncoder(w).Encode(v)
}

// Reply is reply for the routes of the generator.
func Reply(w http.ResponseWriter, v any, err error) { reply(w, v, err) }

var errNotAllowed = errors.New("this app only opens its own content")

// which says what repository a request may read: an app that does not browse reads its own and nothing else.
func (s *Server) which(r *http.Request) (string, string, error) {
	q := r.URL.Query()
	repo, ref := q.Get("repo"), q.Get("ref")
	if repo == "" {
		return s.App.Repo, s.App.Ref, nil
	}
	if !s.App.Browse && s.Extra == nil {
		return "", "", errNotAllowed
	}
	if err := (config.App{ID: "x", Title: "x", Repo: repo, Entry: "x"}).Check(); err != nil {
		return "", "", err
	}
	if ref == "" {
		d, err := s.clientFor(repo).Repo(r.Context(), repo)
		if err != nil {
			return "", "", err
		}
		ref = d.Branch
	}
	return repo, ref, nil
}

// clientFor gives the token of the app to its own repository only; the others are read as anybody can.
func (s *Server) clientFor(repo string) *github.Client {
	if s.Extra != nil || strings.EqualFold(repo, s.App.Repo) {
		return s.Client
	}
	return &github.Client{Clock: s.saw}
}

func (s *Server) tree(ctx context.Context, repo, ref string) ([]github.Entry, bool, error) {
	if s.Files == nil || repo != s.App.Repo {
		return s.clientFor(repo).Tree(ctx, repo, ref)
	}
	list, seen := []github.Entry{}, map[string]bool{}
	for _, f := range s.Files.File {
		name, ok := strings.CutPrefix(f.Name, "files/")
		if !ok {
			continue
		}
		for d := path.Dir(name); d != "." && !seen[d]; d = path.Dir(d) {
			seen[d] = true
			list = append(list, github.Entry{Path: d, Dir: true})
		}
		list = append(list, github.Entry{Path: name, Size: int64(f.UncompressedSize64)})
	}
	return list, false, nil
}

func (s *Server) read(ctx context.Context, repo, ref, name string) ([]byte, error) {
	if p := s.now.packs; p != nil && repo == s.App.Repo {
		if inner, ok := strings.CutPrefix(name, strings.TrimSuffix(s.now.dir+"/", "/")); ok {
			if b, had, err := p.Read(ctx, strings.TrimPrefix(inner, "/")); had {
				return b, err
			}
		}
	}
	if s.Files == nil || repo != s.App.Repo {
		return s.clientFor(repo).File(ctx, repo, ref, name)
	}
	f, err := s.Files.Open("files/" + name)
	if err != nil {
		return nil, &github.Error{Code: 404, Text: "Not Found"}
	}
	defer f.Close()
	return io.ReadAll(f)
}

var head = regexp.MustCompile(`(?i)<head(\s[^>]*)?>|<html(\s[^>]*)?>|<!doctype[^>]*>`)

// wear puts the scripts of the app in a page: pad.js before any other, because it notes what the page listens to, and keys.js at the end.
func wear(b []byte) []byte {
	at := 0
	for _, m := range head.FindAllIndex(b[:min(len(b), 1<<16)], 3) {
		at = m[1]
		if strings.HasPrefix(strings.ToLower(string(b[m[0]:m[1]])), "<head") {
			break
		}
	}
	out := append(append([]byte{}, b[:at]...), `<script src="/__app/web/pad.js"></script>`...)
	return append(append(out, b[at:]...), "\n<script src=\"/__app/web/keys.js\"></script>"...)
}

func (s *Server) file(w http.ResponseWriter, r *http.Request, repo, ref, name string, inert bool) {
	if strings.HasSuffix(name, "/") {
		name += "index.html"
	}
	if name = path.Clean(name); !fs.ValidPath(name) || name == "." {
		reply(w, nil, &github.Error{Code: 404, Text: "Not Found"})
		return
	}
	b, err := s.read(r.Context(), repo, ref, name)
	if err != nil {
		reply(w, nil, err)
		return
	}
	kind := Kind(name, b)
	if inert { // the viewer builds the page itself, apart from this address
		w.Header().Set("Content-Security-Policy", "sandbox")
	}
	if !inert && s.Hub != nil && !s.collection() && strings.HasPrefix(kind, "text/html") { // Ctrl+N and ten touches at the top: all the apps
		b = wear(b)
	}
	w.Header().Set("Content-Type", kind)
	http.ServeContent(w, r, "", time.Time{}, strings.NewReader(string(b))) // answers parts of a video too
}
