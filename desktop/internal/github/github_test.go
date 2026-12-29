package github

import (
	"archive/tar"
	"compress/gzip"
	"context"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func serve(t *testing.T, h http.HandlerFunc) *httptest.Server {
	s := httptest.NewServer(h)
	oldAPI, oldRaw := API, Raw
	API, Raw = s.URL, s.URL+"/raw"
	t.Cleanup(func() { s.Close(); API, Raw = oldAPI, oldRaw })
	return s
}

func TestFileUsesTheTokenOnceAndThenTheCache(t *testing.T) {
	asked := 0
	serve(t, func(w http.ResponseWriter, r *http.Request) {
		if strings.Contains(r.URL.Path, "/commits/") {
			w.Write([]byte("1"))
			return
		}
		asked++
		if r.URL.EscapedPath() != "/repos/a/b/contents/x%20y/%23.md" || r.Header.Get("Authorization") != "Bearer k" || r.URL.Query().Get("ref") != "v1/x" {
			t.Errorf("asked %s %v", r.URL, r.Header)
		}
		w.Write([]byte("text"))
	})
	c := Client{Token: "k", Cache: t.TempDir()}
	for range 2 {
		if b, err := c.File(context.Background(), "a/b", "v1/x", "x y/#.md"); err != nil || string(b) != "text" {
			t.Fatal(string(b), err)
		}
	}
	if asked != 1 {
		t.Errorf("asked %d times", asked)
	}
}

func TestPublicFileNeedsNoAccountAndErrorsSayWhy(t *testing.T) {
	serve(t, func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/raw/a/b/main/README.md" && r.Header.Get("Authorization") == "" {
			w.Write([]byte("hi"))
			return
		}
		w.WriteHeader(404)
		w.Write([]byte(`{"message":"Not Found"}`))
	})
	c := Client{}
	if b, err := c.File(context.Background(), "a/b", "main", "README.md"); err != nil || string(b) != "hi" {
		t.Fatal(string(b), err)
	}
	if _, _, err := c.Tree(context.Background(), "a/none", "main"); err == nil || !strings.Contains(err.Error(), "Not Found") {
		t.Error(err)
	}
}

func TestArchiveFollowsToAnotherHostWithoutTheTokenAndDropsBadPaths(t *testing.T) {
	store := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("Authorization") != "" {
			t.Error("the token went to another computer")
		}
		z := gzip.NewWriter(w)
		a := tar.NewWriter(z)
		for _, n := range []string{"b-123/site/index.html", "b-123/../../evil", "b-123/other.txt"} {
			a.WriteHeader(&tar.Header{Name: n, Mode: 0o644, Size: 2, Typeflag: tar.TypeReg})
			a.Write([]byte("ok"))
		}
		a.Close()
		z.Close()
	}))
	defer store.Close()
	serve(t, func(w http.ResponseWriter, r *http.Request) { http.Redirect(w, r, store.URL+"/x", 302) })
	c := Client{Token: "k"}
	files, err := c.Archive(context.Background(), "a/b", "main", func(p string) bool { return p != "other.txt" }, nil)
	if err != nil || len(files) != 1 || string(files["site/index.html"]) != "ok" {
		t.Fatal(files, err)
	}
}

func TestTheCommandLineSaysWhoseItIsWithoutItsKey(t *testing.T) {
	dir := t.TempDir()
	t.Setenv("GH_CONFIG_DIR", dir)
	t.Setenv("GITHUB_TOKEN", "")
	t.Setenv("GH_TOKEN", "")
	t.Setenv("PATH", dir)
	for text, want := range map[string]string{
		"github.com:\n    users:\n        someone:\n            oauth_token: secret\n    oauth_token: secret\n    git_protocol: https\n    user: someone\n": "someone",
		"github.com:\n    oauth_token: secret\n": "GitHub CLI",
		"other.example:\n    user: another\n":    "GitHub CLI",
	} {
		os.WriteFile(filepath.Join(dir, "hosts.yml"), []byte(text), 0o600)
		if got := HostUsers(context.Background()); len(got) != 1 || got[0] != want {
			t.Error(got, "and not", want)
		}
	}
}
