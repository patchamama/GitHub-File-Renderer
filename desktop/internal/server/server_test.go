package server

import (
	"io"
	"net/http"
	"net/http/cookiejar"
	"net/http/httptest"
	"strings"
	"testing"
	"testing/fstest"
	"time"

	"github-file-renderer/internal/config"
	"github-file-renderer/internal/github"
)

func open(t *testing.T, a config.App, files map[string][]byte, now func() time.Time) (*Server, *http.Client, string) {
	t.Setenv("HOME", t.TempDir()) // macOS keeps the folder there
	t.Setenv("XDG_CACHE_HOME", t.TempDir())
	t.Setenv("LOCALAPPDATA", t.TempDir()) // and Windows here
	s := &Server{App: a, Web: fstest.MapFS{"index.html": {Data: []byte("viewer")}}, Now: now}
	if files != nil {
		p, err := config.Pack(a, files)
		if err != nil {
			t.Fatal(err)
		}
		if _, s.Files, err = config.Unpack(p); err != nil {
			t.Fatal(err)
		}
	}
	at, err := s.Start()
	if err != nil {
		t.Fatal(err)
	}
	jar, _ := cookiejar.New(nil)
	return s, &http.Client{Jar: jar}, at
}

func ask(t *testing.T, c *http.Client, address string, head ...string) (int, string, http.Header) {
	r, _ := http.NewRequest("GET", address, nil)
	for i := 0; i+1 < len(head); i += 2 {
		r.Header.Set(head[i], head[i+1])
	}
	res, err := c.Do(r)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	b, _ := io.ReadAll(res.Body)
	return res.StatusCode, string(b), res.Header
}

var game = config.App{ID: "game", Title: "Game", Repo: "me/hidden", Ref: "main", Entry: "site/index.html", Bundled: true}

func TestAnAppIsASiteForItsOwnWindowOnly(t *testing.T) {
	s, c, at := open(t, game, map[string][]byte{"site/index.html": []byte("<p>play</p>"), "site/a.js": []byte("1")}, nil)
	base := "http://" + s.host
	if code, _, _ := ask(t, http.DefaultClient, base+"/site/index.html"); code != 403 {
		t.Error("answered without the key:", code)
	}
	if code, text, _ := ask(t, c, at); code != 200 || text != "<p>play</p>" {
		t.Error(code, text)
	}
	if code, _, h := ask(t, c, base+"/site/a.js", "Range", "bytes=0-0"); code != 206 || !strings.HasPrefix(h.Get("Content-Type"), "text/javascript") {
		t.Error(code, h)
	}
	if code, _, _ := ask(t, c, base+"/site/a.js", "Sec-Fetch-Site", "same-site"); code != 403 {
		t.Error("another local page could read it:", code)
	}
	r, _ := http.NewRequest("GET", base+"/site/a.js", nil)
	r.Host = "evil.example"
	if res, err := c.Do(r); err != nil || res.StatusCode != 403 {
		t.Error("answered under another name")
	}
	_, text, _ := ask(t, c, base+"/__app/api/app")
	if strings.Contains(text, "hidden") {
		t.Error("the app tells its repository:", text)
	}
	if code, _, _ := ask(t, c, base+"/__app/api/tree?repo=other/repo"); code != 403 {
		t.Error("a closed app opened another repository:", code)
	}
}

func TestExpiredAppsShowNothingEvenWithTheClockSetBack(t *testing.T) {
	a := game
	a.ID, a.Expires = "old", "2027-01-01"
	now := time.Date(2026, 12, 31, 12, 0, 0, 0, time.UTC)
	s, c, at := open(t, a, map[string][]byte{"site/index.html": []byte("x")}, func() time.Time { return now })
	if code, _, _ := ask(t, c, at); code != 200 {
		t.Fatal("too early:", code)
	}
	s.saw(time.Date(2027, 2, 1, 0, 0, 0, 0, time.UTC)) // what GitHub said
	if code, text, _ := ask(t, c, at); code != 410 || !strings.Contains(text, "expired") {
		t.Error(code, text)
	}
}

func TestTheTokenIsOnlyForItsOwnRepository(t *testing.T) {
	g := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		own, has := strings.HasPrefix(r.URL.Path, "/repos/me/hidden/"), r.Header.Get("Authorization") != ""
		if own != has {
			t.Errorf("%s with token %v", r.URL.Path, has)
		}
		w.Write([]byte(`{"tree":[{"path":"a.md","type":"blob"}],"default_branch":"dev"}`))
	}))
	defer g.Close()
	old := github.API
	github.API = g.URL
	defer func() { github.API = old }()
	a := config.App{ID: "walk", Title: "Walk", Repo: "me/hidden", Ref: "main", Token: "k", Browse: true}
	s, c, at := open(t, a, nil, nil)
	ask(t, c, at)
	for _, q := range []string{"", "?repo=me/hidden&ref=main", "?repo=other/repo"} {
		if code, text, _ := ask(t, c, "http://"+s.host+"/__app/api/tree"+q); code != 200 || !strings.Contains(text, "a.md") {
			t.Error(q, code, text)
		}
	}
}
