package server

import (
	"encoding/json"
	"io"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"net/url"
	"os/exec"
	"strings"
	"testing"
	"testing/fstest"
	"time"

	"github-file-renderer/internal/config"
	"github-file-renderer/internal/connect"
	"github-file-renderer/internal/github"
)

// hub is a GitHub with one private repository.
func hub(t *testing.T, files map[string]string, commit *string) {
	s := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "Bearer good" {
			http.Error(w, `{"message":"Not Found"}`, 404)
			return
		}
		p := strings.TrimPrefix(r.URL.Path, "/repos/me/play")
		switch {
		case p == "":
			w.Write([]byte(`{"full_name":"me/play","private":true,"default_branch":"main"}`))
		case p == "/user":
			w.Write([]byte(files["user"]))
		case p == "/user/repos":
			w.Write([]byte(files["repos"]))
		case p == "/search/repositories":
			w.Write([]byte(files["found"]))
		case strings.HasPrefix(p, "/git/trees/") && files["tree"] != "":
			w.Write([]byte(files["tree"]))
		case p == "/pages":
			w.Write([]byte(files["pages"]))
		case strings.HasPrefix(p, "/commits/"):
			w.Write([]byte(*commit))
		case strings.HasPrefix(p, "/git/trees/"):
			var out struct {
				Tree []map[string]any `json:"tree"`
			}
			for n := range files {
				out.Tree = append(out.Tree, map[string]any{"path": n, "type": "blob"})
			}
			json.NewEncoder(w).Encode(out)
		case strings.HasPrefix(p, "/contents/"):
			b, ok := files[strings.TrimPrefix(p, "/contents/")]
			if !ok {
				http.Error(w, `{"message":"Not Found"}`, 404)
				return
			}
			w.Header().Set("ETag", `"`+b+`"`)
			if r.Header.Get("If-None-Match") == `"`+b+`"` {
				w.WriteHeader(304)
				return
			}
			w.Write([]byte(b))
		default:
			t.Error("asked for", r.URL)
		}
	}))
	old, fresh := github.API, github.Fresh
	github.API, github.Fresh = s.URL, 0
	t.Cleanup(func() { s.Close(); github.API, github.Fresh = old, fresh })
}

func start(t *testing.T, preset connect.To) (*Server, *http.Client, string) {
	t.Setenv("HOME", t.TempDir()) // macOS keeps both folders there
	t.Setenv("XDG_CACHE_HOME", t.TempDir())
	t.Setenv("XDG_CONFIG_HOME", t.TempDir())
	t.Setenv("LOCALAPPDATA", t.TempDir()) // and Windows here
	t.Setenv("APPDATA", t.TempDir())
	s := &Server{App: config.App{ID: "app", Title: "App", Browse: true}, Web: fstest.MapFS{"connect.html": {Data: []byte("ask")}, "index.html": {Data: []byte("viewer")}}, Now: time.Now}
	s.Hub = &Hub{Window: s, Preset: preset}
	at, err := s.Start()
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(s.Hub.Close)
	jar, _ := cookiejar.New(nil)
	return s, &http.Client{Jar: jar}, at
}

func post(t *testing.T, c *http.Client, address, body string) (int, string) {
	r, _ := http.NewRequest("POST", address, strings.NewReader(body))
	r.Header.Set("X-App", "1")
	res, err := c.Do(r)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	b, _ := io.ReadAll(res.Body)
	return res.StatusCode, string(b)
}

// enter adds an app and opens its window: its id and its address.
func enter(t *testing.T, c *http.Client, base, body string) (id, own string) {
	code, text := post(t, c, base+"/__app/connect/open", body)
	var d struct{ ID, Home string }
	if json.Unmarshal([]byte(text), &d); code != 200 || d.ID == "" {
		t.Fatal("did not open:", code, text)
	}
	id = d.ID
	_, text, _ = ask(t, c, base+"/__app/connect/state?app="+id)
	if json.Unmarshal([]byte(text), &d); d.Home == "" {
		t.Fatal(text)
	}
	ask(t, c, d.Home)
	u, _ := url.Parse(d.Home)
	return id, "http://" + u.Host
}

