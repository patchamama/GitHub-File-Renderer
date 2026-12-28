package build

import (
	"archive/zip"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"github-file-renderer/internal/config"
)

func job(t *testing.T, a config.App, platforms ...string) Job {
	t.Helper()
	return Job{App: a, Files: map[string][]byte{"docs/index.html": []byte("<h1>Hi</h1>"), "docs/a b#.css": []byte("h1{}")}, Platforms: platforms, Folder: t.TempDir()}
}

var app = config.App{ID: "demo", Title: `Demo <"&> app`, Repo: "some/repo", Entry: "docs/index.html", Bundled: true, Expires: "2030-01-31", Token: "github_pat_secret"}

func TestPageWorksOffline(t *testing.T) {
	j := job(t, app, "pwa")
	r, err := Run(j, nil)
	if err != nil || r[0].Error != "" {
		t.Fatal(err, r)
	}
	at := filepath.Join(j.Folder, "demo-pwa")
	all := ""
	for _, n := range []string{"index.html", "sw.js", "manifest.webmanifest"} {
		b, err := os.ReadFile(filepath.Join(at, n))
		if err != nil {
			t.Fatal(err)
		}
		all += string(b)
	}
	for _, want := range []string{"2030-01-31", "app/docs/a%20b%23.css", "Demo &lt;&#34;&amp;&gt; app"} {
		if !strings.Contains(all, want) {
			t.Errorf("missing %q", want)
		}
	}
	if strings.Contains(all, "secret") || strings.Contains(all, "[[") {
		t.Error("the token or an empty field got into the page")
	}
	if b, err := os.ReadFile(filepath.Join(at, "app/docs/index.html")); err != nil || string(b) != "<h1>Hi</h1>" {
		t.Error("the content is not there", err)
	}
	z, err := zip.OpenReader(at + ".zip")
	if err != nil {
		t.Fatal(err)
	}
	z.Close()
}

func TestPhoneProjects(t *testing.T) {
	j := job(t, app, "android", "ios")
	r, err := Run(j, nil)
	if err != nil || r[0].Error != "" || r[1].Error != "" {
		t.Fatal(err, r)
	}
	for _, n := range []string{"demo-android/app/src/main/assets/www/app/docs/index.html", "demo-android/app/src/main/AndroidManifest.xml", "demo-android/.github/workflows/build.yml", "demo-ios/App/www/index.html", "demo-ios/project.yml", "demo-ios/App/Assets.xcassets/AppIcon.appiconset/icon.png"} {
		if _, err := os.Stat(filepath.Join(j.Folder, n)); err != nil {
			t.Error(err)
		}
	}
}

func TestWhatCannotBeGenerated(t *testing.T) {
	online := app
	online.Bundled = false
	r, err := Run(job(t, online, "pwa", "android"), nil)
	if err != nil || r[0].Error == "" || r[1].Error == "" {
		t.Error("a page or a phone app must not carry a token", err, r)
	}
	missing := app
	missing.Entry = "other.html"
	if _, err := Run(job(t, missing, "pwa"), nil); err == nil {
		t.Error("the file to open is not inside")
	}
	bad := job(t, app, "pwa")
	bad.Files["../../out"] = nil
	if r, _ := Run(bad, nil); r[0].Error == "" {
		t.Error("a name must not leave the folder")
	}
}

func TestDesktopCarriesItsContent(t *testing.T) {
	if _, err := Runner("linux-amd64"); err != nil {
		t.Skip(err)
	}
	j := job(t, app, "linux-amd64", "windows-amd64", "macos-arm64")
	r, err := Run(j, nil)
	if err != nil {
		t.Fatal(err)
	}
	for _, x := range r {
		b, err := os.ReadFile(x.Path)
		if x.Error != "" || err != nil {
			t.Error(x, err)
		}
		if strings.Contains(string(b), "github_pat_secret") {
			t.Error("the token is readable in", x.Path)
		}
	}
}
