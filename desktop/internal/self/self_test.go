package self

import (
	"archive/tar"
	"archive/zip"
	"bytes"
	"compress/gzip"
	"context"
	"crypto/sha256"
	"fmt"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"runtime"
	"strings"
	"testing"

	"github-file-renderer/internal/config"
)

func pretend(t *testing.T, content string) string {
	at := filepath.Join(t.TempDir(), "apps")
	os.WriteFile(at, []byte(content), 0o755)
	old := program
	program = func() (string, error) { return at, nil }
	t.Cleanup(func() { program = old })
	return at
}

func TestACopyCarriesItsAppAndACopyOfACopyOnlyTheLast(t *testing.T) {
	if runtime.GOOS == "darwin" {
		t.Skip("a folder there")
	}
	pretend(t, "the program")
	dir := t.TempDir()
	first, err := Copy(config.App{ID: "one-1", Title: `Chess: "the/game"`, Open: "app1.one"}, dir)
	if err != nil || filepath.Base(first) != "Chess thegame" {
		t.Fatal(first, err)
	}
	program = func() (string, error) { return first, nil }
	second, err := Copy(config.App{ID: "one-2", Title: "Other", Open: "app1.two"}, dir)
	if err != nil {
		t.Fatal(err)
	}
	b, _ := os.ReadFile(second)
	if string(config.Bare(b)) != "the program" {
		t.Error("the copy carries more than the program")
	}
	if a, _, err := config.Unpack(b); err != nil || a.Open != "app1.two" || a.Title != "Other" {
		t.Error(a, err)
	}
	if third, _ := Copy(config.App{ID: "one-2", Title: "Other", Open: "app1.two"}, dir); third == second {
		t.Error("wrote over another program")
	}
}

func TestAnUpdateIsCheckedAndKeepsTheApp(t *testing.T) {
	if runtime.GOOS == "darwin" {
		t.Skip("a folder there")
	}
	load, _ := config.Pack(config.App{ID: "one-1", Title: "Chess", Open: "app1.one"}, nil)
	at := pretend(t, "old"+string(load))
	name := "apps-" + runtime.GOOS + "-" + runtime.GOARCH
	var file bytes.Buffer
	if runtime.GOOS == "windows" {
		name += ".zip"
		z := zip.NewWriter(&file)
		w, _ := z.Create("Apps.exe")
		w.Write([]byte("new"))
		z.Close()
	} else {
		name += ".tar.gz"
		g := gzip.NewWriter(&file)
		w := tar.NewWriter(g)
		w.WriteHeader(&tar.Header{Name: "apps", Mode: 0o755, Size: 3, Typeflag: tar.TypeReg})
		w.Write([]byte("new"))
		w.Close()
		g.Close()
	}
	sum := strings.Repeat("0", 64)
	var s *httptest.Server
	s = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/latest":
			fmt.Fprintf(w, `{"tag_name":"v2.10.0","assets":[{"name":%q,"browser_download_url":"%s/file"},{"name":"SHA256SUMS.txt","browser_download_url":"%[2]s/sums"}]}`, name, s.URL)
		case "/file":
			w.Write(file.Bytes())
		case "/sums":
			fmt.Fprintf(w, "%s  %s\n", sum, name)
		}
	}))
	defer s.Close()
	Releases, Version = s.URL+"/latest", "2.10.0"
	if n, err := Check(context.Background()); n != nil || err != nil {
		t.Error("the same version is news:", n, err)
	}
	Version = "2.9.1"
	n, err := Check(context.Background())
	if err != nil || n == nil || n.Version != "2.10.0" {
		t.Fatal(n, err)
	}
	if Update(context.Background(), n) == nil {
		t.Error("a damaged download was taken")
	}
	if b, _ := os.ReadFile(at); !strings.HasPrefix(string(b), "old") {
		t.Error("the program was touched")
	}
	sum = fmt.Sprintf("%x", sha256.Sum256(file.Bytes()))
	if err := Update(context.Background(), n); err != nil {
		t.Fatal(err)
	}
	b, _ := os.ReadFile(at)
	if a, _, err := config.Unpack(b); string(config.Bare(b)) != "new" || err != nil || a.Open != "app1.one" {
		t.Error("after the update:", a, err)
	}
	Clean()
	if _, err := os.Stat(at + ".old"); err == nil {
		t.Error("the old one is still there")
	}
}