func TestTheKeyIsAskedForOnceAndThenItIsTheApp(t *testing.T) {
	commit := "1"
	files := map[string]string{"app.json": `{"title":"Chess","entry":"play/index.html","icon":"i.png"}`, "play/index.html": "one", "i.png": "icon"}
	hub(t, files, &commit)
	s, c, at := start(t, connect.To{})
	base := "http://" + s.host
	if _, text, _ := ask(t, c, at); text != "ask" {
		t.Fatal("did not ask:", text)
	}
	if code, _ := post(t, c, base+"/__app/connect/open", `{"address":"https://github.com/me/play","token":"bad"}`); code != 404 {
		t.Error("a bad key:", code)
	}
	id, own := enter(t, c, base, `{"address":"https://github.com/me/play","token":"good"}`)
	if _, text, _ := ask(t, c, own+"/"); !strings.Contains(text, "one") {
		t.Error("shows", text)
	}
	if _, text, _ := ask(t, c, own+"/favicon.ico"); text != "icon" {
		t.Error("icon", text)
	}
	if _, text, _ := ask(t, c, own+"/__app/api/app"); strings.Contains(text, "me/play") || !strings.Contains(text, "Chess") {
		t.Error("the page learns", text)
	}
	if code, _, _ := ask(t, c, own+"/__app/connect/code?app="+id); code != 404 {
		t.Error("an app can ask for the key:", code)
	}
	files["play/index.html"] = "two"
	if _, text, _ := ask(t, c, own+"/play/index.html"); !strings.Contains(text, "one") {
		t.Error("asked although the branch did not move:", text)
	}
	commit = "2"
	if _, text, _ := ask(t, c, own+"/play/index.html"); !strings.Contains(text, "two") {
		t.Error("kept an old version:", text)
	}
	if _, text, _ := ask(t, c, base+"/__app/connect/apps"); !strings.Contains(text, `"title":"Chess"`) || !strings.Contains(text, "icon?app="+id) {
		t.Error("cards", text)
	}
	_, text, _ := ask(t, c, base+"/__app/connect/code?app="+id)
	var d struct{ Code string }
	json.Unmarshal([]byte(text), &d)
	if to, err := connect.Decode(d.Code); err != nil || to.Token != "good" || to.Ref != "main" {
		t.Error("code", text, err)
	}
	if s.Hub.First("cards") != "cards" {
		t.Error("the cards are not the beginning")
	}
	if s.Hub.Preset.Repo = "me/play"; s.Hub.First("cards") == "cards" {
		t.Error("a program of one app does not begin with it")
	}
	s.Hub.Preset.Repo = ""
	if code, _ := post(t, c, base+"/__app/connect/forget?app="+id, `{}`); code != 200 {
		t.Error("forget", code)
	}
	if _, text, _ := ask(t, c, base+"/__app/connect/apps"); !strings.Contains(text, `"apps":[]`) {
		t.Error("after forgetting:", text)
	}
}

func TestSeveralAppsDoNotSeeEachOther(t *testing.T) {
	commit := "1"
	hub(t, map[string]string{"index.html": "whole", "site/index.html": "published", "pages": `{"build_type":"legacy","source":{"branch":"main","path":"/site"}}`}, &commit)
	s, c, at := start(t, connect.To{})
	ask(t, c, at)
	base := "http://" + s.host
	a, one := enter(t, c, base, `{"address":"me/play","token":"good"}`)
	b, two := enter(t, c, base, `{"address":"me/play","token":"good","deploy":true}`)
	if a == b || one == two {
		t.Fatal("the same app twice:", a, b, one, two)
	}
	if _, text, _ := ask(t, c, one+"/"); !strings.Contains(text, "whole") {
		t.Error(text)
	}
	if _, text, _ := ask(t, c, two+"/"); !strings.Contains(text, "published") {
		t.Error(text)
	}
	if again, _ := enter(t, c, base, `{"address":"https://github.com/me/play/tree/main","token":"good"}`); again != a {
		t.Error("the same address is another app:", again, a)
	}
	if n := len(s.Hub.Cards()); n != 2 {
		t.Error("cards:", n)
	}
}

func TestAPresetAppAsksOnlyForItsKey(t *testing.T) {
	commit := "1"
	hub(t, map[string]string{"index.html": "page"}, &commit)
	s, c, at := start(t, connect.To{Repo: "me/play", Ref: "main"})
	ask(t, c, at)
	base := "http://" + s.host
	_, own := enter(t, c, base, `{"code":"good","address":"other/place"}`)
	if _, text, _ := ask(t, c, own+"/"); !strings.Contains(text, "page") {
		t.Error(text)
	}
}

func TestFilesStayInTheirFolderAndNeedPermission(t *testing.T) {
	commit := "1"
	files := map[string]string{"index.html": "page", "app.json": `{}`}
	hub(t, files, &commit)
	s, c, at := start(t, connect.To{})
	ask(t, c, at)
	base := "http://" + s.host
	_, own := enter(t, c, base, `{"address":"me/play","token":"good"}`)
	put := func(name string) int {
		r, _ := http.NewRequest("PUT", own+"/__app/files/"+name, strings.NewReader("x"))
		r.Header.Set("X-App", "1")
		res, err := c.Do(r)
		if err != nil {
			t.Fatal(err)
		}
		res.Body.Close()
		return res.StatusCode
	}
	if put("a.txt") != 403 {
		t.Error("wrote without app.json asking for it")
	}
	files["app.json"], commit = `{"files":true}`, "2"
	enter(t, c, base, `{"address":"me/play","token":"good"}`)
	if code := put("notes/a.txt"); code != 200 {
		t.Error("did not write:", code)
	}
	if _, text, _ := ask(t, c, own+"/__app/files/notes/a.txt"); text != "x" {
		t.Error(text)
	}
	if code := put("..%2F..%2Fout.txt"); code == 200 {
		t.Error("left its folder")
	}
}

func TestTheBackendRunsAfterItIsAllowed(t *testing.T) {
	if exec.Command("python3", "-c", "import venv, ensurepip").Run() != nil {
		t.Skip("no Python with venv here")
	}
	commit := "1"
	hub(t, map[string]string{"index.html": "page", "app.json": `{"backend":{"folder":"server","run":"main.py","paths":["/api/"]}}`,
		"server/main.py": `
import http.server, os
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        ok = self.headers.get("X-App-Key") == os.environ["APP_KEY"] and not self.headers.get("Cookie")
        self.send_response(200 if ok else 403); self.end_headers(); self.wfile.write(b"python " + self.path.encode())
http.server.HTTPServer(("127.0.0.1", int(os.environ["PORT"])), H).serve_forever()
`}, &commit)
	s, c, at := start(t, connect.To{})
	ask(t, c, at)
	base := "http://" + s.host
	id, own := enter(t, c, base, `{"address":"me/play","token":"good"}`)
	if code, _, _ := ask(t, c, own+"/api/x"); code != 503 {
		t.Error("ran without permission:", code)
	}
	post(t, c, base+"/__app/connect/open?app="+id, `{"keep":true,"backend":true}`)
	for i := 0; i < 300; i++ {
		_, text, _ := ask(t, c, base+"/__app/connect/state?app="+id)
		if strings.Contains(text, `"ready":true`) {
			break
		}
		if !strings.Contains(text, `"fail":""`) {
			t.Fatal(text)
		}
		time.Sleep(200 * time.Millisecond)
	}
	if code, text, _ := ask(t, c, own+"/api/x"); code != 200 || text != "python /api/x" {
		t.Error(code, text)
	}
}
